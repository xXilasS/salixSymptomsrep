# Multi-stage Dockerfile for Node.js/Express Backend
# Optimized for production with security best practices

# Stage 1: Base image with Node.js
FROM node:18-alpine AS base

# Install security updates and required packages
RUN apk update && apk upgrade && \
    apk add --no-cache \
    dumb-init \
    curl \
    && rm -rf /var/cache/apk/*

# Create app directory and user for security
RUN addgroup -g 1001 -S nodejs && \
    adduser -S backend -u 1001 -G nodejs

WORKDIR /app

# Copy package files
COPY package*.json ./

# Stage 2: Dependencies installation
FROM base AS deps

# Install all dependencies (including dev dependencies for building)
RUN npm ci --only=production && npm cache clean --force

# Stage 3: Development dependencies (for building/testing)
FROM base AS deps-dev

# Install all dependencies including dev dependencies
RUN npm ci && npm cache clean --force

# Stage 4: Build stage (if needed for TypeScript compilation or other build steps)
FROM deps-dev AS build

# Copy source code
COPY . .

# Run any build steps if needed (TypeScript compilation, etc.)
# RUN npm run build

# Stage 5: Test stage (optional - can be used in CI/CD)
FROM deps-dev AS test

# Copy source code
COPY . .

# Run tests
RUN npm test

# Stage 6: Production image
FROM base AS production

# Set NODE_ENV to production
ENV NODE_ENV=production
ENV PORT=3001

# Copy production dependencies from deps stage
COPY --from=deps --chown=nodejs:nodejs /app/node_modules ./node_modules

# Copy application code
COPY --chown=nodejs:nodejs . .

# Create necessary directories with proper permissions
RUN mkdir -p /app/logs /app/uploads /app/temp && \
    chown -R nodejs:nodejs /app/logs /app/uploads /app/temp

# Remove unnecessary files for production
RUN rm -rf \
    tests/ \
    *.test.js \
    *.spec.js \
    .git/ \
    .gitignore \
    README.md \
    Dockerfile \
    docker-compose.yml

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:$PORT/api/health || exit 1

# Expose port
EXPOSE $PORT

# Switch to non-root user
USER nodejs

# Use dumb-init to handle signals properly
ENTRYPOINT ["dumb-init", "--"]

# Start the application
CMD ["node", "working-server.js"]

# Stage 7: Development image
FROM deps-dev AS development

# Set NODE_ENV to development
ENV NODE_ENV=development
ENV PORT=3001

# Copy application code
COPY --chown=nodejs:nodejs . .

# Create necessary directories
RUN mkdir -p /app/logs /app/uploads /app/temp && \
    chown -R nodejs:nodejs /app/logs /app/uploads /app/temp

# Install nodemon for development
RUN npm install -g nodemon

# Expose port
EXPOSE $PORT

# Switch to non-root user
USER nodejs

# Use dumb-init to handle signals properly
ENTRYPOINT ["dumb-init", "--"]

# Start with nodemon for development
CMD ["nodemon", "working-server.js"]

# Labels for metadata
LABEL maintainer="Salix SOP System"
LABEL version="1.0.0"
LABEL description="Salix SOP System Backend API"
LABEL org.opencontainers.image.source="https://github.com/salix/sop-system"
