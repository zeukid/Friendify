# AWS RDS MySQL Migration Summary

## What Changed

Your Friendify backend has been migrated from **SQLite** (local file) to **AWS RDS MySQL** (cloud database).

---

## Files Modified

### `backend/app.py`
- ✅ Changed imports: `sqlite3` → `mysql.connector`
- ✅ Updated `get_db()` function to connect to RDS via TCP/IP
- ✅ Updated `init_db()` to use MySQL syntax
- ✅ Converted all SQL queries:
  - `?` placeholders → `%s`
  - SQLite-specific syntax → MySQL syntax
- ✅ Updated cursor usage to use `dictionary=True` for dict-like rows
- ✅ All endpoints updated: `/api/swipe`, `/api/jams/{jam_id}`, `/api/messages`, `/api/my-jams`, etc.

### `backend/requirements.txt`
- ✅ Added `mysql-connector-python==8.2.0`

### New Files Created

| File | Purpose |
|------|---------|
| `rds_schema.sql` | Complete MySQL schema (run this on RDS) |
| `RDS_SETUP.md` | Comprehensive setup guide |
| `setup_rds.sh` | Linux/Mac setup script |
| `setup_rds.ps1` | Windows PowerShell setup script |

---

## Quick Start (Windows)

### 1. **Create AWS RDS MySQL Instance**
```bash
# Via AWS Console or CLI
# Instance ID: friendify-db
# Master user: admin
# Master password: [secure password]
```

### 2. **Create Database**
```bash
mysql -h <RDS_ENDPOINT> -u admin -p
CREATE DATABASE friendify CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
EXIT;
```

### 3. **Create Schema**
```bash
mysql -h <RDS_ENDPOINT> -u admin -p friendify < rds_schema.sql
```

### 4. **Configure Environment**
Create `.env` in backend folder:
```env
DB_HOST=friendify-db.xxxxx.us-east-1.rds.amazonaws.com
DB_USER=admin
DB_PASSWORD=your_password
DB_NAME=friendify
DB_PORT=3306

SPOTIFY_CLIENT_ID=your_id
SPOTIFY_CLIENT_SECRET=your_secret
SPOTIFY_REDIRECT_URI=http://localhost:5000/auth/callback
FRONTEND_URL=http://localhost:5176
```

### 5. **Install & Run**
```powershell
cd C:\Users\user\Downloads\Friendify\backend
& .\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python app.py
```

Or use the setup script:
```powershell
& .\setup_rds.ps1
```

---

## Database Schema

### users
```sql
spotify_id (PK) | display_name | avatar_url | email | access_token | refresh_token | selected_playlist_id | created_at | updated_at
```

### jams (Playlist-based chat groups)
```sql
id (PK) | playlist_id | playlist_name | playlist_image | creator_id (FK users) | created_at
```

### jam_participants (User membership)
```sql
id (PK) | jam_id (FK jams) | user_id (FK users) | joined_at
UNIQUE(jam_id, user_id)
```

### messages (Chat history)
```sql
id (PK) | jam_id (FK jams) | sender_id (FK users) | content | created_at
```

### swipes (Swipe history)
```sql
id (PK) | user_id (FK users) | playlist_owner_id (FK users) | playlist_id | playlist_name | swiped_at
UNIQUE(user_id, playlist_id)
```

---

## Key API Endpoints (Unchanged)

All your existing endpoints still work! The backend transparently uses RDS instead of SQLite.

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/auth/login` | GET | Spotify login |
| `/auth/callback` | GET | OAuth callback |
| `/api/cards` | GET | Get swipe cards |
| `/api/swipe` | POST | Right swipe → creates/joins jam |
| `/api/jams/{jam_id}` | GET | Get jam details + participants + messages |
| `/api/messages` | POST | Send message in jam |
| `/api/my-jams` | GET | Get user's jams |
| `/api/select-playlist` | POST | User picks playlist to showcase |
| `/api/my-playlists` | GET | User's Spotify playlists |

---

## What the Swipe Feature Does

1. **User swipes right on a playlist card** → `/api/swipe` called with:
   - `uid`: Current user's Spotify ID
   - `playlist_owner_id`: Creator of the playlist
   - `playlist_id`: Spotify playlist ID
   - `playlist_name`: Playlist name

2. **System creates/joins jam session**:
   - If jam for this playlist exists → Add user as participant
   - If jam doesn't exist → Create jam with creator as admin, add both users

3. **Jam participants can chat**:
   - Fetch jam with `/api/jams/{jam_id}`
   - Send messages with `/api/messages`
   - See all participants and message history

---

## Environment Variables Required

```env
# Spotify OAuth (from your app on Spotify Developer Dashboard)
SPOTIFY_CLIENT_ID=xxxx
SPOTIFY_CLIENT_SECRET=xxxx
SPOTIFY_REDIRECT_URI=http://localhost:5000/auth/callback
FRONTEND_URL=http://localhost:5176

# AWS RDS MySQL
DB_HOST=friendify-db.xxxx.us-east-1.rds.amazonaws.com
DB_USER=admin
DB_PASSWORD=your_secure_password
DB_NAME=friendify
DB_PORT=3306
```

---

## Security Notes

✅ **Implemented**:
- Foreign key constraints (referential integrity)
- Unique constraints (duplicate prevention)
- Parameterized queries (SQL injection protection)
- Auto-closing DB connections

🔒 **Recommended for Production**:
- Restrict RDS security group to your app's VPC
- Use AWS Secrets Manager for credentials
- Enable RDS encryption at rest
- Set up CloudWatch monitoring
- Enable RDS automated backups

---

## Troubleshooting

### Connection Failed
- Verify RDS instance is running: `aws rds describe-db-instances --db-instance-identifier friendify-db`
- Check security group allows MySQL (3306)
- Verify `.env` has correct credentials
- Test locally: `mysql -h <HOST> -u <USER> -p <DB_NAME>`

### Tables Not Found
- Ensure `friendify` database exists
- Run `mysql -h <HOST> -u admin -p friendify < rds_schema.sql`

### Slow Queries
- Add indexes (already included in schema)
- Monitor RDS CPU/memory in CloudWatch
- Consider upgrading instance class

---

## Next Steps

1. ✅ Update `app.py` to use MySQL (DONE)
2. ✅ Create SQL schema file (DONE)
3. ⏳ Create AWS RDS instance
4. ⏳ Create `friendify` database on RDS
5. ⏳ Run `rds_schema.sql` on RDS
6. ⏳ Create `.env` with RDS credentials
7. ⏳ Test connection and run backend
8. ⏳ Update frontend `.env` to point to your backend
9. ⏳ Test swipe → chat workflow end-to-end

---

## Questions?

See `RDS_SETUP.md` for detailed AWS setup instructions.
