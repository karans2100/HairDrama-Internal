# Hair Drama Internal System

## Overview
This repository contains the Hair Drama management system for internal use. The application is built with Flask and supports both Microsoft SQL Server and PostgreSQL databases.

## Environment Variables
The application requires the following environment variables to be set in a `.env` file at the root of the project:

```
# Flask App Config
FLASK_SECRET_KEY=your_secret_key
UPLOAD_FOLDER=uploads/

# Database Variant: set to either 'mssql' or 'postgres'
DB_VARIANT=mssql

# MS SQL Server Credentials (used when DB_VARIANT=mssql)
DB_HOST=localhost
DB_DATABASE=HairDramaInternal
DB_USERNAME=SA
DB_PASSWORD=your_password
MSSQL_DRIVER=ODBC Driver 18 for SQL Server

# PostgreSQL Credentials (used when DB_VARIANT=postgres)
PG_HOST=localhost
PG_PORT=5432
PG_DATABASE=your_postgres_db
PG_USER=your_postgres_user
PG_PASSWORD=your_postgres_password
```

## Installation

### Prerequisites
- Python 3.8+
- SQL Server or PostgreSQL database
- ODBC Driver 18 for SQL Server (if using SQL Server)

### Setup Steps

1. Clone the repository:
   ```bash
   git clone https://github.com/yourusername/hairdrama-internal.git
   cd hairdrama-internal
   ```

2. Create a virtual environment:
   ```bash
   python -m venv venv
   ```

3. Activate the virtual environment:
   - Windows: `venv\Scripts\activate`
   - Mac/Linux: `source venv/bin/activate`

4. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

5. Create a `.env` file in the project root and add the environment variables as shown above.

6. Initialize the database:
   ```bash
   flask db upgrade
   ```

7. Start the application:
   ```bash
   flask run
   ```

## Database Configuration

### Microsoft SQL Server
If using SQL Server (DB_VARIANT=mssql), ensure you have the ODBC Driver 18 for SQL Server installed.

### PostgreSQL
If using PostgreSQL (DB_VARIANT=postgres), ensure you have PostgreSQL installed and running.

## Upload Directory
The system uses an upload directory for storing files. Make sure the directory specified in `UPLOAD_FOLDER` exists and has appropriate write permissions.

## Security Notes
- Never commit the `.env` file to version control
- Regularly rotate database credentials
- Set a strong `FLASK_SECRET_KEY` for production environments

## Troubleshooting

### SQL Server Connection Issues
- Verify the SQL Server instance is running
- Check firewall settings
- Ensure the correct ODBC driver is installed

### PostgreSQL Connection Issues
- Verify the PostgreSQL server is running
- Check the pg_hba.conf file for connection permissions

## License
All rights reserved. This code is proprietary to Hair Drama Company.
