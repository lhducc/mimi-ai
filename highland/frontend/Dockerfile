FROM node:22-alpine AS build
WORKDIR /workspace

# Rỗng = cùng origin (nginx proxy /api). Chỉ đặt URL khi web và API khác origin.
ARG VITE_API_BASE_URL=""
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}
# Bản đồ (rỗng = TrackAsia, mặc định trong code). Ghi đè: xem .env.example ở thư mục gốc.
ARG VITE_MAP_STYLE_URL=""
ARG VITE_MAP_ATTRIBUTION=""
ENV VITE_MAP_STYLE_URL=${VITE_MAP_STYLE_URL} VITE_MAP_ATTRIBUTION=${VITE_MAP_ATTRIBUTION}

COPY package.json package-lock.json ./
RUN npm ci

COPY . ./
RUN npm run build

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /workspace/dist /usr/share/nginx/html

EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=3s --retries=5 CMD wget -qO- http://127.0.0.1:8080/ >/dev/null || exit 1