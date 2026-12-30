FROM node:22-bookworm-slim

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build \
    && mkdir -p uploads/resumes uploads/leaves \
    && chown -R node:node /app

ENV NODE_ENV=production

USER node

EXPOSE 5000

CMD ["sh", "-c", "npx prisma db push && node dist/prisma/seed.js && exec node dist/src/server.js"]
