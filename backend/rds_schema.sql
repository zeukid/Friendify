-- Friendify AWS RDS MySQL Schema
-- Run this script on your AWS RDS MySQL instance to create all required tables
-- Database should already be created before running this

-- Create users table (stores Spotify authentication & profile data)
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

-- Create jams table (chat groups created from playlist swipes)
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

-- Create jam_participants table (users in each jam session)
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

-- Create messages table (chat messages in jam sessions)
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

-- Create swipes table (tracks right swipes on playlist cards)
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
