#!/bin/bash
# Quick setup commands for AWS RDS MySQL + Friendify

echo "=== Friendify AWS RDS Setup ==="

# 1. Install Python dependencies
echo "📦 Installing dependencies..."
pip install -r requirements.txt

# 2. Create .env file (you'll need to fill in values)
echo "📝 Create .env file with:"
cat > .env.template << 'EOF'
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
EOF
echo "✅ Created .env.template (copy to .env and fill in values)"

# 3. Test MySQL connection
echo "🔗 Testing MySQL connection..."
python << 'PYEOF'
import mysql.connector
from dotenv import load_dotenv
import os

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
PYEOF

# 4. Create tables
echo "📊 Creating database schema..."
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
for statement in schema.split(';'):
    if statement.strip():
        try:
            cursor.execute(statement)
        except Exception as e:
            print(f"Warning: {e}")

db.commit()
cursor.close()
db.close()
print("✅ Database schema created!")
PYEOF

# 5. Run backend
echo ""
echo "✅ Setup complete! Starting backend..."
echo "🚀 Backend running on http://localhost:5000"
python app.py
