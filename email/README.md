# AWS Lambda Email Processing Function

This directory contains the AWS Lambda function for processing emails and creating instructor accounts.

## Dependencies

The function requires these Python packages:
- `boto3` - AWS SDK
- `requests` - HTTP requests
- `beautifulsoup4` - HTML parsing

## Building the Deployment Package

### Method 1: Using the Shell Script (Recommended for simple cases)

```bash
# Make the script executable
chmod +x build_lambda.sh

# Run the build script
./build_lambda.sh
```

This will create `lambda_deployment_package.zip` which you can upload to AWS Lambda.

### Method 2: Using Python Script

```bash
# Run the Python build script
python build_lambda.py
```

### Method 3: Using Docker (Recommended for complex dependencies)

```bash
# Make the script executable
chmod +x build_with_docker.sh

# Run the Docker-based build
./build_with_docker.sh
```

This method is more reliable for packages with native dependencies.

## Manual Build Process

If you prefer to build manually:

1. Create a directory for the package:
   ```bash
   mkdir lambda_package
   ```

2. Copy your Lambda function:
   ```bash
   cp lambda_function.py lambda_package/
   ```

3. Install dependencies:
   ```bash
   pip install -r requirements.txt -t lambda_package/
   ```

4. Create the zip file:
   ```bash
   cd lambda_package
   zip -r ../lambda_deployment_package.zip .
   cd ..
   ```

## Deployment

1. Go to AWS Lambda Console
2. Create a new function or update existing function
3. Upload the zip file (`lambda_deployment_package.zip`)
4. Set the handler to `lambda_function.lambda_handler`
5. Configure the runtime (Python 3.9 recommended)
6. Set up the necessary IAM permissions for SES and S3

## Important Notes

- The total package size should be under 250MB for direct upload
- If larger, consider using Lambda Layers or container images
- Make sure your Lambda function has the necessary IAM permissions for:
  - SES (for sending emails)
  - S3 (for reading email content)
  - Any other AWS services you're using

## Troubleshooting

- If you get import errors, make sure all dependencies are included in the zip
- If the package is too large, consider using Lambda Layers for common dependencies like `boto3`
- For native dependencies, use the Docker method to ensure compatibility
## Configuration and privacy

Set `SITE_BASE_URL` to the backend origin (default `http://localhost:8000`), `DEFAULT_FROM_EMAIL` to an SES-verified sender, and `EMAIL_INBOX_BUCKET` to your own S3 bucket. Optional `EMAIL_EXCLUDED_RECIPIENTS` and `EMAIL_ATTACHMENTS` are comma-separated. AWS authentication uses the standard SDK credential chain; never embed keys in source. There are no default BCC recipients or bundled teaching PDFs. Account helpers do not make requests merely by being imported.
