# Use official Node.js image
FROM node:20-alpine

# Set working directory
WORKDIR /app

# Copy package.json and package-lock.json
COPY package*.json ./

# Install dependencies
RUN npm install --production

# Copy backend source code
COPY . .

# Expose backend port
EXPOSE 3001

# Set environment variables (can be overridden in docker-compose)
ENV NODE_ENV=production

# Persistent volume for SQLite database
VOLUME ["/app/data"]

# Start backend server
CMD ["npm", "start"]
