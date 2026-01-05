# Use Bun base image
FROM oven/bun:1.1-alpine AS base

WORKDIR /app

# Install dependencies stage
FROM base AS deps

# Copy workspace files for dependency resolution
COPY package.json ./
COPY core/package.json ./core/
COPY api/package.json ./api/

# Install dependencies
RUN bun install

# Build stage
FROM base AS builder

WORKDIR /app

# Copy dependencies from deps stage
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/core/node_modules ./core/node_modules
COPY --from=deps /app/api/node_modules ./api/node_modules

# Copy source code
COPY core ./core
COPY api ./api

# Production stage
FROM base AS runner

WORKDIR /app

# Copy built application
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/core ./core
COPY --from=builder /app/api ./api

# Set working directory to the app
WORKDIR /app/api

# Expose port
EXPOSE 3000

# Set environment
ENV NODE_ENV=production
ENV PORT=3000

# Start the application
CMD ["bun", "run", "src/index.ts"]
