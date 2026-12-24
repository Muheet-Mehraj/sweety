FROM node:24-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY client client
COPY shared shared
COPY server server
RUN npm run build && npm prune --omit=dev && \
    mkdir -p /release/client && mv client/dist /release/client/ && \
    mv package.json node_modules server shared /release/

FROM node:24-slim
WORKDIR /app
COPY --chown=node:node --from=build /release/ ./
USER node
CMD ["npm","start"]
