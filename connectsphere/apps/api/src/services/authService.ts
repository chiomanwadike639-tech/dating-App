// ============================================================================
// ConnectSphere - Authentication Service
// ============================================================================

import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import speakeasy from 'speakeasy';
import QRCode from 'qrcode';
import { prisma } from '../config/database';
import { generateTokenPair, verifyRefreshToken } from '../utils/jwt';
import { AppError } from '../middleware/errorHandler';
import { JwtPayload } from '../types';

const SALT_ROUNDS = 12;

// ============================================================================
// REGISTRATION
// ============================================================================

export async function registerWithEmail(data: {
  email: string;
  password: string;
  username: string;
  displayName?: string;
}) {
  const existingUser = await prisma.user.findFirst({
    where: {
      OR: [{ email: data.email }, { username: data.username }],
    },
  });

  if (existingUser) {
    if (existingUser.email === data.email) {
      throw new AppError('Email already registered', 409, 'EMAIL_EXISTS');
    }
    throw new AppError('Username already taken', 409, 'USERNAME_EXISTS');
  }

  const passwordHash = await bcrypt.hash(data.password, SALT_ROUNDS);
  const referralCode = generateReferralCode();

  const user = await prisma.user.create({
    data: {
      email: data.email,
      passwordHash,
      username: data.username,
      displayName: data.displayName || data.username,
      referralCode,
    },
  });

  // Generate email verification token
  const verificationToken = uuidv4();
  await prisma.verificationToken.create({
    data: {
      userId: user.id,
      token: verificationToken,
      type: 'EMAIL_VERIFICATION',
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
    },
  });

  // TODO: Send verification email via emailService.sendVerificationEmail()

  const tokens = generateTokenPair({
    userId: user.id,
    email: user.email || undefined,
    role: user.role,
  });

  // Store session
  await prisma.session.create({
    data: {
      userId: user.id,
      refreshToken: tokens.refreshToken,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });

  return {
    user: sanitizeUser(user),
    tokens,
    verificationToken, // Remove in production, send via email
  };
}

export async function registerWithPhone(data: {
  phone: string;
  password: string;
  username: string;
  countryCode: string;
}) {
  const existingUser = await prisma.user.findFirst({
    where: {
      OR: [{ phone: data.phone }, { username: data.username }],
    },
  });

  if (existingUser) {
    if (existingUser.phone === data.phone) {
      throw new AppError('Phone number already registered', 409, 'PHONE_EXISTS');
    }
    throw new AppError('Username already taken', 409, 'USERNAME_EXISTS');
  }

  const passwordHash = await bcrypt.hash(data.password, SALT_ROUNDS);
  const referralCode = generateReferralCode();

  const user = await prisma.user.create({
    data: {
      phone: data.phone,
      phoneCountryCode: data.countryCode,
      passwordHash,
      username: data.username,
      displayName: data.username,
      referralCode,
    },
  });

  // Generate phone verification OTP
  const otp = generateOTP();
  await prisma.verificationToken.create({
    data: {
      userId: user.id,
      token: otp,
      type: 'PHONE_VERIFICATION',
      expiresAt: new Date(Date.now() + 10 * 60 * 1000), // 10 minutes
    },
  });

  // TODO: Send SMS via smsService.sendOTP()

  const tokens = generateTokenPair({
    userId: user.id,
    role: user.role,
  });

  await prisma.session.create({
    data: {
      userId: user.id,
      refreshToken: tokens.refreshToken,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });

  return {
    user: sanitizeUser(user),
    tokens,
    otp, // Remove in production, send via SMS
  };
}

// ============================================================================
// LOGIN
// ============================================================================

export async function login(emailOrPhone: string, password: string) {
  const user = await prisma.user.findFirst({
    where: {
      OR: [{ email: emailOrPhone }, { phone: emailOrPhone }],
    },
  });

  if (!user || !user.passwordHash) {
    throw new AppError('Invalid credentials', 401, 'INVALID_CREDENTIALS');
  }

  if (!user.isActive || user.isBanned) {
    throw new AppError('Account is suspended or banned', 403, 'ACCOUNT_DISABLED');
  }

  const isValidPassword = await bcrypt.compare(password, user.passwordHash);
  if (!isValidPassword) {
    throw new AppError('Invalid credentials', 401, 'INVALID_CREDENTIALS');
  }

  // Check 2FA
  if (user.twoFactorEnabled) {
    return {
      requiresTwoFactor: true,
      userId: user.id,
      message: '2FA code required',
    };
  }

  const tokens = generateTokenPair({
    userId: user.id,
    email: user.email || undefined,
    role: user.role,
  });

  await prisma.session.create({
    data: {
      userId: user.id,
      refreshToken: tokens.refreshToken,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });

  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  return {
    user: sanitizeUser(user),
    tokens,
    requiresTwoFactor: false,
  };
}

// ============================================================================
// TWO-FACTOR AUTHENTICATION
// ============================================================================

export async function verifyTwoFactor(userId: string, token: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || !user.twoFactorSecret) {
    throw new AppError('2FA not configured', 400, '2FA_NOT_CONFIGURED');
  }

  const verified = speakeasy.totp.verify({
    secret: user.twoFactorSecret,
    encoding: 'base32',
    token,
    window: 1,
  });

  if (!verified) {
    // Check backup codes
    const backupCode = await prisma.twoFactorBackupCode.findFirst({
      where: { userId, code: token, isUsed: false },
    });
    if (!backupCode) {
      throw new AppError('Invalid 2FA code', 401, 'INVALID_2FA');
    }
    await prisma.twoFactorBackupCode.update({
      where: { id: backupCode.id },
      data: { isUsed: true, usedAt: new Date() },
    });
  }

  const tokens = generateTokenPair({
    userId: user.id,
    email: user.email || undefined,
    role: user.role,
  });

  await prisma.session.create({
    data: {
      userId: user.id,
      refreshToken: tokens.refreshToken,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });

  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  return { user: sanitizeUser(user), tokens };
}

export async function enableTwoFactor(userId: string, password: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || !user.passwordHash) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }

  const isValid = await bcrypt.compare(password, user.passwordHash);
  if (!isValid) {
    throw new AppError('Invalid password', 401, 'INVALID_PASSWORD');
  }

  const secret = speakeasy.generateSecret({
    name: `ConnectSphere:${user.email || user.username}`,
  });

  // Generate backup codes
  const backupCodes = Array.from({ length: 8 }, () =>
    Math.random().toString(36).substring(2, 10).toUpperCase()
  );

  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { twoFactorSecret: secret.base32, twoFactorEnabled: false },
    }),
    prisma.twoFactorBackupCode.deleteMany({ where: { userId } }),
    ...backupCodes.map((code) =>
      prisma.twoFactorBackupCode.create({
        data: { userId, code },
      })
    ),
  ]);

  const qrCode = await QRCode.toDataURL(secret.otpauth_url || '');

  return {
    secret: secret.base32,
    qrCode,
    backupCodes,
  };
}

export async function confirmTwoFactor(userId: string, token: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || !user.twoFactorSecret) {
    throw new AppError('2FA not initialized', 400, '2FA_NOT_INITIALIZED');
  }

  const verified = speakeasy.totp.verify({
    secret: user.twoFactorSecret,
    encoding: 'base32',
    token,
    window: 1,
  });

  if (!verified) {
    throw new AppError('Invalid 2FA code', 400, 'INVALID_2FA_CODE');
  }

  await prisma.user.update({
    where: { id: userId },
    data: { twoFactorEnabled: true },
  });

  return { message: '2FA enabled successfully' };
}

export async function disableTwoFactor(userId: string, password: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || !user.passwordHash) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }

  const isValid = await bcrypt.compare(password, user.passwordHash);
  if (!isValid) {
    throw new AppError('Invalid password', 401, 'INVALID_PASSWORD');
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { twoFactorSecret: null, twoFactorEnabled: false },
    }),
    prisma.twoFactorBackupCode.deleteMany({ where: { userId } }),
  ]);

  return { message: '2FA disabled successfully' };
}

// ============================================================================
// TOKEN MANAGEMENT
// ============================================================================

export async function refreshTokens(refreshToken: string) {
  let decoded: JwtPayload & { tokenId: string };
  try {
    decoded = verifyRefreshToken(refreshToken);
  } catch {
    throw new AppError('Invalid refresh token', 401, 'INVALID_REFRESH_TOKEN');
  }

  const session = await prisma.session.findUnique({
    where: { refreshToken },
    include: { user: true },
  });

  if (!session || session.isRevoked || session.expiresAt < new Date()) {
    throw new AppError('Refresh token expired or revoked', 401, 'SESSION_EXPIRED');
  }

  // Revoke old session
  await prisma.session.update({
    where: { id: session.id },
    data: { isRevoked: true },
  });

  const tokens = generateTokenPair({
    userId: session.user.id,
    email: session.user.email || undefined,
    role: session.user.role,
  });

  // Create new session
  await prisma.session.create({
    data: {
      userId: session.user.id,
      refreshToken: tokens.refreshToken,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });

  return tokens;
}

export async function logout(refreshToken: string) {
  await prisma.session.updateMany({
    where: { refreshToken },
    data: { isRevoked: true },
  });
}

export async function logoutAllSessions(userId: string) {
  await prisma.session.updateMany({
    where: { userId, isRevoked: false },
    data: { isRevoked: true },
  });
}

// ============================================================================
// PASSWORD MANAGEMENT
// ============================================================================

export async function forgotPassword(email: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    // Don't reveal if email exists
    return { message: 'If the email exists, a reset link has been sent.' };
  }

  const resetToken = uuidv4();
  await prisma.verificationToken.create({
    data: {
      userId: user.id,
      token: resetToken,
      type: 'PASSWORD_RESET',
      expiresAt: new Date(Date.now() + 1 * 60 * 60 * 1000), // 1 hour
    },
  });

  // TODO: Send reset email via emailService.sendPasswordResetEmail()

  return {
    message: 'If the email exists, a reset link has been sent.',
    resetToken, // Remove in production, send via email
  };
}

export async function resetPassword(token: string, newPassword: string) {
  const verificationToken = await prisma.verificationToken.findUnique({
    where: { token },
  });

  if (!verificationToken || verificationToken.usedAt || verificationToken.expiresAt < new Date()) {
    throw new AppError('Invalid or expired reset token', 400, 'INVALID_TOKEN');
  }

  if (verificationToken.type !== 'PASSWORD_RESET') {
    throw new AppError('Invalid token type', 400, 'INVALID_TOKEN_TYPE');
  }

  const passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);

  await prisma.$transaction([
    prisma.user.update({
      where: { id: verificationToken.userId },
      data: { passwordHash },
    }),
    prisma.verificationToken.update({
      where: { id: verificationToken.id },
      data: { usedAt: new Date() },
    }),
    prisma.session.updateMany({
      where: { userId: verificationToken.userId, isRevoked: false },
      data: { isRevoked: true },
    }),
  ]);

  return { message: 'Password reset successfully' };
}

export async function changePassword(userId: string, currentPassword: string, newPassword: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || !user.passwordHash) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }

  const isValid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!isValid) {
    throw new AppError('Current password is incorrect', 401, 'INVALID_PASSWORD');
  }

  const passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash },
  });

  return { message: 'Password changed successfully' };
}

// ============================================================================
// EMAIL & PHONE VERIFICATION
// ============================================================================

export async function verifyEmail(token: string) {
  const verificationToken = await prisma.verificationToken.findUnique({
    where: { token },
  });

  if (!verificationToken || verificationToken.usedAt || verificationToken.expiresAt < new Date()) {
    throw new AppError('Invalid or expired verification token', 400, 'INVALID_TOKEN');
  }

  if (verificationToken.type !== 'EMAIL_VERIFICATION') {
    throw new AppError('Invalid token type', 400, 'INVALID_TOKEN_TYPE');
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: verificationToken.userId },
      data: { emailVerified: true },
    }),
    prisma.verificationToken.update({
      where: { id: verificationToken.id },
      data: { usedAt: new Date() },
    }),
  ]);

  return { message: 'Email verified successfully' };
}

export async function verifyPhone(phone: string, code: string) {
  const user = await prisma.user.findUnique({ where: { phone } });
  if (!user) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }

  const verificationToken = await prisma.verificationToken.findFirst({
    where: {
      userId: user.id,
      token: code,
      type: 'PHONE_VERIFICATION',
      usedAt: null,
      expiresAt: { gt: new Date() },
    },
  });

  if (!verificationToken) {
    throw new AppError('Invalid or expired verification code', 400, 'INVALID_CODE');
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: { phoneVerified: true },
    }),
    prisma.verificationToken.update({
      where: { id: verificationToken.id },
      data: { usedAt: new Date() },
    }),
  ]);

  return { message: 'Phone verified successfully' };
}

export async function resendVerification(email?: string, phone?: string) {
  if (email) {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) throw new AppError('User not found', 404, 'USER_NOT_FOUND');

    const token = uuidv4();
    await prisma.verificationToken.create({
      data: {
        userId: user.id,
        token,
        type: 'EMAIL_VERIFICATION',
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });
    // TODO: Send email
    return { message: 'Verification email sent' };
  }

  if (phone) {
    const user = await prisma.user.findUnique({ where: { phone } });
    if (!user) throw new AppError('User not found', 404, 'USER_NOT_FOUND');

    const otp = generateOTP();
    await prisma.verificationToken.create({
      data: {
        userId: user.id,
        token: otp,
        type: 'PHONE_VERIFICATION',
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      },
    });
    // TODO: Send SMS
    return { message: 'Verification SMS sent', otp }; // Remove otp in production
  }

  throw new AppError('Email or phone required', 400, 'INVALID_REQUEST');
}

// ============================================================================
// HELPERS
// ============================================================================

function sanitizeUser(user: any) {
  const { passwordHash, twoFactorSecret, ...safeUser } = user;
  return safeUser;
}

function generateReferralCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}