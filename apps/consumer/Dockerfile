FROM node:20-alpine AS builder
WORKDIR /workspace

COPY package.json package-lock.json* ./
RUN npm install --no-audit --no-fund

COPY tsconfig.json tsconfig.build.json nest-cli.json ./
COPY libs ./libs
COPY apps/consumer ./apps/consumer

RUN npx nest build consumer

FROM node:20-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production

COPY package.json package-lock.json* ./
RUN npm install --omit=dev --no-audit --no-fund

COPY --from=builder /workspace/dist ./dist

EXPOSE 3001
CMD ["node", "dist/apps/consumer/main.js"]
