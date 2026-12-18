import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { env, isJwtSecretConfigured } from '../config/env.js';
import User from '../models/User.js';
import { sendError } from '../utils/response.js';

/**
 * Ensures MongoDB is connected before database-backed routes execute.
 */
export function requireDatabase(_req, res, next) {
  if (mongoose.connection.readyState !== 1) {
    return sendError(
      res,
      'Database is not connected. Configure MONGO_URI in backend/.env and restart.',
      503
    );
  }
  return next();
}

/**
 * Verifies the Bearer JWT token and attaches req.user for protected routes.
 */
export async function requireAuth(req, res, next) {
  if (!isJwtSecretConfigured()) {
    return sendError(res, 'Server JWT_SECRET is not configured.', 500);
  }

  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return sendError(res, 'Authentication required. Missing Bearer token.', 401);
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return sendError(res, 'Authentication required. Empty Bearer token.', 401);
  }

  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(decoded.userId);

    if (!user) {
      return sendError(res, 'Account no longer exists or token is invalid.', 401);
    }

    req.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      createdAt: user.createdAt,
    };

    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return sendError(res, 'Session expired. Please sign in again.', 401);
    }
    return sendError(res, 'Invalid authentication token.', 401);
  }
}

/**
 * Attaches req.user when a valid Bearer JWT is present, or leaves req.user null for guests.
 */
export async function optionalAuth(req, _res, next) {
  req.user = null;

  if (!isJwtSecretConfigured() || mongoose.connection.readyState !== 1) {
    return next();
  }

  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return next();
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return next();
  }

  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(decoded.userId);
    if (user) {
      req.user = {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
      };
    }
  } catch {
    req.user = null;
  }

  return next();
}
