import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import { User } from '../models/index.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import { sendEmail } from '../integrations/email/emailService.js';
import { recordAuditLog } from '../services/auditService.js';

const REFRESH_COOKIE_NAME = 'aap_refresh_token';
const ACCESS_COOKIE_NAME = 'aap_access_token';

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

const signAccessToken = (user) =>
  jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
      propertyId: String(user.propertyId)
    },
    env.JWT_ACCESS_SECRET,
    { expiresIn: env.JWT_ACCESS_EXPIRES_IN }
  );

const signRefreshToken = (user) =>
  jwt.sign(
    {
      sub: String(user._id),
      jti: crypto.randomBytes(16).toString('hex')
    },
    env.JWT_REFRESH_SECRET,
    { expiresIn: env.JWT_REFRESH_EXPIRES_IN }
  );

const cookieOptions = (maxAgeMs) => ({
  httpOnly: true,
  secure: env.COOKIE_SECURE || env.NODE_ENV === 'production',
  sameSite: env.NODE_ENV === 'production' ? 'strict' : 'lax',
  maxAge: maxAgeMs,
  ...(env.COOKIE_DOMAIN ? { domain: env.COOKIE_DOMAIN } : {})
});

export const login = asyncHandler(async (req, res) => {
  const { identifier, email, password } = req.body;
  const loginKey = String(identifier || email || '').trim().toLowerCase();

  const user = await User.findOne({
    $or: [{ email: loginKey }, { username: loginKey }]
  }).select('+passwordHash +refreshTokens');

  if (!user || !user.isActive) {
    throw new ApiError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  if (user.isLocked()) {
    throw new ApiError(
      423,
      'Account temporarily locked due to multiple failed login attempts. Try again in 15 minutes.',
      'ACCOUNT_LOCKED'
    );
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    user.failedLoginAttempts += 1;
    if (user.failedLoginAttempts >= 5) {
      user.lockUntil = new Date(Date.now() + 15 * 60 * 1000);
    }
    await user.save();
    throw new ApiError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  user.failedLoginAttempts = 0;
  user.lockUntil = null;
  user.lastLoginAt = new Date();

  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);

  const now = new Date();
  const refreshExpiry = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  user.refreshTokens = user.refreshTokens
    .filter((rt) => rt.expiresAt > now)
    .slice(-4);
  user.refreshTokens.push({
    tokenHash: hashToken(refreshToken),
    expiresAt: refreshExpiry,
    userAgent: req.get('user-agent') || '',
    ipAddress: req.ip || ''
  });
  await user.save();

  res.cookie(ACCESS_COOKIE_NAME, accessToken, cookieOptions(15 * 60 * 1000));
  res.cookie(REFRESH_COOKIE_NAME, refreshToken, cookieOptions(7 * 24 * 60 * 60 * 1000));

  await recordAuditLog({
    propertyId: user.propertyId,
    actor: user._id,
    actorRole: user.role,
    action: 'ADMIN_LOGIN',
    entityType: 'User',
    entityId: user._id,
    ipAddress: req.ip || '',
    userAgent: req.get('user-agent') || ''
  });

  res.json({
    success: true,
    data: {
      accessToken,
      user: {
        id: user._id,
        name: user.name,
        username: user.username || '',
        email: user.email,
        phone: user.phone,
        role: user.role,
        propertyId: user.propertyId
      }
    }
  });
});

export const refreshSession = asyncHandler(async (req, res) => {
  const token = req.cookies?.[REFRESH_COOKIE_NAME];
  if (!token) {
    throw new ApiError(401, 'Refresh token missing.', 'REFRESH_REQUIRED');
  }

  let decoded;
  try {
    decoded = jwt.verify(token, env.JWT_REFRESH_SECRET);
  } catch {
    throw new ApiError(401, 'Refresh session expired.', 'INVALID_REFRESH');
  }

  const user = await User.findById(decoded.sub).select('+refreshTokens');
  if (!user || !user.isActive) {
    throw new ApiError(401, 'Account unavailable.', 'UNAUTHORIZED');
  }

  const now = new Date();
  const graceCutoff = new Date(now.getTime() - 15_000);
  const incomingHash = hashToken(token);

  // Clean out expired tokens and rotated tokens older than the 15s concurrency grace window
  user.refreshTokens = user.refreshTokens.filter(
    (rt) => rt.expiresAt > now && (!rt.rotatedAt || rt.rotatedAt > graceCutoff)
  );

  const matchingToken = user.refreshTokens.find((rt) => rt.tokenHash === incomingHash);

  if (!matchingToken) {
    // Unknown or expired-grace token reuse — revoke all refresh tokens for this user
    user.refreshTokens = [];
    await user.save();
    throw new ApiError(401, 'Session invalidated for security. Please log in again.', 'SESSION_REVOKED');
  }

  const newAccessToken = signAccessToken(user);

  // If this token was rotated within the last 15s by a parallel request, issue fresh accessToken
  // without wiping the session or issuing a competing refresh cookie.
  if (matchingToken.rotatedAt) {
    await user.save();
    res.cookie(ACCESS_COOKIE_NAME, newAccessToken, cookieOptions(15 * 60 * 1000));
    return res.json({
      success: true,
      data: {
        accessToken: newAccessToken,
        user: {
          id: user._id,
          name: user.name,
          username: user.username || '',
          email: user.email,
          phone: user.phone,
          role: user.role,
          propertyId: user.propertyId
        }
      }
    });
  }

  // First use: mark current token as rotated (kept for 15s grace window) and issue next refresh token
  matchingToken.rotatedAt = now;
  const newRefreshToken = signRefreshToken(user);
  user.refreshTokens = user.refreshTokens.slice(-8);
  user.refreshTokens.push({
    tokenHash: hashToken(newRefreshToken),
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    rotatedAt: null,
    userAgent: req.get('user-agent') || '',
    ipAddress: req.ip || ''
  });
  await user.save();

  res.cookie(ACCESS_COOKIE_NAME, newAccessToken, cookieOptions(15 * 60 * 1000));
  res.cookie(REFRESH_COOKIE_NAME, newRefreshToken, cookieOptions(7 * 24 * 60 * 60 * 1000));

  return res.json({
    success: true,
    data: {
      accessToken: newAccessToken,
      user: {
        id: user._id,
        name: user.name,
        username: user.username || '',
        email: user.email,
        phone: user.phone,
        role: user.role,
        propertyId: user.propertyId
      }
    }
  });
});

export const logout = asyncHandler(async (req, res) => {
  const token = req.cookies?.[REFRESH_COOKIE_NAME];
  if (token) {
    try {
      const decoded = jwt.verify(token, env.JWT_REFRESH_SECRET);
      const user = await User.findById(decoded.sub).select('+refreshTokens');
      if (user) {
        const incomingHash = hashToken(token);
        user.refreshTokens = user.refreshTokens.filter((rt) => rt.tokenHash !== incomingHash);
        await user.save();
      }
    } catch {
      // ignore expired token on logout
    }
  }

  res.clearCookie(ACCESS_COOKIE_NAME, cookieOptions(0));
  res.clearCookie(REFRESH_COOKIE_NAME, cookieOptions(0));
  res.json({ success: true, message: 'Logged out successfully.' });
});

export const getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    data: {
      user: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        phone: req.user.phone,
        role: req.user.role,
        propertyId: req.user.propertyId,
        lastLoginAt: req.user.lastLoginAt
      }
    }
  });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+passwordHash +refreshTokens');
  if (!user) {
    throw new ApiError(404, 'User not found.', 'USER_NOT_FOUND');
  }

  const ok = await user.comparePassword(currentPassword);
  if (!ok) {
    throw new ApiError(400, 'Current password is incorrect.', 'INVALID_CURRENT_PASSWORD');
  }

  user.passwordHash = await bcrypt.hash(newPassword, 12);
  user.refreshTokens = [];
  await user.save();

  await recordAuditLog({
    propertyId: user.propertyId,
    actor: user._id,
    actorRole: user.role,
    action: 'PASSWORD_CHANGED',
    entityType: 'User',
    entityId: user._id
  });

  res.json({ success: true, message: 'Password updated successfully. Please sign in again.' });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email: email.toLowerCase(), isActive: true }).select(
    '+resetPasswordTokenHash +resetPasswordExpiresAt'
  );

  if (user) {
    const rawToken = crypto.randomBytes(32).toString('hex');
    user.resetPasswordTokenHash = hashToken(rawToken);
    user.resetPasswordExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
    await user.save();

    const resetUrl = `${env.CLIENT_URL}/admin/reset-password?token=${rawToken}`;
    await sendEmail({
      to: user.email,
      subject: 'Aadhi Aanandha Palace Admin Password Reset',
      text: `Reset your admin password using this link (valid for 30 minutes): ${resetUrl}`,
      html: `<p>Reset your Aadhi Aanandha Palace admin password using this link (valid for 30 minutes):</p><p><a href="${resetUrl}">${resetUrl}</a></p>`
    });
  }

  // Always return generic success to prevent account enumeration
  res.json({
    success: true,
    message: 'If an account matches that email, a password reset link has been sent.'
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  const tokenHash = hashToken(token);

  const user = await User.findOne({
    resetPasswordTokenHash: tokenHash,
    resetPasswordExpiresAt: { $gt: new Date() },
    isActive: true
  }).select('+passwordHash +refreshTokens +resetPasswordTokenHash +resetPasswordExpiresAt');

  if (!user) {
    throw new ApiError(400, 'Password reset token is invalid or expired.', 'INVALID_RESET_TOKEN');
  }

  user.passwordHash = await bcrypt.hash(password, 12);
  user.resetPasswordTokenHash = null;
  user.resetPasswordExpiresAt = null;
  user.refreshTokens = [];
  user.failedLoginAttempts = 0;
  user.lockUntil = null;
  await user.save();

  res.json({ success: true, message: 'Password has been reset. You may now log in.' });
});
