FROM node:22-slim
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev
COPY protocol.mjs http.mjs server.mjs ./
USER node
CMD ["node","server.mjs"]
