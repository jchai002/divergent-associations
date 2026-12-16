# # backend_da/Dockerfile

# # Use Python 3.11
# FROM python:3.11

# # Set the working directory to match the local structure
# WORKDIR /backend_da

# # Install system dependencies for mysqlclient and certificates
# RUN apt-get update && apt-get install -y --no-install-recommends \
#     gcc \
#     pkg-config \
#     libmariadb-dev \
#     ca-certificates \
#     && apt-get clean && rm -rf /var/lib/apt/lists/*

# # Copy the wait-for-it script for database readiness
# COPY wait-for-it.sh /wait-for-it.sh
# RUN chmod +x /wait-for-it.sh

# # Copy the entrypoint script
# COPY entrypoint.sh /entrypoint.sh
# RUN chmod +x /entrypoint.sh

# # Copy dependency configuration and install dependencies
# COPY requirements.in requirements.txt requirements-mysql.txt ./
# RUN pip install --no-cache-dir -r requirements-mysql.txt

# # Copy the Django project
# COPY . .

# # Expose the Django dev server port
# EXPOSE 8000

# # Use the custom entrypoint script
# ENTRYPOINT ["/entrypoint.sh"]

# # Default command to run the server
# CMD ["python", "manage.py", "runserver", "0.0.0.0:8000"]


####################################################################################################

# Use Python 3.11 as the base image
# Use Python 3.11 as the base image
FROM python:3.11

# Set the working directory inside the container
WORKDIR /backend_da

# Install system dependencies required for Python and MySQL client
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    pkg-config \
    libmariadb-dev \
    ca-certificates \
    && apt-get clean && rm -rf /var/lib/apt/lists/*

# Copy the wait-for-it script for database readiness
COPY wait-for-it.sh /wait-for-it.sh
RUN chmod +x /wait-for-it.sh

# Copy the entrypoint script
COPY entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

# Copy dependency configuration and install Python dependencies
COPY requirements.in requirements.txt requirements-mysql.txt ./
RUN pip install --no-cache-dir -r requirements-mysql.txt

# Copy the Django project code
COPY . .

# Expose the port that gunicorn will run on
EXPOSE 8000

# Use the entrypoint script and set gunicorn as the default command
ENTRYPOINT ["/entrypoint.sh"]
CMD ["gunicorn", "backend_da.wsgi:application", "--bind", "0.0.0.0:8000", "--workers=3"]
