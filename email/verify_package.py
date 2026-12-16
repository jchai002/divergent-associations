#!/usr/bin/env python3
"""
Verify Lambda package structure
"""

import zipfile
import os

def verify_lambda_package(zip_file="lambda_deployment_package.zip"):
    """Verify the Lambda package structure"""

    if not os.path.exists(zip_file):
        print(f"❌ Package file {zip_file} not found!")
        return False

    print(f"📦 Verifying package: {zip_file}")

    with zipfile.ZipFile(zip_file, 'r') as zipf:
        # List all files
        files = zipf.namelist()

        print(f"\n📁 Files in package ({len(files)} total):")
        for file in sorted(files):
            print(f"  - {file}")

        # Check for lambda_function.py
        if 'lambda_function.py' in files:
            print(f"\n✅ Found lambda_function.py")
        else:
            print(f"\n❌ lambda_function.py not found in package!")
            return False

        # Check for key dependencies
        key_deps = ['boto3', 'requests', 'bs4']
        found_deps = []

        for dep in key_deps:
            for file in files:
                if dep in file:
                    found_deps.append(dep)
                    break

        print(f"\n📦 Dependencies found: {found_deps}")

        if len(found_deps) == len(key_deps):
            print("✅ All required dependencies found")
        else:
            missing = set(key_deps) - set(found_deps)
            print(f"❌ Missing dependencies: {missing}")
            return False

    print(f"\n✅ Package verification complete!")
    print(f"📝 Handler should be set to: lambda_function.lambda_handler")
    return True

if __name__ == "__main__":
    verify_lambda_package()
