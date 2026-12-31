const Transaction = require('../models/Transactions');
const { AppError } = require('../middlewares/errorHandler');
const { verifyPayment } = require('./paystack');

/** Two requests can write the same thing at the same moment. The second is refused, and that is fine. */
const ignoreDuplicate = (field) => (error) => {
  if (error.code !== 11000 || !(field in (error.keyValue || {}))) throw error;
};

const alreadyUsed = () => new AppError('This payment has already been used.', 409, 'PAYMENT_ALREADY_USED');

/**
 * Turns a Paystack payment into a transaction, once, however often it is called.
 *
 * The app, the website and a second tap can all ask about the same payment at
 * the same moment, and the server can stop halfway. Every step does nothing
 * when it has already been done, so asking again is always safe.
 *
 * @param {Object} payment
 * @param {Object} payment.user - the signed-in person. The payment must be theirs.
 * @param {string} payment.reference
 * @param {'fund_wallet'|'contribution'} payment.type - what the money is for
 * @param {Object} payment.details - other fields for the transaction, such as groupId
 * @param {number} [payment.expected] - the exact amount it must be, in naira
 * @param {(amount: number) => Promise<void>} payment.apply - adds the money. It can
 *   run more than once, so it must skip a reference it has already counted.
 * @returns {Promise<{transaction: Object, isNew: boolean}>} isNew is true for one call only
 */
const recordCardPayment = async ({ user, reference, type, details = {}, expected, apply }) => {
  const sameUse = (row) =>
    row.type === type && row.userId.equals(user._id) && String(row.groupId || '') === String(details.groupId || '');

  const earlier = await Transaction.findOne({
    $or: [{ 'paymentDetails.processorReference': reference }, { 'metadata.paystack_reference': reference }]
  });
  if (earlier) {
    if (!sameUse(earlier) || !['pending', 'completed'].includes(earlier.status)) throw alreadyUsed();
    if (earlier.status === 'completed') return { transaction: earlier, isNew: false };
  }

  const { amount, email } = await verifyPayment(reference);
  if (email !== String(user.email).toLowerCase()) {
    throw new AppError('This payment was made with a different email address.', 403, 'PAYMENT_NOT_YOURS');
  }
  if (expected !== undefined && Math.abs(amount - expected) > 0.01) {
    throw new AppError(`This payment was ₦${amount.toLocaleString()}, but ₦${expected.toLocaleString()} is due.`, 400, 'PAYMENT_AMOUNT');
  }

  // transactionId is unique, so one payment can only ever have one record
  const transactionId = `PSK-${reference}`.toUpperCase();
  await Transaction.create({
    ...details,
    userId: user._id,
    transactionId,
    type,
    amount,
    status: 'pending',
    paymentMethod: 'card',
    paymentDetails: { processorReference: reference }
  }).catch(ignoreDuplicate('transactionId'));
  if (!sameUse(await Transaction.findOne({ transactionId }))) throw alreadyUsed();

  await apply(amount);

  const finished = await Transaction.updateOne(
    { transactionId, status: 'pending' },
    { $set: { status: 'completed', completedAt: new Date() } }
  );
  return { transaction: await Transaction.findOne({ transactionId }), isNew: finished.modifiedCount === 1 };
};

module.exports = { recordCardPayment, ignoreDuplicate };
