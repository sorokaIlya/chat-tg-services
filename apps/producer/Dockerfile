# ---------- builder ----------
FROM node:20-alpine AS builder
WORKDIR /workspace

COPY package.json package-lock.json* ./
RUN npm install --no-audit --no-fund

COPY tsconfig.json tsconfig.build.json nest-cli.json ./
COPY libs ./libs
COPY apps/producer ./apps/producer

RUN npx nest build producer

# ---------- runtime ----------
FROM node:20-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production

COPY package.json package-lock.json* ./
RUN npm install --omit=dev --no-audit --no-fund

COPY --from=builder /workspace/dist ./dist

EXPOSE 3000
CMD ["node", "dist/apps/producer/main.js"]
