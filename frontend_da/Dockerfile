# Use Node.js 18 as the base image
FROM node:22

# Set the working directory
WORKDIR /frontend_da

# Copy package.json and package-lock.json to the container
COPY package.json package-lock.json ./

# Install dependencies
RUN npm ci --legacy-peer-deps

# Copy the application code to the container
COPY . .

# Expose the appropriate port
EXPOSE 3001

# Default command for production
CMD ["npm", "run", "start"]
