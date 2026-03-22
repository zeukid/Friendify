# Friendify RDS MySQL - Copy-Paste SQL Commands

This file contains all SQL commands needed to set up your AWS RDS MySQL database.

---

## STEP 1: Create the Database

Run this in your RDS MySQL client (e.g., MySQL Workbench, mysql CLI):

```sql
CREATE DATABASE friendify CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE friendify;
```

---

## STEP 2: Create All Tables

Run all of these in your `friendify` database:

### Users Table
```sql
CREATE TABLE IF NOT EXISTS users (
    spotify_id          VARCHAR(255) PRIMARY KEY,
    display_name        VARCHAR(255) NOT NULL,
    avatar_url          TEXT DEFAULT '',
    email               VARCHAR(255) DEFAULT '',
    access_token        TEXT NOT NULL,
    refresh_token       TEXT DEFAULT '',
    selected_playlist_id VARCHAR(255) DEFAULT '',
    created_at          DATETIME NOT NULL,
    updated_at          DATETIME NOT NULL,
    INDEX idx_selected_playlist (selected_playlist_id)
);
```

### Jams Table (Chat Groups)
```sql
CREATE TABLE IF NOT EXISTS jams (
    id                  VARCHAR(255) PRIMARY KEY,
    playlist_id         VARCHAR(255) NOT NULL,
    playlist_name       VARCHAR(255) NOT NULL,
    playlist_image      TEXT DEFAULT '',
    creator_id          VARCHAR(255) NOT NULL,
    created_at          DATETIME NOT NULL,
    FOREIGN KEY(creator_id) REFERENCES users(spotify_id),
    INDEX idx_playlist_id (playlist_id),
    INDEX idx_creator_id (creator_id)
);
```

### Jam Participants Table
```sql
CREATE TABLE IF NOT EXISTS jam_participants (
    id                  VARCHAR(255) PRIMARY KEY,
    jam_id              VARCHAR(255) NOT NULL,
    user_id             VARCHAR(255) NOT NULL,
    joined_at           DATETIME NOT NULL,
    FOREIGN KEY(jam_id) REFERENCES jams(id),
    FOREIGN KEY(user_id) REFERENCES users(spotify_id),
    UNIQUE KEY unique_jam_user (jam_id, user_id),
    INDEX idx_jam_id (jam_id),
    INDEX idx_user_id (user_id)
);
```

### Messages Table (Chat History)
```sql
CREATE TABLE IF NOT EXISTS messages (
    id                  VARCHAR(255) PRIMARY KEY,
    jam_id              VARCHAR(255) NOT NULL,
    sender_id           VARCHAR(255) NOT NULL,
    content             TEXT NOT NULL,
    created_at          DATETIME NOT NULL,
    FOREIGN KEY(jam_id) REFERENCES jams(id),
    FOREIGN KEY(sender_id) REFERENCES users(spotify_id),
    INDEX idx_jam_id (jam_id),
    INDEX idx_sender_id (sender_id),
    INDEX idx_created_at (created_at)
);
```

### Swipes Table (Swipe History)
```sql
CREATE TABLE IF NOT EXISTS swipes (
    id                  VARCHAR(255) PRIMARY KEY,
    user_id             VARCHAR(255) NOT NULL,
    playlist_owner_id   VARCHAR(255) NOT NULL,
    playlist_id         VARCHAR(255) NOT NULL,
    playlist_name       VARCHAR(255) NOT NULL,
    swiped_at           DATETIME NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(spotify_id),
    FOREIGN KEY(playlist_owner_id) REFERENCES users(spotify_id),
    UNIQUE KEY unique_user_playlist (user_id, playlist_id),
    INDEX idx_user_id (user_id),
    INDEX idx_playlist_owner_id (playlist_owner_id),
    INDEX idx_playlist_id (playlist_id)
);
```

---

## STEP 3: Verify Tables Created

```sql
SHOW TABLES;
DESC users;
DESC jams;
DESC jam_participants;
DESC messages;
DESC swipes;
```

Expected output:
```
Tables_in_friendify
jam_participants
jams
messages
swipes
users
```

---

## STEP 4: Verify Indexes

```sql
SHOW INDEX FROM users;
SHOW INDEX FROM jams;
SHOW INDEX FROM jam_participants;
SHOW INDEX FROM messages;
SHOW INDEX FROM swipes;
```

---

## TESTING DATA (Optional)

### Insert Test User
```sql
INSERT INTO users (spotify_id, display_name, avatar_url, email, access_token, refresh_token, selected_playlist_id, created_at, updated_at)
VALUES ('test_user_1', 'Test User', 'https://example.com/avatar.jpg', 'test@example.com', 'token_123', 'refresh_123', '37i9dQZF1DXcBWIGoYsB', NOW(), NOW());
```

### Verify Insert
```sql
SELECT * FROM users WHERE spotify_id = 'test_user_1';
```

---

## USEFUL QUERIES

### View All Users
```sql
SELECT spotify_id, display_name, selected_playlist_id FROM users;
```

### View All Jams
```sql
SELECT id, playlist_name, creator_id, created_at FROM jams;
```

### View Jam Participants
```sql
SELECT jp.jam_id, u.display_name, jp.joined_at
FROM jam_participants jp
JOIN users u ON jp.user_id = u.spotify_id
ORDER BY jp.jam_id, jp.joined_at;
```

### View Messages in a Jam
```sql
-- Replace 'jam_123' with actual jam ID
SELECT m.created_at, u.display_name, m.content
FROM messages m
JOIN users u ON m.sender_id = u.spotify_id
WHERE m.jam_id = 'jam_123'
ORDER BY m.created_at ASC;
```

### View User's Jams
```sql
-- Replace 'spotify_user_id' with actual user ID
SELECT j.id, j.playlist_name, COUNT(jp.id) as participant_count
FROM jams j
JOIN jam_participants jp ON j.id = jp.jam_id
WHERE j.id IN (
    SELECT jam_id FROM jam_participants WHERE user_id = 'spotify_user_id'
)
GROUP BY j.id;
```

### View Swipe History
```sql
SELECT user_id, playlist_name, swiped_at
FROM swipes
ORDER BY swiped_at DESC;
```

---

## CLEAN UP (CAUTION!)

### Delete All Data (Keep Schema)
```sql
DELETE FROM messages;
DELETE FROM jam_participants;
DELETE FROM jams;
DELETE FROM swipes;
DELETE FROM users;
```

### Drop All Tables
```sql
DROP TABLE IF EXISTS messages;
DROP TABLE IF EXISTS jam_participants;
DROP TABLE IF EXISTS swipes;
DROP TABLE IF EXISTS jams;
DROP TABLE IF EXISTS users;
```

### Drop Database
```sql
DROP DATABASE IF EXISTS friendify;
```

---

## MySQL CLIENT COMMANDS

### Connect to RDS
```bash
mysql -h friendify-db.xxxxx.us-east-1.rds.amazonaws.com -u admin -p
```

### Execute SQL File
```bash
mysql -h friendify-db.xxxxx.us-east-1.rds.amazonaws.com -u admin -p friendify < rds_schema.sql
```

### Export Database
```bash
mysqldump -h friendify-db.xxxxx.us-east-1.rds.amazonaws.com -u admin -p friendify > friendify_backup.sql
```

### Import Database
```bash
mysql -h friendify-db.xxxxx.us-east-1.rds.amazonaws.com -u admin -p friendify < friendify_backup.sql
```

---

## Notes

- All table IDs use VARCHAR(255) for Spotify IDs and UUIDs
- All timestamps are DATETIME in UTC
- UNIQUE constraints prevent duplicate entries
- Foreign keys ensure referential integrity
- Indexes are placed on frequently queried columns for performance
- `utf8mb4` encoding supports emojis in messages
