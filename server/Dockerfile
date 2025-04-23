# Use an official Python runtime as a parent image
FROM python:3.13-slim-bookworm

# Set environment variables for Flask and Gunicorn
ENV FLASK_APP=app.py
ENV FLASK_ENV=production

# Install system dependencies
RUN apt-get update && \
    apt-get install -y --no-install-recommends gcc libpq-dev && \
    rm -rf /var/lib/apt/lists/*

# Set the working directory in the container
WORKDIR /app

# Copy the current directory contents into the container at /app
COPY . /app/

# Install Python dependencies from requirements.txt
RUN pip install --no-cache-dir -r requirements.txt

# Expose the port that Gunicorn will run on
EXPOSE 8000

# Command to run the Flask app with Gunicorn

CMD ["gunicorn", "-b", "0.0.0.0:8000", "-w", "4", "--worker-class", "gevent", "core.server:app"]
