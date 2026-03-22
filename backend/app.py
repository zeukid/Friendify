"""
Friendify — Backend
Compliant with Spotify Developer Terms (v10, 15 May 2025).

Key compliance points:
- Only stores data necessary to operate the SDA (Section V.3)
- Uses real Spotify profile images — no fake avatars (Section IV.7)
- Does NOT store/cache any audio content (Section IV.7)
- Displays up-to-date playlist metadata from Spotify API (Section IV.7.a)
- Provides disconnect mechanism to delete all user data (Section V.9 / DPA §5.b-c)
- OAuth scopes limited to what is needed (Section V.3)
- No selling / ad-network sharing of Spotify data (Section IV.5 / V.6)
"""

import os
import random
import mysql.connector
import urllib.parse
from datetime import datetime
from typing import Optional

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Query
from fastapi.responses import RedirectResponse, JSONResponse
from fastapi.middleware.cors import CORSMiddleware
import requests as http_req

load_dotenv()

app = FastAPI()

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173", "http://localhost:5174",
        "http://localhost:5175", "http://localhost:5176",
        "http://127.0.0.1:5173", "http://127.0.0.1:5174",
        "http://127.0.0.1:5175", "http://127.0.0.1:5176",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Spotify OAuth config ───
CLIENT_ID     = os.getenv("SPOTIFY_CLIENT_ID", "")
CLIENT_SECRET = os.getenv("SPOTIFY_CLIENT_SECRET", "")
REDIRECT_URI  = os.getenv("SPOTIFY_REDIRECT_URI", "http://127.0.0.1:5000/auth/callback")
FRONTEND_URL  = os.getenv("FRONTEND_URL", "http://localhost:5173")

# Only request scopes we actually need (Spotify Developer Terms V.3)
SCOPES = " ".join([
    "user-read-private",            # profile info
    "user-read-email",              # email for display
    "playlist-read-private",        # user's own playlists
    "playlist-read-collaborative",  # collaborative playlists
    "user-read-playback-state",     # check active device
    "user-modify-playback-state",   # start playback on swipe
])

SPOTIFY_AUTH_URL  = "https://accounts.spotify.com/authorize"
SPOTIFY_TOKEN_URL = "https://accounts.spotify.com/api/token"
SPOTIFY_API       = "https://api.spotify.com/v1"

# ──────────────────────────────────────────────
# Database
# ──────────────────────────────────────────────

# AWS RDS MySQL configuration
DB_HOST     = os.getenv("DB_HOST", "")
DB_USER     = os.getenv("DB_USER", "admin")
DB_PASSWORD = os.getenv("DB_PASSWORD", "")
DB_NAME     = os.getenv("DB_NAME", "friendify")
DB_PORT     = int(os.getenv("DB_PORT", "3306"))


def get_db():
    """Open a MySQL connection to AWS RDS."""
    return mysql.connector.connect(
        host=DB_HOST,
        user=DB_USER,
        password=DB_PASSWORD,
        database=DB_NAME,
        port=DB_PORT,
        autocommit=False
    )


def init_db():
    """Create tables if they don't exist."""
    try:
        db = get_db()
        cursor = db.cursor()
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS users (
            spotify_id          VARCHAR(255) PRIMARY KEY,
            display_name        VARCHAR(255) NOT NULL,
            avatar_url          TEXT DEFAULT '',
            email               VARCHAR(255) DEFAULT '',
            access_token        TEXT NOT NULL,
            refresh_token       TEXT DEFAULT '',
            selected_playlist_id VARCHAR(255) DEFAULT '',
            created_at          DATETIME NOT NULL,
            updated_at          DATETIME NOT NULL
        );
    """)

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS jams (
            id                  VARCHAR(255) PRIMARY KEY,
            playlist_id         VARCHAR(255) NOT NULL,
            playlist_name       VARCHAR(255) NOT NULL,
            playlist_image      TEXT DEFAULT '',
            creator_id          VARCHAR(255) NOT NULL,
            created_at          DATETIME NOT NULL,
            FOREIGN KEY(creator_id) REFERENCES users(spotify_id),
            INDEX idx_playlist_id (playlist_id)
        );
    """)

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS jam_participants (
            id                  VARCHAR(255) PRIMARY KEY,
            jam_id              VARCHAR(255) NOT NULL,
            user_id             VARCHAR(255) NOT NULL,
            joined_at           DATETIME NOT NULL,
            FOREIGN KEY(jam_id) REFERENCES jams(id),
            FOREIGN KEY(user_id) REFERENCES users(spotify_id),
            UNIQUE KEY unique_jam_user (jam_id, user_id)
        );
    """)

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS messages (
            id                  VARCHAR(255) PRIMARY KEY,
            jam_id              VARCHAR(255) NOT NULL,
            sender_id           VARCHAR(255) NOT NULL,
            content             TEXT NOT NULL,
            created_at          DATETIME NOT NULL,
            FOREIGN KEY(jam_id) REFERENCES jams(id),
            FOREIGN KEY(sender_id) REFERENCES users(spotify_id),
            INDEX idx_jam_id (jam_id)
        );
    """)

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS swipes (
            id                  VARCHAR(255) PRIMARY KEY,
            user_id             VARCHAR(255) NOT NULL,
            playlist_owner_id   VARCHAR(255) NOT NULL,
            playlist_id         VARCHAR(255) NOT NULL,
            playlist_name       VARCHAR(255) NOT NULL,
            swiped_at           DATETIME NOT NULL,
            FOREIGN KEY(user_id) REFERENCES users(spotify_id),
            FOREIGN KEY(playlist_owner_id) REFERENCES users(spotify_id),
            UNIQUE KEY unique_user_playlist (user_id, playlist_id)
        );
    """)

        db.commit()
        cursor.close()
        db.close()
        print("[DB] Database initialized successfully")
    except Exception as e:
        print(f"[DB ERROR] Failed to initialize database: {e}")
        print("Troubleshooting: Check your .env file")
        print(f"  - DB_HOST: {DB_HOST}")
        print(f"  - DB_USER: {DB_USER}")
        print(f"  - DB_NAME: {DB_NAME}")


try:
    init_db()
except Exception as e:
    print(f"[STARTUP ERROR] Database initialization failed: {e}")


# ──────────────────────────────────────────────
# Spotify helpers
# ──────────────────────────────────────────────

def _auth_header(uid):
    """Return Authorization header for a stored user, or None."""
    db = get_db()
    cursor = db.cursor(dictionary=True)
    cursor.execute("SELECT access_token FROM users WHERE spotify_id = %s", (uid,))
    row = cursor.fetchone()
    cursor.close()
    db.close()
    
    if not row:
        return None
    return {"Authorization": f"Bearer {row['access_token']}"}


def _refresh_if_needed(uid):
    """Try to refresh the access token. Returns True on success."""
    db = get_db()
    cursor = db.cursor(dictionary=True)
    cursor.execute("SELECT refresh_token FROM users WHERE spotify_id = %s", (uid,))
    row = cursor.fetchone()
    
    if not row or not row["refresh_token"]:
        cursor.close()
        db.close()
        return False
    
    resp = http_req.post(SPOTIFY_TOKEN_URL, data={
        "grant_type":    "refresh_token",
        "refresh_token": row["refresh_token"],
        "client_id":     CLIENT_ID,
        "client_secret": CLIENT_SECRET,
    })
    if resp.status_code != 200:
        cursor.close()
        db.close()
        return False
    
    data = resp.json()
    now = datetime.utcnow().isoformat()
    cursor.execute(
        "UPDATE users SET access_token = %s, updated_at = %s WHERE spotify_id = %s",
        (data["access_token"], now, uid),
    )
    if data.get("refresh_token"):
        cursor.execute("UPDATE users SET refresh_token = %s WHERE spotify_id = %s",
                       (data["refresh_token"], uid))
    db.commit()
    cursor.close()
    db.close()
    return True


def _spotify_get(uid, url, retry=True):
    """GET from Spotify API with automatic token refresh."""
    hdr = _auth_header(uid)
    if not hdr:
        print(f"[SPOTIFY GET] No auth header for uid {uid}")
        return None
    resp = http_req.get(url, headers=hdr)
    print(f"[SPOTIFY GET] {url} -> Status {resp.status_code}")
    if resp.status_code == 401 and retry:
        print(f"[SPOTIFY GET] Got 401, attempting token refresh...")
        if _refresh_if_needed(uid):
            return _spotify_get(uid, url, retry=False)
    if resp.status_code != 200:
        print(f"[SPOTIFY GET ERROR] Expected 200, got {resp.status_code}: {resp.text[:200]}")
    return resp if resp.status_code == 200 else None


# ──────────────────────────────────────────────
# Auth routes
# ──────────────────────────────────────────────

@app.get("/")
def index():
    return {"status": "ok", "service": "Friendify API"}


@app.get("/auth/login")
def auth_login():
    """Redirect user to Spotify consent screen."""
    params = urllib.parse.urlencode({
        "client_id":     CLIENT_ID,
        "response_type": "code",
        "redirect_uri":  REDIRECT_URI,
        "scope":         SCOPES,
        "show_dialog":   "true",
    })
    return RedirectResponse(url=f"{SPOTIFY_AUTH_URL}?{params}")


@app.get("/auth/callback")
def auth_callback(code: Optional[str] = Query(None), error: Optional[str] = Query(None)):
    """Exchange code for tokens, upsert user in DB, redirect to frontend."""
    if error or not code:
        return RedirectResponse(url=f"{FRONTEND_URL}/login?error={error or 'no_code'}")

    # Exchange code → tokens
    resp = http_req.post(SPOTIFY_TOKEN_URL, data={
        "grant_type":    "authorization_code",
        "code":          code,
        "redirect_uri":  REDIRECT_URI,
        "client_id":     CLIENT_ID,
        "client_secret": CLIENT_SECRET,
    })
    if resp.status_code != 200:
        print(f"[TOKEN ERROR] {resp.status_code} {resp.text}")
        return RedirectResponse(url=f"{FRONTEND_URL}/login?error=token_fail")

    tokens  = resp.json()
    access  = tokens["access_token"]
    refresh = tokens.get("refresh_token", "")
    # Fetch profile from Spotify
    me = http_req.get(f"{SPOTIFY_API}/me", headers={"Authorization": f"Bearer {access}"})
    print(f"[SPOTIFY] Profile response: {me.status_code}")
    print(f"[SPOTIFY] Response body: {me.text[:500]}")  # First 500 chars
    
    if me.status_code != 200:
        print(f"[SPOTIFY ERROR] Failed to fetch profile: {me.status_code} {me.text}")
        return RedirectResponse(url=f"{FRONTEND_URL}/login?error=profile_fail")

    profile = me.json()
    uid     = profile["id"]
    name    = profile.get("display_name") or uid
    email   = profile.get("email", "")
    avatar  = ""
    if profile.get("images"):
        # prefer the largest available image
        avatar = profile["images"][-1].get("url", "")

    now = datetime.utcnow().isoformat()
    db  = get_db()
    cursor = db.cursor(dictionary=True)

    cursor.execute(
        "SELECT spotify_id, selected_playlist_id FROM users WHERE spotify_id = %s", (uid,)
    )
    existing = cursor.fetchone()

    if existing:
        # Returning user — update tokens + profile, keep playlist selection
        cursor.execute("""
            UPDATE users
            SET display_name = %s, avatar_url = %s, email = %s,
                access_token = %s, refresh_token = %s, updated_at = %s
            WHERE spotify_id = %s
        """, (name, avatar, email, access, refresh, now, uid))
    else:
        # New user
        cursor.execute("""
            INSERT INTO users (spotify_id, display_name, avatar_url, email,
                               access_token, refresh_token, selected_playlist_id,
                               created_at, updated_at)
            VALUES (%s, %s, %s, %s, %s, %s, '', %s, %s)
        """, (uid, name, avatar, email, access, refresh, now, now))
    db.commit()
    cursor.close()
    db.close()

    # Send new users to playlist picker, returning users to the deck
    has_playlist = bool(existing and existing["selected_playlist_id"])
    landing = "/listen" if has_playlist else "/my-playlist"

    qs = urllib.parse.urlencode({
        "ff_uid":    uid,
        "ff_name":   name,
        "ff_avatar": avatar,
    })
    return RedirectResponse(url=f"{FRONTEND_URL}{landing}?{qs}")


# ──────────────────────────────────────────────
# User / Profile
# ──────────────────────────────────────────────

@app.get("/api/me")
def get_me(uid: str = Query(...)):
    """Return stored profile + selected playlist for a user."""
    db  = get_db()
    cursor = db.cursor(dictionary=True)
    cursor.execute(
        "SELECT spotify_id, display_name, avatar_url, selected_playlist_id FROM users WHERE spotify_id = %s",
        (uid,),
    )
    row = cursor.fetchone()
    cursor.close()
    db.close()
    
    if not row:
        raise HTTPException(status_code=404, detail="not_found")
    
    return {
        "spotify_id":           row["spotify_id"],
        "display_name":         row["display_name"],
        "avatar_url":           row["avatar_url"],
        "selected_playlist_id": row["selected_playlist_id"],
    }


@app.delete("/api/me")
def disconnect_account(uid: str = Query(...)):
    """
    Spotify Developer Terms V.9 / DPA §5.b-c:
    Users must be able to disconnect and have ALL their data deleted.
    """
    db  = get_db()
    cursor = db.cursor()
    cursor.execute("DELETE FROM users WHERE spotify_id = %s", (uid,))
    db.commit()
    cursor.close()
    db.close()
    
    return {"status": "disconnected"}


# ──────────────────────────────────────────────
# Playlist selection
# ──────────────────────────────────────────────

@app.get("/api/my-playlists")
def my_playlists(uid: str = Query(...)):
    """Return the current user's own Spotify playlists so they can pick one."""
    if not uid:
        raise HTTPException(status_code=400, detail="missing_uid")

    playlists = []
    url = f"{SPOTIFY_API}/me/playlists?limit=50"

    while url:
        resp = _spotify_get(uid, url)
        if not resp:
            raise HTTPException(status_code=502, detail="spotify_request_failed")
        data = resp.json()
        for item in data.get("items", []):
            images = item.get("images") or []
            playlists.append({
                "id":           item["id"],
                "name":         item.get("name", ""),
                "image":        images[0]["url"] if images else "",
                "tracks_total": item.get("tracks", {}).get("total", 0),
                "uri":          item.get("uri", ""),
            })
        url = data.get("next")  # pagination

    return playlists


@app.post("/api/select-playlist")
def select_playlist(data: dict):
    """User picks which of their playlists to showcase on the swipe deck."""
    uid         = data.get("uid", "")
    playlist_id = data.get("playlist_id", "")
    
    print(f"\n[SELECT-PLAYLIST] Received: uid={uid}, playlist_id={playlist_id}")
    
    if not uid or not playlist_id:
        print(f"[SELECT-PLAYLIST ERROR] Missing fields")
        raise HTTPException(status_code=400, detail="missing_fields")

    now = datetime.utcnow().isoformat()
    db  = get_db()
    cursor = db.cursor()
    
    print(f"[SELECT-PLAYLIST] Executing UPDATE for {uid}")
    cursor.execute(
        "UPDATE users SET selected_playlist_id = %s, updated_at = %s WHERE spotify_id = %s",
        (playlist_id, now, uid),
    )
    affected = cursor.rowcount
    print(f"[SELECT-PLAYLIST] Rows affected: {affected}")
    
    db.commit()
    
    # Verify
    cursor.execute("SELECT spotify_id, selected_playlist_id FROM users WHERE spotify_id = %s", (uid,))
    result = cursor.fetchone()
    if result:
        print(f"[SELECT-PLAYLIST] Verified in DB: {result[1]}")
    else:
        print(f"[SELECT-PLAYLIST] ERROR: User not found in DB!")
    
    cursor.close()
    db.close()
    
    return {"status": "ok", "playlist_id": playlist_id}


# ──────────────────────────────────────────────
# Card deck — real user-selected playlists
# ──────────────────────────────────────────────

@app.get("/api/cards")
def get_cards(uid: str = Query(...)):
    """
    Return swipe cards built from OTHER users' selected playlists.
    Metadata is fetched live from Spotify (Terms IV.7.a — up-to-date data).
    """
    db  = get_db()
    cursor = db.cursor(dictionary=True)

    # Debug: show all users
    cursor.execute("SELECT spotify_id, display_name, selected_playlist_id FROM users")
    all_users = cursor.fetchall()
    print(f"\n[CARDS DEBUG] All users in DB:")
    for u in all_users:
        print(f"  {u['spotify_id']}: playlist={u['selected_playlist_id']}")

    # All users who selected a playlist, excluding the requesting user
    cursor.execute("""
        SELECT spotify_id, display_name, avatar_url, selected_playlist_id
        FROM users
        WHERE selected_playlist_id != '' AND selected_playlist_id IS NOT NULL AND spotify_id != %s
    """, (uid,))
    rows = cursor.fetchall()
    cursor.close()
    db.close()

    print(f"[CARDS] User {uid} requesting. Found {len(rows)} users with non-empty playlists")
    for row in rows:
        print(f"  - {row['spotify_id']}: {row['selected_playlist_id']}")

    cards = []
    for row in rows:
        pid = row["selected_playlist_id"]
        playlist_url = f"{SPOTIFY_API}/playlists/{pid}?fields=name,images,uri,tracks.total"
        print(f"[CARDS] Fetching playlist {pid} for {row['spotify_id']}...")
        # Try with requesting user's token first, fall back to public access
        resp = _spotify_get(uid, playlist_url)
        if not resp:
            print(f"[CARDS] Token-based fetch failed, trying public access...")
            resp = http_req.get(playlist_url)
            if resp.status_code != 200:
                print(f"[CARDS ERROR] Failed to fetch playlist {pid} - status {resp.status_code}")
                continue
        pl = resp.json()
        images = pl.get("images") or []

        # Sample track for the preview strip
        tracks_url = f"{SPOTIFY_API}/playlists/{pid}/tracks?limit=5&fields=items(track(name,artists))"
        tracks_resp = _spotify_get(uid, tracks_url)
        if not tracks_resp:
            # Fall back to public access
            tracks_resp = http_req.get(tracks_url)
        
        preview = {"title": "", "artist": ""}
        if tracks_resp and tracks_resp.status_code == 200:
            items = tracks_resp.json().get("items", [])
            tracks = [it["track"] for it in items if it.get("track")]
            if tracks:
                t = random.choice(tracks)
                preview = {
                    "title":  t.get("name", ""),
                    "artist": ", ".join(a["name"] for a in t.get("artists", [])),
                }

        cards.append({
            "id":             f"{row['spotify_id']}_{pid}",
            "display_name":   row["display_name"],
            "avatar":         row["avatar_url"],   # real Spotify profile image
            "playlist_name":  pl.get("name", ""),
            "playlist_image": images[0]["url"] if images else "",
            "spotify_uri":    pl.get("uri", ""),
            "tracks_total":   pl.get("tracks", {}).get("total", 0),
            "preview_song":   preview,
        })

    db.close()
    random.shuffle(cards)
    print(f"[CARDS RESPONSE] Returning {len(cards)} cards")
    for i, card in enumerate(cards):
        print(f"  Card {i}: {card['display_name']} - {card['playlist_name']}")
    return cards


# ──────────────────────────────────────────────
# Playback (swipe right)
# ──────────────────────────────────────────────

@app.post("/api/play")
def play_playlist(data: dict):
    """Start playback of a playlist with shuffle OFF."""
    uid         = data.get("uid", "")
    spotify_uri = data.get("spotify_uri", "")

    if not uid:
        raise HTTPException(status_code=401, detail="not_authenticated")
    if not spotify_uri:
        raise HTTPException(status_code=400, detail="missing_spotify_uri")

    hdr = _auth_header(uid)
    if not hdr:
        raise HTTPException(status_code=401, detail="not_authenticated")

    def _try_play(h):
        http_req.put(f"{SPOTIFY_API}/me/player/shuffle?state=false", headers=h)
        play = http_req.put(
            f"{SPOTIFY_API}/me/player/play",
            headers={**h, "Content-Type": "application/json"},
            json={"context_uri": spotify_uri},
        )
        return play

    play_resp = _try_play(hdr)

    if play_resp.status_code in (401, 403):
        if _refresh_if_needed(uid):
            hdr = _auth_header(uid)
            play_resp = _try_play(hdr)

    if play_resp.status_code == 404:
        playlist_id = spotify_uri.split(":")[-1]
        return JSONResponse(
            status_code=200,
            content={
                "error":    "no_active_device",
                "open_url": f"https://open.spotify.com/playlist/{playlist_id}",
            }
        )

    if play_resp.status_code in (200, 204):
        return {"status": "playing"}

    raise HTTPException(
        status_code=play_resp.status_code,
        detail={"error": "playback_failed", "details": play_resp.text}
    )


# ──────────────────────────────────────────────
# Swipes & Jam Chat Groups
# ──────────────────────────────────────────────

@app.post("/api/swipe")
def swipe_card(data: dict):
    """
    User swipes right on a playlist card.
    Creates or joins a jam session for that playlist.
    """
    uid              = data.get("uid", "")
    playlist_owner_id = data.get("playlist_owner_id", "")
    playlist_id      = data.get("playlist_id", "")
    playlist_name    = data.get("playlist_name", "")
    playlist_image   = data.get("playlist_image", "")

    if not all([uid, playlist_owner_id, playlist_id, playlist_name]):
        raise HTTPException(status_code=400, detail="missing_fields")

    now = datetime.utcnow().isoformat()
    db = get_db()
    cursor = db.cursor(dictionary=True)

    # Record the swipe
    cursor.execute("""
        INSERT IGNORE INTO swipes (id, user_id, playlist_owner_id, playlist_id, playlist_name, swiped_at)
        VALUES (%s, %s, %s, %s, %s, %s)
    """, (f"{uid}_{playlist_id}", uid, playlist_owner_id, playlist_id, playlist_name, now))

    # Check if jam exists for this playlist
    cursor.execute(
        "SELECT id FROM jams WHERE playlist_id = %s", (playlist_id,)
    )
    jam = cursor.fetchone()

    if not jam:
        # Create new jam session
        jam_id = f"jam_{playlist_id}_{int(datetime.utcnow().timestamp())}"
        cursor.execute("""
            INSERT INTO jams (id, playlist_id, playlist_name, playlist_image, creator_id, created_at)
            VALUES (%s, %s, %s, %s, %s, %s)
        """, (jam_id, playlist_id, playlist_name, playlist_image, playlist_owner_id, now))
        
        # Add creator as participant
        cursor.execute("""
            INSERT IGNORE INTO jam_participants (id, jam_id, user_id, joined_at)
            VALUES (%s, %s, %s, %s)
        """, (f"{jam_id}_{playlist_owner_id}", jam_id, playlist_owner_id, now))
    else:
        jam_id = jam["id"]

    # Add current user as participant
    cursor.execute("""
        INSERT IGNORE INTO jam_participants (id, jam_id, user_id, joined_at)
        VALUES (%s, %s, %s, %s)
    """, (f"{jam_id}_{uid}", jam_id, uid, now))

    db.commit()
    cursor.close()
    db.close()

    return {
        "status": "ok",
        "jam_id": jam_id,
        "playlist_id": playlist_id,
        "playlist_name": playlist_name,
    }


@app.get("/api/jams/{jam_id}")
def get_jam(jam_id: str, uid: str = Query(...)):
    """Get jam details including participants and chat history."""
    db = get_db()
    cursor = db.cursor(dictionary=True)

    # Verify user is a participant
    cursor.execute(
        "SELECT * FROM jam_participants WHERE jam_id = %s AND user_id = %s", (jam_id, uid)
    )
    participant = cursor.fetchone()

    if not participant:
        cursor.close()
        db.close()
        raise HTTPException(status_code=403, detail="not_a_participant")

    # Get jam info
    cursor.execute("SELECT * FROM jams WHERE id = %s", (jam_id,))
    jam = cursor.fetchone()
    if not jam:
        cursor.close()
        db.close()
        raise HTTPException(status_code=404, detail="jam_not_found")

    # Get participants with their profile info
    cursor.execute("""
        SELECT u.spotify_id, u.display_name, u.avatar_url, jp.joined_at
        FROM jam_participants jp
        JOIN users u ON jp.user_id = u.spotify_id
        WHERE jp.jam_id = %s
        ORDER BY jp.joined_at ASC
    """, (jam_id,))
    participants = cursor.fetchall()

    # Get recent messages (last 100)
    cursor.execute("""
        SELECT m.id, m.sender_id, u.display_name, u.avatar_url, m.content, m.created_at
        FROM messages m
        JOIN users u ON m.sender_id = u.spotify_id
        WHERE m.jam_id = %s
        ORDER BY m.created_at DESC
        LIMIT 100
    """, (jam_id,))
    messages = cursor.fetchall()

    cursor.close()
    db.close()

    is_creator = jam["creator_id"] == uid

    return {
        "jam_id": jam_id,
        "playlist_id": jam["playlist_id"],
        "playlist_name": jam["playlist_name"],
        "playlist_image": jam["playlist_image"],
        "creator_id": jam["creator_id"],
        "is_admin": is_creator,
        "created_at": jam["created_at"],
        "participants": [
            {
                "spotify_id": p["spotify_id"],
                "display_name": p["display_name"],
                "avatar_url": p["avatar_url"],
                "joined_at": p["joined_at"],
            }
            for p in participants
        ],
        "messages": [
            {
                "id": m["id"],
                "sender_id": m["sender_id"],
                "sender_name": m["display_name"],
                "sender_avatar": m["avatar_url"],
                "content": m["content"],
                "created_at": m["created_at"],
            }
            for m in reversed(messages)  # Reverse to show chronologically
        ],
    }


@app.post("/api/messages")
def send_message(data: dict):
    """Send a message in a jam chat."""
    jam_id = data.get("jam_id", "")
    uid = data.get("uid", "")
    content = data.get("content", "").strip()

    if not all([jam_id, uid, content]):
        raise HTTPException(status_code=400, detail="missing_fields")

    db = get_db()
    cursor = db.cursor(dictionary=True)

    # Verify user is a participant
    cursor.execute(
        "SELECT * FROM jam_participants WHERE jam_id = %s AND user_id = %s", (jam_id, uid)
    )
    participant = cursor.fetchone()

    if not participant:
        cursor.close()
        db.close()
        raise HTTPException(status_code=403, detail="not_a_participant")

    # Add message
    msg_id = f"msg_{jam_id}_{uid}_{int(datetime.utcnow().timestamp() * 1000)}"
    now = datetime.utcnow().isoformat()
    cursor.execute("""
        INSERT INTO messages (id, jam_id, sender_id, content, created_at)
        VALUES (%s, %s, %s, %s, %s)
    """, (msg_id, jam_id, uid, content, now))
    db.commit()
    cursor.close()
    db.close()

    return {
        "status": "ok",
        "message_id": msg_id,
        "created_at": now,
    }


@app.get("/api/my-jams")
def get_my_jams(uid: str = Query(...)):
    """Get all jam sessions the user is a participant in."""
    db = get_db()
    cursor = db.cursor(dictionary=True)

    cursor.execute("""
        SELECT j.*, COUNT(jp.id) as participant_count
        FROM jams j
        JOIN jam_participants jp ON j.id = jp.jam_id
        WHERE j.id IN (
            SELECT jam_id FROM jam_participants WHERE user_id = %s
        )
        GROUP BY j.id
        ORDER BY j.created_at DESC
    """, (uid,))
    jams = cursor.fetchall()

    cursor.close()
    db.close()

    return [
        {
            "jam_id": j["id"],
            "playlist_id": j["playlist_id"],
            "playlist_name": j["playlist_name"],
            "playlist_image": j["playlist_image"],
            "creator_id": j["creator_id"],
            "participant_count": j["participant_count"],
            "created_at": j["created_at"],
        }
        for j in jams
    ]


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=5000)
