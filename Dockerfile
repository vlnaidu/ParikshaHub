FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev
COPY . .
EXPOSE 3001 3002 3003
CMD ["node", "services/application-service/server.js"]
