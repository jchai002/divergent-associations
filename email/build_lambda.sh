#!/bin/bash

# Build script for AWS Lambda deployment package

# Create a temporary directory for building
BUILD_DIR="lambda_package"
rm -rf $BUILD_DIR
mkdir $BUILD_DIR

# Copy your Lambda function
cp lambda_function.py $BUILD_DIR/

# Install dependencies to the package directory
pip install -r requirements.txt -t $BUILD_DIR/

# Create the deployment package
cd $BUILD_DIR
zip -r ../lambda_deployment_package.zip .
cd ..

# Clean up
rm -rf $BUILD_DIR

echo "Deployment package created: lambda_deployment_package.zip"
echo "You can now upload this zip file to AWS Lambda"
