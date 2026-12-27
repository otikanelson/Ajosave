const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/Users');
const Wallet = require('../models/Wallets');
const config = require('../config/config');
const { createAndSendOtp, verifyOtp: verifyOtpCode, recordOtpFailure } = require('../services/otpService');
const { verifyFirebaseIdToken } = require('../services/firebaseToken');
const { notify } = require('../services/notificationService');
const { toE164, phoneVariants } = require('../utils/phone');
const { checkVerificationCode } = require('../services/twilioVerifyService');
const {
  AppError,
  ValidationError,
  AuthenticationError,
  asyncErrorHandler
} = require('../middlewares/errorHandler');

/**
 * Generate JWT Token
 * 
 * Creates a JWT token for user authentication with configurable expiration.
 * 
 * @param {string} userId - User's database ID
 * @param {string} expiresIn - Token expiration time (optional)
 * @returns {string} JWT token
 */
const generateToken = (userId, expiresIn = config.jwt.expiresIn) => {
  try {
    return jwt.sign(
      {
        id: userId,
        iat: Math.floor(Date.now() / 1000) // Issued at time
      },
      config.jwt.secret,
      { expiresIn }
    );
  } catch (error) {
    console.error('Token generation error:', error);
    throw new AppError('Failed to generate authentication token', 500);
  }
};

/**
 * Set Authentication Cookie
 * 
 * Sets an httpOnly cookie with the JWT token for secure authentication.
 * 
 * @param {Object} res - Express response object
 * @param {string} token - JWT token to set in cookie
 */
const setAuthCookie = (res, token) => {
  res.cookie('authToken', token, {
    ...config.security.cookie,
  });
};

/**
 * Clear Authentication Cookie
 * 
 * Clears the authentication cookie (used for logout).
 * 
 * @param {Object} res - Express response object
 */
const clearAuthCookie = (res) => {
  res.cookie('authToken', '', {
    ...config.security.cookie,
    maxAge: 0 // Expire immediately
  });
};

/**
 * Start a session: sign a token and set the cookie the website uses.
 * The mobile app sends "X-Client: mobile" and gets a longer-lived token.
 */
const startSession = (req, res, userId) => {
  const isMobile = req.get('x-client') === 'mobile';
  const token = generateToken(userId, isMobile ? config.jwt.mobileExpiresIn : config.jwt.expiresIn);
  setAuthCookie(res, token);
  return token;
};

const formatUserResponse = (user) => ({
  _id: user._id,
  firstName: user.firstName,
  lastName: user.lastName,
  email: user.email,
  phoneNumber: user.phoneNumber,
  isVerified: user.isVerified,
  isEmailVerified: user.isEmailVerified,
  isPhoneVerified: user.isPhoneVerified,
  dateOfBirth: user.dateOfBirth,
  address: user.address,
  role: user.role,
  createdAt: user.createdAt
});

// An email code creates a placeholder account that is filled in at registration.
const isPlaceholder = (user) => user.firstName === 'Temp' && user.lastName === 'User';

// How long a confirmed email can wait before registration has to confirm it again.
const EMAIL_PROOF_WINDOW_MS = 60 * 60 * 1000;

const hasFreshEmailProof = (user) =>
  !!user.isEmailVerified &&
  !!user.emailVerifiedAt &&
  Date.now() - new Date(user.emailVerifiedAt).getTime() < EMAIL_PROOF_WINDOW_MS;

const maskEmail = (email) => email.replace(/^(.{1,2})[^@]*(@.*)$/, '$1***$2');

const normalizeEmail = (email) => String(email || '').toLowerCase().trim();

const findByContact = async (email, phoneNumber) => {
  const [byEmail, byPhone] = await Promise.all([
    email ? User.findOne({ email }).select('+bvn +nin') : null,
    phoneNumber ? User.findOne({ phoneNumber: { $in: phoneVariants(phoneNumber) } }).select('+bvn +nin') : null
  ]);
  return { byEmail, byPhone };
};

const assertContactIsFree = ({ byEmail, byPhone }) => {
  if (byEmail && !isPlaceholder(byEmail)) {
    throw new ValidationError('An account with this email address already exists', [
      { field: 'email', message: 'This email address is already registered' }
    ]);
  }
  if (byPhone && !isPlaceholder(byPhone)) {
    throw new ValidationError('An account with this phone number already exists', [
      { field: 'phoneNumber', message: 'This phone number is already registered' }
    ]);
  }
};

/**
 * Register User Handler
 *
 * @route   POST /api/auth/register
 * @desc    Create an account. The email must be proven first, in one of two ways:
 *          - firebaseIdToken: a Firebase ID token whose email_verified is true (main)
 *          - a code confirmed through /verify-email-otp in the last hour (fallback)
 * @access  Public
 */
const registerUser = asyncErrorHandler(async (req, res) => {
  const { firstName, lastName, password, bvn, nin, dateOfBirth, firebaseIdToken } = req.body;
  const email = normalizeEmail(req.body.email);
  const phoneNumber = toE164(req.body.phoneNumber);

  const contact = await findByContact(email, phoneNumber);
  assertContactIsFree(contact);
  const { byEmail, byPhone } = contact;

  let firebaseUid;
  if (firebaseIdToken) {
    const proof = await verifyFirebaseIdToken(firebaseIdToken);
    if (proof.email !== email || !proof.emailVerified) {
      throw new ValidationError('Please confirm your email address first', [
        { field: 'email', message: 'This email address has not been confirmed yet' }
      ]);
    }
    firebaseUid = proof.uid;
  } else if (!byEmail || !hasFreshEmailProof(byEmail)) {
    throw new ValidationError('Please confirm your email address first', [
      { field: 'email', message: 'This email address has not been confirmed yet' }
    ]);
  }

  for (const [field, value] of [['bvn', bvn], ['nin', nin]]) {
    if (value && (await User.findOne({ [field]: value }))) {
      const label = field.toUpperCase();
      throw new ValidationError(`This ${label} is already registered with another account`, [
        { field, message: `${label} is already in use` }
      ]);
    }
  }

  // Someone else's unfinished sign-up must not hold on to this phone number
  if (byPhone && byEmail && String(byPhone._id) !== String(byEmail._id)) {
    await User.deleteOne({ _id: byPhone._id });
  }

  const user = byEmail || byPhone || new User();
  user.set({
    firstName: firstName.trim(),
    lastName: lastName.trim(),
    email,
    phoneNumber,
    password, // hashed by the pre-save hook
    dateOfBirth: new Date(dateOfBirth),
    isEmailVerified: true,
    emailVerifiedAt: new Date(),
    isVerified: true, // means "email confirmed", not "identity checked"
    verifiedAt: new Date(),
    registrationSource: req.get('x-client') === 'mobile' ? 'mobile' : 'web'
  });
  // undefined removes the 00000000000 placeholder that older unfinished sign-ups carry
  user.bvn = bvn || undefined;
  user.nin = nin || undefined;
  if (firebaseUid) user.firebaseUid = firebaseUid;

  const savedUser = await user.save();

  if (!(await Wallet.findOne({ userId: savedUser._id }))) {
    await new Wallet({ userId: savedUser._id }).save();
  }

  await notify({
    userIds: [savedUser._id],
    category: 'groups',
    type: 'welcome',
    title: `Welcome to AjoSave, ${savedUser.firstName}`,
    body: 'Start a group with people you trust, or join one with an invite code.',
    data: { screen: 'groups' }
  });

  const token = startSession(req, res, savedUser._id);

  res.status(201).json({
    success: true,
    message: 'Registration successful! Welcome to Ajosave.',
    data: { user: formatUserResponse(savedUser), token },
    timestamp: new Date().toISOString()
  });
});

/**
 * Login User Handler
 *
 * @route   POST /api/auth/login
 * @desc    Check phone number OR email + password, then send a sign-in code
 * @access  Public
 */
const loginUser = asyncErrorHandler(async (req, res) => {
  const { phoneNumber, email, password } = req.body;

  if (!password) throw new ValidationError('Password is required');
  if (!phoneNumber && !email) throw new ValidationError('Phone number or email is required');

  const user = await User.findOne(
    phoneNumber ? { phoneNumber: { $in: phoneVariants(phoneNumber) } } : { email: normalizeEmail(email) }
  ).select('+password');

  if (!user || isPlaceholder(user) || !(await user.matchPassword(password))) {
    throw new AuthenticationError('Invalid credentials');
  }

  if (!(await Wallet.findOne({ userId: user._id }))) {
    await new Wallet({ userId: user._id }).save();
  }

  user.lastLoginAt = new Date();
  const { method } = await createAndSendOtp(user, 'verification');

  res.status(200).json({
    success: true,
    message: method === 'sms'
      ? 'Credentials verified. Please enter the code sent to your phone.'
      : 'Credentials verified. Please enter the verification code sent to your email.',
    data: {
      requiresOtp: true,
      method,
      email: user.email,
      phoneNumber: user.phoneNumber,
      userId: user._id
    },
    timestamp: new Date().toISOString()
  });
});

/**
 * Verify User Handler
 * 
 * @route   PUT /api/auth/verify
 * @desc    Complete user verification process and update profile
 * @access  Private (requires authentication)
 */
const verifyUser = asyncErrorHandler(async (req, res) => {
  const { address } = req.body;
  const userId = req.user._id;

  try {
    const user = await User.findById(userId);

    if (!user) {
      throw new AuthenticationError('User not found. Please login again');
    }

    if (user.isVerified) {
      return res.status(200).json({
        success: true,
        message: 'User is already verified',
        data: {
          user: formatUserResponse(user)
        },
        timestamp: new Date().toISOString()
      });
    }

    user.isVerified = true;
    user.address = address.trim();
    user.verifiedAt = new Date();

    const updatedUser = await user.save();

    res.status(200).json({
      success: true,
      message: 'Verification completed successfully',
      data: {
        user: formatUserResponse(updatedUser)
      },
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error(`❌ Verification failed for user ${userId}:`, error.message);
    throw error;
  }
});

/**
 * Logout User Handler
 * 
 * @route   POST /api/auth/logout
 * @desc    Logout user and clear authentication cookie
 * @access  Private (requires authentication)
 */
const logoutUser = asyncErrorHandler(async (req, res) => {
  const userId = req.user._id;

  try {
    clearAuthCookie(res);

    if (req.user) {
      req.user.lastLogoutAt = new Date();
      await req.user.save();
    }

    res.status(200).json({
      success: true,
      message: 'Logout successful',
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error(`❌ Logout failed for user ${userId}:`, error.message);
    clearAuthCookie(res);
    res.status(200).json({
      success: true,
      message: 'Logout successful',
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * Get Current User Handler
 * 
 * @route   GET /api/auth/me
 * @desc    Get current authenticated user's information
 * @access  Private (requires authentication)
 */
const getCurrentUser = asyncErrorHandler(async (req, res) => {
  const userId = req.user._id;

  try {
    const user = await User.findById(userId);

    if (!user) {
      throw new AuthenticationError('User not found. Please login again');
    }

    res.status(200).json({
      success: true,
      message: 'User information retrieved successfully',
      data: {
        user: formatUserResponse(user)
      },
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error(`❌ Failed to get user info for ${userId}:`, error.message);
    throw error;
  }
});

/**
 * Refresh Token Handler
 *
 * @route   POST /api/auth/refresh
 * @desc    Swap a valid token for a fresh one
 * @access  Private (requires valid token)
 */
const refreshToken = asyncErrorHandler(async (req, res) => {
  const token = startSession(req, res, req.user._id);

  res.status(200).json({
    success: true,
    message: 'Token refreshed successfully',
    data: { token },
    timestamp: new Date().toISOString()
  });
});

/**
 * Send OTP Handler
 * @route   POST /api/auth/send-otp
 * @desc    Send a new code. channel: 'email' forces email; otherwise SMS first, then email.
 *          An unfinished sign-up always gets it by email, because the code proves the address.
 * @access  Public
 */
const sendOtp = asyncErrorHandler(async (req, res) => {
  const { userId, channel } = req.body;
  if (!userId) throw new ValidationError('userId is required');

  const user = await User.findById(String(userId));
  if (!user) throw new AuthenticationError('User not found');

  const emailOnly = channel === 'email' || isPlaceholder(user);
  const { method } = await createAndSendOtp(user, 'verification', { channel: emailOnly ? 'email' : 'auto' });

  res.status(200).json({
    success: true,
    message: method === 'sms' ? 'Code sent to your phone' : 'OTP sent successfully to your email',
    data: { email: user.email, method },
    timestamp: new Date().toISOString()
  });
});

/**
 * Verify OTP Handler
 * @route   POST /api/auth/verify-otp
 * @desc    Check a sign-in code and issue a token
 * @access  Public
 */
const verifyOtpHandler = asyncErrorHandler(async (req, res) => {
  const { userId, otp } = req.body;
  if (!userId || !otp) throw new ValidationError('userId and otp are required');

  const user = await User.findById(String(userId)).select('+otpCode +otpExpiry +otpAttempts');
  if (!user) throw new AuthenticationError('User not found');

  // The code came either from us (email) or from Twilio (SMS). Check ours first.
  let verified = await verifyOtpCode(user, otp, { countFailure: false });
  let bySms = false;

  if (!verified && user.phoneNumber && (user.otpAttempts || 0) < 5) {
    try {
      bySms = (await checkVerificationCode(user.phoneNumber, String(otp))).valid;
      verified = bySms;
    } catch (error) {
      console.warn('⚠️ Twilio check unavailable:', error.message);
    }
  }

  if (!verified) {
    await recordOtpFailure(user);
    throw new AuthenticationError('Invalid or expired code');
  }

  if (bySms) user.isPhoneVerified = true;
  else user.isEmailVerified = true;
  user.otpAttempts = 0;
  await user.save();

  const token = startSession(req, res, user._id);

  res.status(200).json({
    success: true,
    message: 'OTP verified successfully',
    data: { user: formatUserResponse(user), token },
    timestamp: new Date().toISOString()
  });
});

/**
 * Face Verification Handler (PROTOTYPE: no face is checked)
 * @route   POST /api/auth/verify-face
 * @desc    Mark user's face as verified (dev: simulated, prod: Persona webhook)
 * @access  Private
 */
const verifyFace = asyncErrorHandler(async (req, res) => {
  const userId = req.user._id;
  const isDev = process.env.NODE_ENV !== 'production';

  const user = await User.findById(userId);
  if (!user) throw new AuthenticationError('User not found');

  if (isDev) {
    user.isFaceVerified = true;
    user.faceVerifiedAt = new Date();
    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Face verification successful (simulated)',
      data: { user: formatUserResponse(user) },
      timestamp: new Date().toISOString(),
    });
  }

  const { inquiryId } = req.body;
  if (!inquiryId) throw new ValidationError('inquiryId is required in production');

  user.isFaceVerified = true;
  user.faceVerifiedAt = new Date();
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Face verification successful',
    data: { user: formatUserResponse(user) },
    timestamp: new Date().toISOString(),
  });
});

/**
 * Forgot Password Handler
 * @route   POST /api/auth/forgot-password
 * @desc    Email a reset code to the address on the account, and only to that address
 * @access  Public
 */
const forgotPassword = asyncErrorHandler(async (req, res) => {
  const { phoneNumber } = req.body;
  const email = req.body.email ? normalizeEmail(req.body.email) : null;
  if (!phoneNumber && !email) throw new ValidationError('Phone number or email is required');

  const user = await User.findOne(
    phoneNumber ? { phoneNumber: { $in: phoneVariants(phoneNumber) } } : { email }
  );

  // Same answer for "no account" and "that is not the email on this account"
  if (!user || isPlaceholder(user) || (email && email !== user.email)) {
    return res.status(200).json({
      success: true,
      message: 'If those details match an account, a code has been sent.',
      data: {},
      timestamp: new Date().toISOString()
    });
  }

  await createAndSendOtp(user, 'password-reset', { channel: 'email' });

  res.status(200).json({
    success: true,
    message: 'If those details match an account, a code has been sent.',
    data: {
      userId: user._id,
      phoneNumber: user.phoneNumber,
      email: email || maskEmail(user.email),
      method: 'email'
    },
    timestamp: new Date().toISOString()
  });
});

/**
 * Reset Password Handler
 * @route   POST /api/auth/reset-password
 * @desc    Verify the code and set a new password. Every other session is signed out.
 * @access  Public
 */
const resetPassword = asyncErrorHandler(async (req, res) => {
  const { userId, otp, newPassword } = req.body;
  if (!userId || !otp || !newPassword) {
    throw new ValidationError('userId, otp, and newPassword are required');
  }
  if (!PASSWORD_PATTERN.test(String(newPassword))) {
    throw new ValidationError('Use at least 8 characters with a capital letter, a small letter, a number and a symbol', [
      { field: 'newPassword', message: 'This password is too weak' }
    ]);
  }

  const user = await User.findById(String(userId)).select('+otpCode +otpExpiry +otpAttempts +password');
  if (!user) throw new AuthenticationError('Invalid or expired code');

  if (!(await verifyOtpCode(user, otp))) throw new AuthenticationError('Invalid or expired code');

  user.password = String(newPassword);
  await user.save();

  await notify({
    userIds: [user._id],
    category: 'security',
    type: 'password_changed',
    title: 'Your password was changed',
    body: "If this wasn't you, reset your password now and contact support.",
    data: { screen: 'profile' }
  });

  res.status(200).json({
    success: true,
    message: 'Password reset successfully. Please log in with your new password.',
    data: {},
    timestamp: new Date().toISOString()
  });
});

const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

/**
 * Verify BVN Handler
 * @route   POST /api/auth/verify-bvn
 * @desc    PROTOTYPE: accepts any 11 digits, checks nothing
 * @access  Public
 */
const verifyBvnHandler = asyncErrorHandler(async (req, res) => {
  const { bvn } = req.body;
  if (!bvn || bvn.length !== 11) {
    throw new ValidationError('BVN must be 11 digits');
  }

  // Bypass Paystack API and return success
  res.status(200).json({
    success: true,
    message: 'BVN verified successfully (Simulated)',
    data: {
      bvn,
      verified: true,
      prototype: true,
      firstName: 'Test',
      lastName: 'User'
    },
    timestamp: new Date().toISOString(),
  });
});

/**
 * Verify NIN Handler
 * @route   POST /api/auth/verify-nin
 * @desc    PROTOTYPE: accepts any 11 digits, checks nothing
 * @access  Public
 */
const verifyNinHandler = asyncErrorHandler(async (req, res) => {
  const { nin, dateOfBirth } = req.body;
  if (!nin || nin.length !== 11) {
    throw new ValidationError('NIN must be 11 digits');
  }
  if (!dateOfBirth) {
    throw new ValidationError('Date of birth is required');
  }

  // Bypass Paystack API and return success
  res.status(200).json({
    success: true,
    message: 'NIN verified successfully (Simulated)',
    data: {
      nin,
      verified: true,
      prototype: true,
      firstName: 'Test',
      lastName: 'User'
    },
    timestamp: new Date().toISOString(),
  });
});

/**
 * Send Email Verification OTP Handler (fallback for Firebase)
 * @route   POST /api/auth/send-email-otp
 * @desc    Email a code that proves the address during sign-up
 * @access  Public
 */
const sendEmailVerificationOtp = asyncErrorHandler(async (req, res) => {
  const email = normalizeEmail(req.body.email);
  if (!email || !req.body.phoneNumber) {
    throw new ValidationError('Email and phone number are required');
  }
  const phoneNumber = toE164(req.body.phoneNumber);

  const contact = await findByContact(email, phoneNumber);
  assertContactIsFree(contact);
  const { byEmail, byPhone } = contact;

  if (byPhone && (!byEmail || String(byPhone._id) !== String(byEmail._id))) {
    await User.deleteOne({ _id: byPhone._id });
  }

  const user = byEmail || new User({
    firstName: 'Temp',
    lastName: 'User',
    email,
    password: `Temp-${crypto.randomBytes(24).toString('hex')}`,
    dateOfBirth: new Date('2000-01-01')
  });
  user.phoneNumber = phoneNumber; // lets people correct a mistyped number

  await createAndSendOtp(user, 'verification', { channel: 'email' });

  res.status(200).json({
    success: true,
    message: 'Verification code sent to your email. Check your spam folder if you do not see it.',
    data: { userId: user._id, email: user.email, isReturningUser: !!byEmail },
    timestamp: new Date().toISOString()
  });
});

/**
 * Verify Email OTP Handler (fallback for Firebase)
 * @route   POST /api/auth/verify-email-otp
 * @access  Public
 */
const verifyEmailOtp = asyncErrorHandler(async (req, res) => {
  const { userId, otp } = req.body;
  if (!userId || !otp) throw new ValidationError('userId and otp are required');

  const user = await User.findById(String(userId)).select('+otpCode +otpExpiry +otpAttempts');
  if (!user) throw new AuthenticationError('Invalid session. Please start over.');
  if (!(await verifyOtpCode(user, otp))) throw new AuthenticationError('Invalid or expired code');

  user.isEmailVerified = true;
  user.emailVerifiedAt = new Date();
  await user.save();

  const token = startSession(req, res, user._id);

  res.status(200).json({
    success: true,
    message: 'Email verified successfully',
    data: { user: formatUserResponse(user), token },
    timestamp: new Date().toISOString()
  });
});

/**
 * Check Registration Status Handler
 * @route   POST /api/auth/check-registration-status
 * @desc    Is this email or phone number free, taken, or part of an unfinished sign-up?
 * @access  Public
 */
const checkRegistrationStatus = asyncErrorHandler(async (req, res) => {
  const email = req.body.email ? normalizeEmail(req.body.email) : null;
  const { phoneNumber } = req.body;
  if (!email && !phoneNumber) throw new ValidationError('Email or phone number is required');

  const { byEmail, byPhone } = await findByContact(email, phoneNumber);
  const taken = [[byEmail, 'email'], [byPhone, 'phoneNumber']].find(([u]) => u && !isPlaceholder(u));

  let data = { exists: false, canContinue: false };
  if (taken) {
    data = {
      exists: true,
      canContinue: false,
      isIncomplete: false,
      field: taken[1],
      message: 'Account already exists. Please sign in.'
    };
  } else if (byEmail) {
    data = {
      exists: true,
      canContinue: true,
      isIncomplete: true,
      userId: byEmail._id,
      email: byEmail.email,
      phoneNumber: byEmail.phoneNumber,
      isEmailVerified: byEmail.isEmailVerified,
      currentStep: byEmail.isEmailVerified ? 'bvn-verification' : 'email-verification'
    };
  }

  res.status(200).json({ success: true, data, timestamp: new Date().toISOString() });
});

module.exports = {
  registerUser,
  loginUser,
  verifyUser,
  logoutUser,
  getCurrentUser,
  refreshToken,
  sendOtp,
  verifyOtpHandler,
  verifyFace,
  forgotPassword,
  resetPassword,
  verifyBvnHandler,
  verifyNinHandler,
  sendEmailVerificationOtp,
  verifyEmailOtp,
  checkRegistrationStatus,
  generateToken,
  formatUserResponse
};
