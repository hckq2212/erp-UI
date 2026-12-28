# ==============================================================================
# Stage 1: Build Vite React SPA
# ==============================================================================
FROM node:22-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# Empty VITE_API_URL makes the frontend use relative /api requests proxied by nginx
ARG VITE_API_URL=""
ENV VITE_API_URL=${VITE_API_URL}

RUN npm run build

# ==============================================================================
# Stage 2: Serve with Nginx (SPA + Reverse Proxy to erp-backend)
# ==============================================================================
FROM nginx:1.27-alpine AS runner

# Remove default nginx config and apply project nginx.conf
RUN rm -f /etc/nginx/conf.d/default.conf
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy built static assets
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://localhost:80/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
