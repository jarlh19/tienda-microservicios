# syntax=docker/dockerfile:1

FROM node:24-alpine AS build
WORKDIR /src
# Primero solo las dependencias: si no cambian, Docker reutiliza esta capa y no las vuelve a bajar.
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund
COPY . .
RUN npm run build

# Esta variante de nginx corre sin usuario root, y por eso escucha en el 8080.
FROM nginxinc/nginx-unprivileged:1.31-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /src/dist/tienda-web/browser /usr/share/nginx/html
