# Multi-stage Dockerfile for React/TypeScript Frontend
# Optimized for production with code splitting and caching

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
    adduser -S frontend -u 1001 -G nodejs

WORKDIR /app

# Copy package files
COPY package*.json ./

# Stage 2: Dependencies installation
FROM base AS deps

# Install production dependencies
RUN npm ci --only=production && npm cache clean --force

# Stage 3: Development dependencies (for building)
FROM base AS deps-dev

# Install all dependencies including dev dependencies
RUN npm ci && npm cache clean --force

# Stage 4: Build stage
FROM deps-dev AS build

# Copy source code
COPY . .

# Set build-time environment variables
ARG VITE_API_URL
ARG VITE_NODE_ENV=production
ENV VITE_API_URL=$VITE_API_URL
ENV VITE_NODE_ENV=$VITE_NODE_ENV

# Build the application with optimizations
RUN npm run build

# Verify build output
RUN ls -la dist/

# Stage 5: Test stage (optional - can be used in CI/CD)
FROM deps-dev AS test

# Copy source code
COPY . .

# Run tests
RUN npm run test -- --coverage --watchAll=false

# Stage 6: Production image with Nginx
FROM nginx:alpine AS production

# Install security updates
RUN apk update && apk upgrade && \
    apk add --no-cache curl && \
    rm -rf /var/cache/apk/*

# Create nginx user and group
RUN addgroup -g 1001 -S nginx-app && \
    adduser -S nginx-app -u 1001 -G nginx-app

# Copy built application from build stage
COPY --from=build --chown=nginx-app:nginx-app /app/dist /usr/share/nginx/html

# Copy custom nginx configuration
COPY --chown=nginx-app:nginx-app nginx.conf /etc/nginx/nginx.conf

# Create nginx directories with proper permissions
RUN mkdir -p /var/cache/nginx /var/log/nginx /var/run && \
    chown -R nginx-app:nginx-app /var/cache/nginx /var/log/nginx /var/run /usr/share/nginx/html

# Remove default nginx files
RUN rm -f /etc/nginx/conf.d/default.conf

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:80/ || exit 1

# Expose port
EXPOSE 80

# Switch to non-root user
USER nginx-app

# Start nginx
CMD ["nginx", "-g", "daemon off;"]

# Stage 7: Development image
FROM deps-dev AS development

# Set NODE_ENV to development
ENV NODE_ENV=development
ENV VITE_PORT=5173

# Copy application code
COPY --chown=nodejs:nodejs . .

# Expose port
EXPOSE $VITE_PORT

# Switch to non-root user
USER nodejs

# Use dumb-init to handle signals properly
ENTRYPOINT ["dumb-init", "--"]

# Start development server
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]

# Labels for metadata
LABEL maintainer="Salix SOP System"
LABEL version="1.0.0"
LABEL description="Salix SOP System Frontend"
LABEL org.opencontainers.image.source="https://github.com/salix/sop-system"
