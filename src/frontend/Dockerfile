FROM node:20-alpine AS build

WORKDIR /app

COPY package.json package-lock.json tsconfig.base.json ./
COPY src/frontend/package.json ./src/frontend/package.json
COPY src/frontend/tsconfig.json ./src/frontend/tsconfig.json
COPY src/frontend/vite.config.ts ./src/frontend/vite.config.ts
COPY src/frontend/index.html ./src/frontend/index.html
COPY src/frontend/nginx.conf ./src/frontend/nginx.conf
COPY src/frontend/src ./src/frontend/src
COPY src/shared/domain/package.json ./src/shared/domain/package.json
COPY src/shared/domain/tsconfig.json ./src/shared/domain/tsconfig.json
COPY src/shared/domain/src ./src/shared/domain/src

RUN npm ci

ARG VITE_API_BASE_URL=http://localhost:4000
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL

RUN npm run build --workspace @family-finance/web

FROM nginx:1.27-alpine

COPY src/frontend/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/src/frontend/dist /usr/share/nginx/html

EXPOSE 80
