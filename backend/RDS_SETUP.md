# AWS RDS MySQL Setup Guide for Friendify

## Overview
Your Friendify backend now connects to AWS RDS MySQL instead of SQLite. This document covers setup and deployment.

---

## Step 1: Create AWS RDS MySQL Instance

### Via AWS Console
1. Go to **RDS Dashboard** → **Create Database**
2. Select **MySQL** (version 8.0 or higher)
3. Configuration:
   - **Instance ID**: `friendify-db`
   - **Master username**: `admin` (or your choice)
   - **Master password**: [Generate strong password]
   - **Instance class**: `db.t3.micro` (free tier eligible)
   - **Storage**: `20 GB` (free tier eligible)
   - **VPC/Security**: Configure for EC2 access if using EC2
   - **Publicly accessible**: `Yes` (for development; restrict in production)

4. Create database
5. Wait 5-10 minutes for instance to be available

### Via AWS CLI
```bash
aws rds create-db-instance \
  --db-instance-identifier friendify-db \
  --db-instance-class db.t3.micro \
  --engine mysql \
  --master-username admin \
  --master-user-password "YourStrongPassword" \
  --allocated-storage 20 \
  --publicly-accessible \
  --region us-east-1
```

---

## Step 2: Create the Friendify Database

After RDS instance is available:

```bash
# From your local machine
mysql -h friendify-db.xxxxxxxxxxxx.us-east-1.rds.amazonaws.com \
  -u admin \
  -p

# In MySQL CLI:
CREATE DATABASE friendify CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
EXIT;
```

---

## Step 3: Create Tables

Run the schema file:

```bash
mysql -h friendify-db.xxxxxxxxxxxx.us-east-1.rds.amazonaws.com \
  -u admin \
  -p friendify < rds_schema.sql
```

Or manually execute the contents of `rds_schema.sql` in MySQL CLI.

---

## Step 4: Configure Environment Variables

Create/update `.env` file in your backend directory:

```env
# Spotify OAuth
SPOTIFY_CLIENT_ID=your_spotify_client_id
SPOTIFY_CLIENT_SECRET=your_spotify_client_secret
SPOTIFY_REDIRECT_URI=http://localhost:5000/auth/callback
FRONTEND_URL=http://localhost:5176

# AWS RDS MySQL
DB_HOST=friendify-db.xxxxxxxxxxxx.us-east-1.rds.amazonaws.com
DB_USER=admin
DB_PASSWORD=YourStrongPassword
DB_NAME=friendify
DB_PORT=3306
```

**Important**: Never commit `.env` to git. Add it to `.gitignore`.

---

## Step 5: Install Dependencies

```powershell
cd C:\Users\user\Downloads\Friendify\backend

# Activate virtual environment
& .\.venv\Scripts\Activate.ps1

# Install new MySQL connector
pip install -r requirements.txt
```

The `requirements.txt` now includes `mysql-connector-python==8.2.0`

---

## Step 6: Test Connection

```bash
python -c "
import mysql.connector
from dotenv import load_dotenv
import os

load_dotenv()
db = mysql.connector.connect(
    host=os.getenv('DB_HOST'),
    user=os.getenv('DB_USER'),
    password=os.getenv('DB_PASSWORD'),
    database=os.getenv('DB_NAME')
)
print('✅ Connection successful!')
db.close()
"
```

---

## Step 7: Run Backend

```bash
python app.py
```

The app will initialize the database on first run (via `init_db()`).

---

## Database Schema Overview

| Table | Purpose |
|-------|---------|
| `users` | Spotify auth tokens, profiles, selected playlists |
| `jams` | Chat group sessions created from swipes |
| `jam_participants` | User membership in jam sessions |
| `messages` | Chat messages within jams |
| `swipes` | User swipe history on playlist cards |

---

## Key Changes from SQLite → MySQL

### Connection
- **SQLite**: File-based (`friendify.db`)
- **MySQL**: Remote AWS RDS instance via TCP/IP

### Query Syntax
- **SQLite**: `?` placeholders → `cursor.execute("SELECT * FROM users WHERE id = ?", (id,))`
- **MySQL**: `%s` placeholders → `cursor.execute("SELECT * FROM users WHERE id = %s", (id,))`

### Cursor Usage
- **SQLite**: `db.execute()` returns results directly
- **MySQL**: Must use `cursor = db.cursor(dictionary=True)` to get dict-like rows

### Auto-Commit
- **SQLite**: Manual `db.commit()`
- **MySQL**: Still manual (using `mysql.connector` with `autocommit=False`)

---

## Security Best Practices

1. **RDS Security Group**:
   - Restrict inbound MySQL (3306) to your app's IP/VPC
   - Never expose to `0.0.0.0/0` in production

2. **Credentials**:
   - Use AWS Secrets Manager for production `.env` values
   - Never commit credentials to git

3. **Backups**:
   - Enable automated RDS backups (7-35 days retention)
   - Test restore procedures

4. **Encryption**:
   - Enable RDS encryption at rest (default for new instances)
   - Use SSL/TLS for connections in production

---

## Monitoring & Troubleshooting

### Check RDS Status
```bash
aws rds describe-db-instances --db-instance-identifier friendify-db
```

### View Logs
```bash
aws rds describe-db-log-files --db-instance-identifier friendify-db
```

### Connection Issues
```sql
-- Test connection limit
SHOW PROCESSLIST;

-- Check active connections
SHOW STATUS LIKE 'Threads_connected';
```

### Reset Database
```bash
mysql -h <RDS_HOST> -u admin -p friendify < rds_schema.sql
```

---

## Scaling Notes

For production:
- Upgrade from `db.t3.micro` to `db.t3.small` or larger
- Consider read replicas for high-traffic reads
- Set up CloudWatch alarms for CPU/memory/storage
- Use RDS Proxy for connection pooling (critical for serverless)

---

## Frontend Updates

No changes needed! Your frontend still calls the same endpoints (`/api/swipe`, `/api/jams/{jam_id}`, etc.)

The database switch is transparent to the frontend.
