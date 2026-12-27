const { body, validationResult } = require('express-validator');
const config = require('../config/config');

// Lower-case the address and change nothing else. The defaults also strip the dots
// from Gmail addresses, so the saved email no longer matched what people typed.
const EMAIL_RULES = {
  gmail_remove_dots: false,
  gmail_remove_subaddress: false,
  gmail_convert_googlemaildotcom: false,
  outlookdotcom_remove_subaddress: false,
  yahoo_remove_subaddress: false,
  icloud_remove_subaddress: false
};

const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const formattedErrors = errors.array().map(error => ({
      field: error.path || error.param,
      message: error.msg
    }));
    console.error('Validation errors:', formattedErrors.map(e => e.field).join(', '));
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: formattedErrors
    });
  }
  next();
};

const validateRegistration = [
  body('firstName').trim().notEmpty().withMessage('First name is required')
    .isLength({ min: 2, max: 50 }).withMessage('First name must be between 2 and 50 characters')
    .matches(/^[a-zA-Z\s'-]+$/).withMessage('First name can only contain letters, spaces, hyphens and apostrophes'),

  body('lastName').trim().notEmpty().withMessage('Last name is required')
    .isLength({ min: 2, max: 50 }).withMessage('Last name must be between 2 and 50 characters')
    .matches(/^[a-zA-Z\s'-]+$/).withMessage('Last name can only contain letters, spaces, hyphens and apostrophes'),

  body('email').trim().notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please provide a valid email address')
    .normalizeEmail(EMAIL_RULES)
    .isLength({ max: 100 }).withMessage('Email must not exceed 100 characters'),

  body('phoneNumber').trim().notEmpty().withMessage('Phone number is required')
    .matches(config.validation.phoneNumber.pattern)
    .withMessage('Please provide a valid Nigerian phone number (e.g., +2348012345678)'),

  // BVN and NIN are optional while identity checks are a prototype
  body('bvn').optional({ values: 'falsy' }).trim()
    .matches(config.validation.bvn.pattern).withMessage('BVN must be exactly 11 digits'),

  body('nin').optional({ values: 'falsy' }).trim()
    .matches(config.validation.nin.pattern).withMessage('NIN must be exactly 11 digits'),

  body('dateOfBirth').notEmpty().withMessage('Date of birth is required')
    .isISO8601().withMessage('Please provide a valid date (YYYY-MM-DD)')
    .custom((value) => {
      const birthDate = new Date(value);
      const today = new Date();
      const adultFrom = new Date(today.getFullYear() - 18, today.getMonth(), today.getDate());
      if (birthDate > adultFrom) throw new Error('You must be at least 18 years old to register');
      if (birthDate > today) throw new Error('Date of birth cannot be in the future');
      return true;
    }),

  body('password')
    .isLength({ min: config.validation.password.minLength })
    .withMessage(`Password must be at least ${config.validation.password.minLength} characters long`)
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#^()_+\-=\[\]{};':"\\|,.<>\/])/)
    .withMessage('Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character')
    .custom((value) => {
      const weakPasswords = ['password', '123456', 'qwerty', 'abc123'];
      if (weakPasswords.includes(value.toLowerCase())) {
        throw new Error('Password is too common. Please choose a stronger password');
      }
      return true;
    }),

  handleValidationErrors
];

const validateLogin = [
  // Only require/validate phoneNumber when the request didn't send an email
  // (i.e. the user chose the "Phone" tab on the frontend).
  body('phoneNumber')
    .if((value, { req }) => !req.body.email)
    .trim().notEmpty().withMessage('Phone number is required')
    .matches(config.validation.phoneNumber.pattern)
    .withMessage('Please provide a valid Nigerian phone number'),

  // Only require/validate email when the request didn't send a phoneNumber
  // (i.e. the user chose the "Email" tab on the frontend).
  body('email')
    .if((value, { req }) => !req.body.phoneNumber)
    .trim().notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please provide a valid email address')
    .normalizeEmail(EMAIL_RULES),

  // Belt-and-suspenders: reject requests that send neither, with one clear
  // message instead of two confusing per-field ones.
  body().custom((_, { req }) => {
    if (!req.body.phoneNumber && !req.body.email) {
      throw new Error('Phone number or email is required');
    }
    return true;
  }),

  body('password').notEmpty().withMessage('Password is required'),

  handleValidationErrors
];

const validateVerification = [
  body('address').trim().notEmpty().withMessage('Address is required')
    .isLength({ min: 10, max: 200 }).withMessage('Address must be between 10 and 200 characters'),

  handleValidationErrors
];

const validatePasswordReset = [
  body('email').trim().notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please provide a valid email address')
    .normalizeEmail(EMAIL_RULES),

  handleValidationErrors
];

const validatePasswordUpdate = [
  body('currentPassword').notEmpty().withMessage('Current password is required'),

  body('newPassword')
    .isLength({ min: config.validation.password.minLength })
    .withMessage(`New password must be at least ${config.validation.password.minLength} characters long`)
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#^()_+\-=\[\]{};':"\\|,.<>\/])/)
    .withMessage('New password must contain at least one uppercase letter, one lowercase letter, one number, and one special character')
    .custom((value, { req }) => {
      if (value === req.body.currentPassword) {
        throw new Error('New password must be different from current password');
      }
      return true;
    }),

  body('confirmPassword').custom((value, { req }) => {
    if (value !== req.body.newPassword) {
      throw new Error('Password confirmation does not match new password');
    }
    return true;
  }),

  handleValidationErrors
];

// Drops every key that starts with $ at any depth, so a body such as
// {"phoneNumber": {"$ne": null}} can't reach the database as a query.
const stripOperators = (value, depth = 0) => {
  if (!value || typeof value !== 'object' || depth > 6) return;
  Object.keys(value).forEach((key) => {
    if (key.startsWith('$')) delete value[key];
    else stripOperators(value[key], depth + 1);
  });
};

const sanitizeInput = (req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    stripOperators(req.body);
    Object.keys(req.body).forEach((key) => {
      if (typeof req.body[key] === 'string' && !/password/i.test(key)) {
        req.body[key] = req.body[key].trim();
      }
    });
  }
  next();
};

module.exports = {
  validateRegistration,
  validateLogin,
  validateVerification,
  validatePasswordReset,
  validatePasswordUpdate,
  sanitizeInput,
  handleValidationErrors
};