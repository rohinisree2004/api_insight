import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { env, isJwtSecretConfigured } from '../config/env.js';
import User from '../models/User.js';
import { sendError, sendSuccess } from '../utils/response.js';

const SALT_ROUNDS = 10;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function signToken(userId) {
  if (!isJwtSecretConfigured()) {
    const err = new Error('Server JWT_SECRET is not configured.');
    err.statusCode = 500;
    throw err;
  }

  return jwt.sign({ userId }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

/**
 * POST /api/auth/register
 * Registers a new user with a bcrypt-hashed password and returns a JWT token.
 */
export async function register(req, res, next) {
  try {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email =
      typeof req.body?.email === 'string'
        ? req.body.email.trim().toLowerCase()
        : '';
    const password =
      typeof req.body?.password === 'string' ? req.body.password : '';

    if (name.length < 2 || name.length > 80) {
      return sendError(res, 'Name must be between 2 and 80 characters.', 400);
    }
    if (!EMAIL_REGEX.test(email)) {
      return sendError(res, 'Please provide a valid email address.', 400);
    }
    if (password.length < 6) {
      return sendError(
        res,
        'Password must be at least 6 characters long.',
        400
      );
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return sendError(
        res,
        'An account with this email already exists.',
        409
      );
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const user = await User.create({ name, email, passwordHash });
    const token = signToken(user._id.toString());

    return sendSuccess(res, { token, user: user.toJSON() }, 201);
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/auth/login
 * Verifies user email and password against stored bcrypt hash and returns a JWT.
 */
export async function login(req, res, next) {
  try {
    const email =
      typeof req.body?.email === 'string'
        ? req.body.email.trim().toLowerCase()
        : '';
    const password =
      typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email || !password) {
      return sendError(res, 'Email and password are required.', 400);
    }

    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user) {
      return sendError(res, 'Invalid email or password.', 401);
    }

    const matches = await bcrypt.compare(password, user.passwordHash);
    if (!matches) {
      return sendError(res, 'Invalid email or password.', 401);
    }

    const token = signToken(user._id.toString());
    return sendSuccess(res, { token, user: user.toJSON() }, 200);
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/auth/me
 * Returns the currently signed-in user's profile from the verified JWT.
 */
export function getMe(req, res) {
  return sendSuccess(res, { user: req.user }, 200);
}
