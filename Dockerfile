FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --include=dev
COPY . .
EXPOSE 3000
CMD ["sh", "-c", "npm exec -- sequelize-cli db:migrate && npm exec -- sequelize-cli db:seed:all && npm start"]
