# Simple single-stage build for Railway
FROM node:20-alpine

# Install system dependencies
RUN apk update && apk upgrade && apk add --no-cache curl

# Create app directory
WORKDIR /app

# Copy package files
COPY backend/package*.json ./backend/
COPY frontend/package*.json ./frontend/

# Install backend dependencies
WORKDIR /app/backend
RUN npm ci --omit=dev

# Copy all source files first
WORKDIR /app
COPY backend/ ./backend/
COPY frontend/ ./frontend/

# Install frontend dependencies and build
WORKDIR /app/frontend
RUN npm ci && npm run build

# Set working directory to backend
WORKDIR /app/backend

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:3000/api/health || exit 1

# Start the application
CMD ["node", "working-server.js"]
