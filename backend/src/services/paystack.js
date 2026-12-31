const axios = require('axios');
const { AppError } = require('../middlewares/errorHandler');

/**
 * Asks Paystack whether a card payment really went through.
 *
 * Every way this can fail has its own errorCode, so the app can show it and the
 * server log says what to fix. Never answer 401 here: the app takes a 401 to
 * mean "your AjoSave session ended" and signs the person out.
 */
const VERIFY_URL = 'https://api.paystack.co/transaction/verify/';
const UNDER_WAY = ['pending', 'ongoing', 'processing', 'queued'];
const CANNOT_CHECK = 'AjoSave can’t check card payments right now, so this one is not in your wallet yet.';

const secretKey = () => (process.env.PAYSTACK_SECRET_KEY || '').trim();

/** For the health check. Says which kind of key the server has, never the key. */
const paystackKeyKind = () => {
  const key = secretKey();
  if (!key) return 'missing';
  if (key.startsWith('sk_test_')) return 'test';
  if (key.startsWith('sk_live_')) return 'live';
  return 'not a secret key';
};

const fail = (message, status, code, log) => {
  console.error(`💳 ${code}: ${log}`);
  return new AppError(message, status, code);
};

/**
 * @param {string} reference - the reference Paystack gave the payment
 * @returns {Promise<{amount: number, email: string}>} amount in naira, and who paid
 */
const verifyPayment = async (reference) => {
  if (typeof reference !== 'string' || !/^[A-Za-z0-9][\w.=-]{0,99}$/.test(reference)) {
    throw new AppError('That payment reference is not valid', 400, 'PAYMENT_REFERENCE_INVALID');
  }
  const key = secretKey();
  if (!key) {
    throw fail(CANNOT_CHECK, 503, 'PAYSTACK_KEY_MISSING', 'PAYSTACK_SECRET_KEY is not set on this server');
  }

  let payment;
  try {
    const response = await axios.get(VERIFY_URL + encodeURIComponent(reference), {
      headers: { Authorization: `Bearer ${key}` },
      timeout: 8000,
    });
    payment = response.data?.data;
  } catch (error) {
    const status = error.response?.status;
    const said = error.response?.data?.message || error.message;
    if (status === 401 || status === 403) {
      throw fail(CANNOT_CHECK, 503, 'PAYSTACK_KEY_REJECTED', `Paystack refused PAYSTACK_SECRET_KEY (${said})`);
    }
    if (status === 400 || status === 404) {
      throw fail('Paystack can’t find this payment in AjoSave’s account.', 404, 'PAYMENT_NOT_FOUND',
        `${reference}: ${said} The secret key (${paystackKeyKind()}) may belong to a different Paystack account or mode than the public key.`);
    }
    throw fail('Paystack did not answer. Try again in a minute.', 503, 'PAYSTACK_UNREACHABLE', `${reference}: ${said}`);
  }

  if (UNDER_WAY.includes(payment?.status)) {
    throw new AppError('Paystack is still working on this payment. Try again in a minute.', 409, 'PAYMENT_PENDING');
  }
  if (payment?.status !== 'success') {
    throw new AppError('This payment did not go through, so nothing was added.', 402, 'PAYMENT_FAILED');
  }
  if (payment.currency !== 'NGN') {
    throw fail('Only naira payments can be added to a wallet.', 400, 'PAYMENT_CURRENCY', `${reference} was paid in ${payment.currency}`);
  }
  return { amount: payment.amount / 100, email: String(payment.customer?.email || '').toLowerCase() };
};

module.exports = { verifyPayment, paystackKeyKind };
