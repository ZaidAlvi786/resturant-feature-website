# Production image: one long-running Node server (live order updates use server-sent events).
FROM node:24-alpine
WORKDIR /app
COPY package.json package-lock.json ./
# Development dependencies are kept: the build needs them, and scripts/db.ts runs through tsx.
RUN npm ci
COPY . .
RUN npm run build && mkdir -p .data/uploads && chown -R node:node .data .next
ENV NODE_ENV=production
USER node
EXPOSE 3000
# Uploaded photos live in /app/.data/uploads: mount a persistent volume there.
CMD ["sh", "-c", "npm run db:migrate && npm start"]
