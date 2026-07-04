# ============================================================================
# ConnectSphere API - Dockerfile (Multi-stage build)
# ============================================================================

# --- Build Stage ---
FROM node:20-alpine AS builder

WORKDIR /app

# Install build dependencies
RUN apk add --no-cache python3 make g++

# Copy package files
COPY apps/api/package.json apps/api/tsconfig.json ./
COPY apps/api/prisma ./prisma

# Install dependencies
RUN npm ci --only=production
RUN npm ci --only=development

# Copy source code
COPY apps/api/src ./src

# Generate Prisma client
RUN npx prisma generate

# Build TypeScript
RUN npm run build

# --- Production Stage ---
FROM node:20-alpine AS runner

WORKDIR /app

RUN apk add --no-cache tini

# Copy built files
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/package.json ./

# Create uploads directory
RUN mkdir -p public/uploads

EXPOSE 5000

ENV NODE_ENV=production

ENTRYPOINT ["/sbin/tini", "--"]
CMD ["node", "dist/app.js"]