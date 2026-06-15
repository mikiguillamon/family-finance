FROM node:20-alpine AS build

WORKDIR /app

COPY package.json package-lock.json tsconfig.base.json ./
COPY scripts/start-backend.mjs ./scripts/start-backend.mjs
COPY src/backend/package.json ./src/backend/package.json
COPY src/backend/tsconfig.json ./src/backend/tsconfig.json
COPY src/backend/data ./src/backend/data
COPY src/backend/src ./src/backend/src
COPY src/shared/domain/package.json ./src/shared/domain/package.json
COPY src/shared/domain/tsconfig.json ./src/shared/domain/tsconfig.json
COPY src/shared/domain/src ./src/shared/domain/src

RUN npm ci
RUN npm run build --workspace @family-finance/domain
RUN npm run build --workspace @family-finance/api

FROM node:20-alpine

WORKDIR /app
ENV NODE_ENV=production
ENV HOST=0.0.0.0

COPY package.json package-lock.json tsconfig.base.json ./
COPY scripts/start-backend.mjs ./scripts/start-backend.mjs
COPY src/backend/package.json ./src/backend/package.json
COPY src/shared/domain/package.json ./src/shared/domain/package.json

RUN npm ci --omit=dev

COPY --from=build /app/src/backend/dist ./src/backend/dist
COPY --from=build /app/src/backend/data ./src/backend/data
COPY --from=build /app/src/shared/domain/dist ./src/shared/domain/dist

EXPOSE 4000

CMD ["node", "scripts/start-backend.mjs"]
