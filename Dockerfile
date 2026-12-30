FROM node:22-alpine AS builder
WORKDIR /app
COPY frontend/package*.json ./frontend/
RUN cd frontend && npm ci
COPY frontend ./frontend
RUN cd frontend && npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3000 \
    DATA_DIR=/app/data \
    PRIVATE_MODE=true
COPY package.json ./
COPY server.mjs ./
COPY api ./api
COPY --from=builder /app/frontend/dist ./frontend/dist
RUN mkdir -p /app/data/uploads
VOLUME ["/app/data"]
EXPOSE 3000
CMD ["node", "server.mjs", "--lan"]
