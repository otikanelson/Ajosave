const crypto = require('crypto');
const { sendOtpEmail, sendPasswordResetEmail } = require('./emailService');
const { sendVerificationCode } = require('./twilioVerifyService');

const OTP_EXPIRY_MINUTES = 10;
const MAX_OTP_ATTEMPTS = 5;

const generateOtp = () => crypto.randomInt(100000, 1000000).toString();

// Codes are stored hashed, never in plain text.
const hashOtp = (otp) => crypto.createHash('sha256').update(String(otp)).digest('hex');

/**
 * Creates a code, stores it on the user and sends it.
 *
 * channel 'email' always emails the code. Use it whenever the code has to prove
 * that the person owns the email address (sign-up, password reset).
 * channel 'auto' tries SMS through Twilio first, then falls back to email.
 *
 * @returns {Promise<{expiry: Date, method: 'sms'|'email'}>}
 */
const createAndSendOtp = async (user, purpose = 'verification', { channel = 'auto' } = {}) => {
  const otp = generateOtp();
  const expiry = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

  user.otpCode = hashOtp(otp);
  user.otpExpiry = expiry;
  user.otpAttempts = 0;
  await user.save();

  if (process.env.NODE_ENV === 'development') {
    console.log(`🔐 OTP for ${user.phoneNumber || user.email}: ${otp}`);
  }

  if (channel === 'auto' && user.phoneNumber) {
    try {
      // Twilio Verify makes and checks its own code, so ours is only used by email.
      await sendVerificationCode(user.phoneNumber);
      return { expiry, method: 'sms' };
    } catch (error) {
      console.warn('⚠️ SMS code failed, falling back to email:', error.message);
    }
  }

  try {
    if (purpose === 'password-reset') {
      await sendPasswordResetEmail(user.email, otp, user.firstName);
    } else {
      await sendOtpEmail(user.email, otp, user.firstName);
    }
    return { expiry, method: 'email' };
  } catch (error) {
    console.error('⚠️ Email code failed:', error.message);
    const failure = new Error('We could not send your code. Please try again in a moment.');
    failure.statusCode = 502;
    failure.isOperational = true;
    throw failure;
  }
};

/**
 * Checks a code against the stored hash. A code works once, for 10 minutes,
 * and dies after 5 wrong tries.
 */
const verifyOtp = async (user, otp, { countFailure = true } = {}) => {
  if (!user.otpCode || !user.otpExpiry) return false;
  if (new Date() > user.otpExpiry) return false;
  if ((user.otpAttempts || 0) >= MAX_OTP_ATTEMPTS) return false;

  if (hashOtp(otp) !== user.otpCode) {
    if (countFailure) await recordOtpFailure(user);
    return false;
  }

  user.otpCode = undefined;
  user.otpExpiry = undefined;
  user.otpAttempts = 0;
  await user.save();
  return true;
};

const recordOtpFailure = async (user) => {
  user.otpAttempts = (user.otpAttempts || 0) + 1;
  await user.save();
};

module.exports = { createAndSendOtp, verifyOtp, recordOtpFailure, hashOtp, MAX_OTP_ATTEMPTS };
