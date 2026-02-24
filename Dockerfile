# ── Stage 1: Builder ──────────────────────────────────────────────────────────
FROM node:22-alpine AS builder

WORKDIR /app

# Install build tools for native modules (better-sqlite3)
RUN apk add --no-cache python3 make g++

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# Prune dev dependencies
RUN npm prune --production

# ── Stage 2: Runner ───────────────────────────────────────────────────────────
FROM node:22-alpine AS runner

WORKDIR /app

# Create non-root user
RUN addgroup -g 1001 -S diary && \
    adduser -u 1001 -S diary -G diary

# Copy production artifacts
COPY --from=builder --chown=diary:diary /app/build ./build
COPY --from=builder --chown=diary:diary /app/node_modules ./node_modules
COPY --from=builder --chown=diary:diary /app/package.json ./package.json

# Persistent data directories
RUN mkdir -p /app/data /app/uploads/images && \
    chown -R diary:diary /app/data /app/uploads

USER diary

EXPOSE 3000

ENV NODE_ENV=production \
    PORT=3000 \
    HOST=0.0.0.0

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://localhost:3000/api/health || exit 1

CMD ["node", "build"]
