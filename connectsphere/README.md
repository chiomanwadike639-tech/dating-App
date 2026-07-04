# ConnectSphere - Enterprise Social Networking Ecosystem

## 📋 Overview

ConnectSphere is a production-ready enterprise social networking platform combining Dating, Family Networks, Creator/Talent content, Real-time Messaging, Video/Audio Calls, Referral Rewards, and an Admin Management System.

## 🏗️ Architecture

```
connectsphere/
├── apps/
│   ├── api/          # Express.js Backend (TypeScript)
│   ├── web/          # Next.js 15 Frontend (React/TypeScript)
│   └── worker/       # Background Job Worker
├── packages/
│   └── shared/       # Shared types, validators, constants
├── docker/
│   ├── api/          # API Dockerfile
│   ├── web/          # Frontend Dockerfile
│   └── nginx/        # Nginx config + Dockerfile
├── docker-compose.yml
└── .env.example
```

## 🚀 Quick Start

### Prerequisites
- Node.js 20+
- PostgreSQL 16+
- Redis 7+
- Docker & Docker Compose (optional)

### Local Development

1. **Clone and install dependencies**
```bash
cd apps/api && npm install
cd ../../apps/web && npm install
cd ../..
```

2. **Set up environment variables**
```bash
cp .env.example .env
# Edit .env with your configuration
```

3. **Run database migrations**
```bash
cd apps/api
npx prisma migrate dev --name init
npx prisma generate
cd ../..
```

4. **Start development servers**
```bash
npm run dev
```
- API: http://localhost:5000
- Web: http://localhost:3000

### Docker Deployment

```bash
# Copy and configure environment
cp .env.example .env

# Start all services
docker-compose up -d

# View logs
docker-compose logs -f api web
```

## 📦 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 15, React 19, TypeScript, Tailwind CSS, Framer Motion |
| Backend | Node.js, Express.js, TypeScript |
| Database | PostgreSQL 16 with Prisma ORM |
| Realtime | Socket.io with Redis adapter |
| Video/Audio | WebRTC with TURN server |
| Auth | JWT, Google OAuth, Facebook OAuth |
| Storage | AWS S3 |
| Payments | Stripe, Paystack |
| Notifications | Firebase Cloud Messaging |
| Containerization | Docker, Docker Compose |
| Reverse Proxy | Nginx |

## 📁 API Routes

### Health
- `GET /api/health` - Health check

### Authentication
- `POST /api/auth/register/email` - Email registration
- `POST /api/auth/register/phone` - Phone registration
- `POST /api/auth/login` - Login
- `POST /api/auth/logout` - Logout
- `POST /api/auth/refresh` - Refresh tokens
- `POST /api/auth/forgot-password` - Forgot password
- `POST /api/auth/reset-password` - Reset password
- `POST /api/auth/verify-email` - Verify email
- `POST /api/auth/verify-phone` - Verify phone
- `POST /api/auth/two-factor/enable` - Enable 2FA
- `POST /api/auth/two-factor/verify` - Verify 2FA
- `POST /api/auth/two-factor/disable` - Disable 2FA
- `GET /api/auth/me` - Get current user

### Dating Profiles
- `POST /api/dating-profiles` - Create dating profile
- `GET /api/dating-profiles/me` - Get my dating profile
- `PUT /api/dating-profiles/me` - Update dating profile
- `POST /api/dating-profiles/me/photos` - Upload photo (max 6)
- `DELETE /api/dating-profiles/me/photos/:id` - Delete photo
- `GET /api/dating-profiles/:username` - View public profile

### Swipe & Match
- `GET /api/swipes/candidates` - Get potential matches
- `POST /api/swipes/swipe` - Record swipe
- `GET /api/swipes/daily-limit` - Check daily limits
- `GET /api/matches` - Get matches
- `DELETE /api/matches/:id` - Unmatch

### Messaging
- `POST /api/conversations` - Create conversation
- `GET /api/conversations` - List conversations
- `GET /api/messages/:conversationId` - Get messages
- `POST /api/messages` - Send message
- `POST /api/messages/read` - Mark as read

### Family Network
- `POST /api/families` - Create family
- `GET /api/families` - List user families
- `GET /api/families/:id` - Get family details
- `POST /api/families/:id/invite` - Invite member
- `POST /api/families/:id/events` - Create event
- `POST /api/families/:id/posts` - Create announcement

### Creator Platform
- `POST /api/creators/apply` - Apply for creator program
- `POST /api/creators/content` - Upload content
- `GET /api/creators/feed` - Get content feed
- `GET /api/creators/trending` - Trending content
- `GET /api/creators/dashboard` - Creator dashboard
- `POST /api/creators/:id/follow` - Follow/unfollow

### Referral System
- `GET /api/referrals/stats` - Get referral stats
- `POST /api/referrals/apply` - Apply referral code

### Notifications
- `GET /api/notifications` - Get notifications
- `PUT /api/notifications/:id/read` - Mark as read
- `PUT /api/notifications/read-all` - Mark all as read

### Admin
- `GET /api/admin/users` - List users
- `POST /api/admin/users/:id/ban` - Ban user
- `GET /api/admin/reports` - List reports
- `POST /api/admin/reports/:id/resolve` - Resolve report
- `GET /api/admin/analytics` - Analytics dashboard
- `POST /api/admin/creators/:id/approve` - Approve creator

## 🔒 Security Features

- **JWT** - Short-lived access tokens (15min) + refresh tokens (7 days)
- **Password Hashing** - bcrypt with 12 salt rounds
- **Rate Limiting** - Per-route and global rate limits
- **Helmet** - Security headers (CSP, HSTS, XSS, etc.)
- **XSS Protection** - Input sanitization via `xss` package
- **CSRF** - Double-submit cookie pattern
- **2FA** - TOTP-based with backup codes
- **Input Validation** - Zod schemas on all endpoints

## 🗄️ Database Models

### Core
- User, Account, Session, VerificationToken, TwoFactorBackupCode

### Dating
- DatingProfile, DatingPhoto, Swipe, Match, Report, Block

### Family
- Family, FamilyMember, FamilyTreeNode, FamilyEvent, FamilyPost

### Social
- FriendRequest, Follow

### Messaging
- Conversation, ConversationParticipant, Message, MessageMedia, MessageRead

### Calls
- Call, CallParticipant

### Creator
- CreatorProfile, CreatorContent, ContentLike, ContentComment, SavedContent

### System
- Notification, Payment, Payout, AdminLog

## 🎨 Frontend Pages

### Public
- `/` - Landing page
- `/auth/login` - Login with 2FA support
- `/auth/register` - Registration (email/phone)
- `/auth/forgot-password` - Password reset
- `/auth/verify-email` - Email verification
- `/auth/verify-phone` - Phone verification

### Dating
- `/dating/discover` - Swipe interface
- `/dating/matches` - Match list
- `/dating/profile` - Dating profile
- `/dating/edit-profile` - Edit dating profile
- `/dating/search` - Advanced search

### Messaging
- `/messages` - Conversation list
- `/messages/[id]` - Chat window
- `/call/[id]` - Voice/video call

### Family
- `/family` - Family dashboard
- `/family/[id]` - Family details
- `/family/tree` - Family tree builder
- `/family/events` - Family events

### Creator
- `/creator` - Creator feed
- `/creator/upload` - Upload content
- `/creator/[username]` - Creator profile

### Other
- `/feed` - Social feed
- `/notifications` - Notifications
- `/settings/profile` - Profile settings
- `/settings/security` - Security settings
- `/referral` - Referral dashboard
- `/admin/*` - Admin panel

## 🐳 Production Checklist

- [ ] Set strong JWT secrets in `.env`
- [ ] Configure SSL certificates in `docker/nginx/ssl/`
- [ ] Set up AWS S3 bucket for uploads
- [ ] Configure SendGrid or SMTP for emails
- [ ] Set up Twilio for SMS
- [ ] Configure Stripe/Paystack for payments
- [ ] Set up TURN server for WebRTC calls
- [ ] Configure Firebase Cloud Messaging
- [ ] Set up monitoring (Prometheus, Grafana)
- [ ] Configure CI/CD pipeline
- [ ] Set up log aggregation (ELK stack)
- [ ] Configure backup strategy for PostgreSQL

## 📄 License

MIT

---

Built with ❤️ by the ConnectSphere Team