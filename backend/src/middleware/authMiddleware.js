import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import { User } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';

export const authenticate = async (req, _res, next) => {
  try {
    const authHeader = req.headers.authorization;
    const token =
      authHeader && authHeader.startsWith('Bearer ')
        ? authHeader.slice(7).trim()
        : req.cookies?.aap_access_token;

    if (!token) {
      return next(new ApiError(401, 'Authentication required.', 'UNAUTHORIZED'));
    }

    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET);
    const user = await User.findById(decoded.sub).lean();

    if (!user || !user.isActive) {
      return next(new ApiError(401, 'Account is inactive or no longer exists.', 'UNAUTHORIZED'));
    }

    req.user = user;
    req.propertyId = user.propertyId;
    return next();
  } catch (err) {
    return next(new ApiError(401, 'Invalid or expired authentication token.', 'INVALID_TOKEN'));
  }
};

export const authorizeRoles = (...allowedRoles) => (req, _res, next) => {
  if (!req.user) {
    return next(new ApiError(401, 'Authentication required.', 'UNAUTHORIZED'));
  }
  if (!allowedRoles.includes(req.user.role)) {
    return next(
      new ApiError(403, 'You do not have permission to perform this action.', 'FORBIDDEN')
    );
  }
  return next();
};
