// ============================================================================
// ConnectSphere - Passport OAuth Configuration
// ============================================================================

import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { Strategy as FacebookStrategy } from 'passport-facebook';
import { prisma } from './database';
import { generateTokenPair } from '../utils/jwt';

// --- Google OAuth Strategy ---
if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        callbackURL: process.env.GOOGLE_CALLBACK_URL || 'http://localhost:5000/api/auth/oauth/google/callback',
        scope: ['profile', 'email'],
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          const email = profile.emails?.[0]?.value;
          if (!email) {
            return done(new Error('No email provided by Google'), undefined);
          }

          // Check if account already linked
          let account = await prisma.account.findFirst({
            where: {
              provider: 'GOOGLE',
              providerAccountId: profile.id,
            },
            include: { user: true },
          });

          if (account) {
            // Update tokens
            await prisma.account.update({
              where: { id: account.id },
              data: { accessToken, refreshToken },
            });
            const tokens = generateTokenPair({
              userId: account.user.id,
              email: account.user.email || undefined,
              role: account.user.role,
            });
            return done(null, { user: account.user, tokens });
          }

          // Check if email already registered
          let user = await prisma.user.findUnique({ where: { email } });

          if (user) {
            // Link account
            await prisma.account.create({
              data: {
                userId: user.id,
                provider: 'GOOGLE',
                providerAccountId: profile.id,
                accessToken,
                refreshToken,
              },
            });
          } else {
            // Create new user
            const username = `user_${profile.id.substring(0, 8)}`;
            user = await prisma.user.create({
              data: {
                email,
                emailVerified: true,
                username,
                displayName: profile.displayName || username,
                profilePhoto: profile.photos?.[0]?.value,
                referralCode: generateCode(),
              },
            });

            await prisma.account.create({
              data: {
                userId: user.id,
                provider: 'GOOGLE',
                providerAccountId: profile.id,
                accessToken,
                refreshToken,
              },
            });
          }

          const tokens = generateTokenPair({
            userId: user.id,
            email: user.email || undefined,
            role: user.role,
          });

          return done(null, { user, tokens });
        } catch (error) {
          return done(error as Error, undefined);
        }
      }
    )
  );
}

// --- Facebook OAuth Strategy ---
if (process.env.FACEBOOK_APP_ID && process.env.FACEBOOK_APP_SECRET) {
  passport.use(
    new FacebookStrategy(
      {
        clientID: process.env.FACEBOOK_APP_ID,
        clientSecret: process.env.FACEBOOK_APP_SECRET,
        callbackURL: process.env.FACEBOOK_CALLBACK_URL || 'http://localhost:5000/api/auth/oauth/facebook/callback',
        profileFields: ['id', 'emails', 'name', 'photos', 'displayName'],
        enableProof: true,
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          const email = profile.emails?.[0]?.value;

          let account = await prisma.account.findFirst({
            where: {
              provider: 'FACEBOOK',
              providerAccountId: profile.id,
            },
            include: { user: true },
          });

          if (account) {
            await prisma.account.update({
              where: { id: account.id },
              data: { accessToken, refreshToken },
            });
            const tokens = generateTokenPair({
              userId: account.user.id,
              email: account.user.email || undefined,
              role: account.user.role,
            });
            return done(null, { user: account.user, tokens });
          }

          let user = email
            ? await prisma.user.findUnique({ where: { email } })
            : null;

          if (user) {
            await prisma.account.create({
              data: {
                userId: user.id,
                provider: 'FACEBOOK',
                providerAccountId: profile.id,
                accessToken,
                refreshToken,
              },
            });
          } else {
            const username = `fb_${profile.id.substring(0, 8)}`;
            const name = profile.displayName || `${profile.name?.givenName || ''} ${profile.name?.familyName || ''}`.trim() || username;
            user = await prisma.user.create({
              data: {
                email: email || undefined,
                username,
                displayName: name,
                profilePhoto: profile.photos?.[0]?.value,
                emailVerified: !!email,
                referralCode: generateCode(),
              },
            });

            await prisma.account.create({
              data: {
                userId: user.id,
                provider: 'FACEBOOK',
                providerAccountId: profile.id,
                accessToken,
                refreshToken,
              },
            });
          }

          const tokens = generateTokenPair({
            userId: user.id,
            email: user.email || undefined,
            role: user.role,
          });

          return done(null, { user, tokens });
        } catch (error) {
          return done(error as Error, undefined);
        }
      }
    )
  );
}

function generateCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

export default passport;