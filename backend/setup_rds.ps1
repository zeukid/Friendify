# AWS RDS MySQL Setup for Friendify (Windows PowerShell)
# Run this script to quickly set up RDS connection

Write-Host "=== Friendify AWS RDS Setup (Windows) ===" -ForegroundColor Green

# 1. Install Python dependencies
Write-Host "`n📦 Installing dependencies..." -ForegroundColor Cyan
pip install -r requirements.txt

# 2. Create .env.template if it doesn't exist
Write-Host "`n📝 Creating .env.template..." -ForegroundColor Cyan
$envTemplate = @"
# Spotify OAuth
SPOTIFY_CLIENT_ID=your_id_here
SPOTIFY_CLIENT_SECRET=your_secret_here
SPOTIFY_REDIRECT_URI=http://localhost:5000/auth/callback
FRONTEND_URL=http://localhost:5176

# AWS RDS MySQL
DB_HOST=friendify-db.xxxxx.us-east-1.rds.amazonaws.com
DB_USER=admin
DB_PASSWORD=your_password_here
DB_NAME=friendify
DB_PORT=3306
"@

Set-Content -Path ".env.template" -Value $envTemplate
Write-Host "✅ Created .env.template" -ForegroundColor Green
Write-Host "⚠️  Copy to .env and fill in your values!" -ForegroundColor Yellow

# 3. Test MySQL connection
Write-Host "`n🔗 Testing MySQL connection..." -ForegroundColor Cyan
python << 'PYEOF'
import mysql.connector
from dotenv import load_dotenv
import os
import sys

load_dotenv()
try:
    db = mysql.connector.connect(
        host=os.getenv('DB_HOST'),
        user=os.getenv('DB_USER'),
        password=os.getenv('DB_PASSWORD'),
        database=os.getenv('DB_NAME')
    )
    print("✅ MySQL connection successful!")
    db.close()
except Exception as e:
    print(f"❌ Connection failed: {e}")
    print("Make sure:")
    print("  1. .env file exists with DB credentials")
    print("  2. RDS instance is available")
    print("  3. Database 'friendify' exists")
    sys.exit(1)
PYEOF

# 4. Create tables
Write-Host "`n📊 Creating database schema..." -ForegroundColor Cyan
python << 'PYEOF'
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
cursor = db.cursor()

# Read schema from rds_schema.sql
with open('rds_schema.sql', 'r') as f:
    schema = f.read()
    
# Execute each statement
statements = schema.split(';')
for statement in statements:
    if statement.strip():
        try:
            cursor.execute(statement)
            db.commit()
        except Exception as e:
            if "already exists" not in str(e):
                print(f"⚠️  {e}")

cursor.close()
db.close()
print("✅ Database schema created/verified!")
PYEOF

# 5. Offer to start backend
Write-Host "`n✅ Setup complete!" -ForegroundColor Green
Write-Host "`n🚀 Starting backend server..." -ForegroundColor Cyan
Write-Host "   Backend will run on http://127.0.0.1:5000" -ForegroundColor Gray

# Optional: Start in new window or current
python app.py
