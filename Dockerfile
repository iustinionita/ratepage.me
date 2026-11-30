# Ratepage: landing page + waitlist API (SQLite) + welcome email (Resend)
# node:sqlite needs Node >= 22.13. The project has zero npm dependencies, so there is no install step.
FROM node:24-alpine

ENV NODE_ENV=production \
    PORT=3000 \
    HOST=0.0.0.0 \
    DB_PATH=/app/data/waitlist.sqlite

WORKDIR /app

# Only what the server needs. .env, data/ and the rest are excluded by .dockerignore.
COPY package.json ./
COPY server ./server
COPY public ./public

# The SQLite file lives in /app/data (mount a volume there so signups survive container updates).
RUN mkdir -p /app/data && chown -R node:node /app
USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server/server.js"]
