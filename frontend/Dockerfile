# --- build stage -------------------------------------------------------
FROM node:20-alpine AS build

WORKDIR /app

# Install dependencies first so the layer is cached.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# Build arguments are inlined at build time by Vite.
ARG VITE_API_BASE_URL=""
ARG VITE_DEMO_MODE="true"
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
ENV VITE_DEMO_MODE=$VITE_DEMO_MODE

RUN npm run build

# --- runtime stage -----------------------------------------------------
FROM nginx:1.27-alpine AS runtime

COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s \
  CMD wget --quiet --tries=1 --spider http://localhost/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
