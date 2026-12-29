FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev
COPY server ./server
COPY public ./public
COPY tools/compress.mjs ./tools/
RUN node tools/compress.mjs
ENV PORT=8080
EXPOSE 8080
USER node
CMD ["node", "server/server.js"]
