const axios = require('axios');
const jwt = require('jsonwebtoken');
const config = require('../config/config');
const { AppError, AuthenticationError } = require('../middlewares/errorHandler');

/**
 * Checks a Firebase ID token without the Admin SDK, following
 * https://firebase.google.com/docs/auth/admin/verify-id-tokens
 *
 * Only FIREBASE_PROJECT_ID is needed, so no private key lives on the server.
 */

const CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

let cached = { certs: null, expiresAt: 0 };

const getCerts = async () => {
  if (cached.certs && Date.now() < cached.expiresAt) return cached.certs;
  const response = await axios.get(CERTS_URL, { timeout: 8000 });
  const maxAge = Number(/max-age=(\d+)/.exec(response.headers?.['cache-control'] || '')?.[1] || 3600);
  cached = { certs: response.data, expiresAt: Date.now() + maxAge * 1000 };
  return cached.certs;
};

const isFirebaseConfigured = () => !!config.firebase.projectId;

/**
 * @returns {Promise<{uid: string, email: string, emailVerified: boolean}>}
 */
const verifyFirebaseIdToken = async (idToken) => {
  const { projectId } = config.firebase;
  if (!projectId) {
    throw new AppError('Firebase is not set up on the server (FIREBASE_PROJECT_ID is missing)', 503, 'FIREBASE_NOT_CONFIGURED');
  }

  const header = jwt.decode(String(idToken || ''), { complete: true })?.header;
  if (!header || header.alg !== 'RS256' || !header.kid) {
    throw new AuthenticationError('Email confirmation is not valid. Please try again');
  }

  const cert = (await getCerts())[header.kid];
  if (!cert) throw new AuthenticationError('Email confirmation has expired. Please try again');

  let claims;
  try {
    claims = jwt.verify(idToken, cert, {
      algorithms: ['RS256'],
      audience: projectId,
      issuer: `https://securetoken.google.com/${projectId}`,
      clockTolerance: 30
    });
  } catch {
    throw new AuthenticationError('Email confirmation has expired. Please try again');
  }

  const now = Math.floor(Date.now() / 1000) + 30;
  if (!claims.sub || !claims.email || claims.auth_time > now) {
    throw new AuthenticationError('Email confirmation is not valid. Please try again');
  }

  return {
    uid: claims.sub,
    email: String(claims.email).toLowerCase(),
    emailVerified: claims.email_verified === true
  };
};

module.exports = { verifyFirebaseIdToken, isFirebaseConfigured };
