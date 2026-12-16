#!/bin/bash

# Build Lambda package using Docker (more reliable for native dependencies)

# Build the Docker image
docker build -f Dockerfile.lambda -t lambda-builder .

# Create a temporary container and copy the files
CONTAINER_ID=$(docker create lambda-builder)

# Create build directory
BUILD_DIR="lambda_package_docker"
rm -rf $BUILD_DIR
mkdir $BUILD_DIR

# Copy files from container
docker cp $CONTAINER_ID:/var/task/. $BUILD_DIR/

# Remove the container
docker rm $CONTAINER_ID

# Create the deployment package
cd $BUILD_DIR
zip -r ../lambda_deployment_package_docker.zip .
cd ..

# Clean up
rm -rf $BUILD_DIR

echo "Docker-based deployment package created: lambda_deployment_package_docker.zip"
