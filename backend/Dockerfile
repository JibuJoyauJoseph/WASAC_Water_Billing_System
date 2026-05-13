# ── Stage 1: Build ────────────────────────────────────────────────────────────
FROM node:18-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .

# ── Stage 2: Production ────────────────────────────────────────────────────────
FROM node:18-alpine AS production
LABEL maintainer="WASAC Water Billing System"
LABEL version="1.0.0"

ENV NODE_ENV=production
WORKDIR /app

# Create non-root user for security
RUN addgroup -g 1001 -S nodejs && adduser -S wbms -u 1001

COPY --from=builder --chown=wbms:nodejs /app/node_modules ./node_modules
COPY --chown=wbms:nodejs . .

USER wbms
EXPOSE 5000

HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD wget -qO- http://localhost:5000/health || exit 1

CMD ["node", "src/server.js"]
