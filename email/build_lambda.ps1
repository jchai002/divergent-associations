# PowerShell script to build AWS Lambda deployment package

# Create a temporary directory for building
$BUILD_DIR = "lambda_package"
if (Test-Path $BUILD_DIR) {
    Remove-Item -Recurse -Force $BUILD_DIR
}
New-Item -ItemType Directory -Path $BUILD_DIR

# Copy your Lambda function
Copy-Item "lambda_function.py" $BUILD_DIR


# Install dependencies to the package directory
Write-Host "Installing dependencies..."
pip install -r requirements.txt -t $BUILD_DIR

# Create the deployment package
Write-Host "Creating deployment package..."
Compress-Archive -Path "$BUILD_DIR\*" -DestinationPath "lambda_deployment_package.zip" -Force

# Clean up
Remove-Item -Recurse -Force $BUILD_DIR

Write-Host "Deployment package created: lambda_deployment_package.zip"
Write-Host "You can now upload this zip file to AWS Lambda"
