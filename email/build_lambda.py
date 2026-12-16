#!/usr/bin/env python3
"""
Build script for AWS Lambda deployment package
"""

import os
import shutil
import subprocess
import zipfile
from pathlib import Path

def build_lambda_package():
    """Build the Lambda deployment package"""

    # Configuration
    build_dir = "lambda_package"
    zip_file = "lambda_deployment_package.zip"

    # Clean up previous builds
    if os.path.exists(build_dir):
        shutil.rmtree(build_dir)
    if os.path.exists(zip_file):
        os.remove(zip_file)

    # Create build directory
    os.makedirs(build_dir)

    # Copy Lambda function
    shutil.copy("lambda_function.py", build_dir)

    # Install dependencies
    print("Installing dependencies...")
    subprocess.run([
        "pip", "install",
        "-r", "requirements.txt",
        "-t", build_dir
    ], check=True)

    # Create zip file
    print("Creating deployment package...")
    with zipfile.ZipFile(zip_file, 'w', zipfile.ZIP_DEFLATED) as zipf:
        for root, dirs, files in os.walk(build_dir):
            for file in files:
                file_path = os.path.join(root, file)
                arcname = os.path.relpath(file_path, build_dir)
                zipf.write(file_path, arcname)

    # Clean up
    shutil.rmtree(build_dir)

    print(f"Deployment package created: {zip_file}")
    print("You can now upload this zip file to AWS Lambda")

if __name__ == "__main__":
    build_lambda_package()
