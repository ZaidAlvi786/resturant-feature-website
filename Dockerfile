# Production image: one long-running Node server (live order updates use server-sent events).
FROM node:24-alpine
WORKDIR /app
COPY package.json package-lock.json ./
# Development dependencies are kept: the build needs them, and scripts/db.ts runs through tsx.
RUN npm ci
COPY . .
