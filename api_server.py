#!/usr/bin/env python3
"""RSVP API server for Gursanjh's 1st Birthday."""
import sqlite3
from contextlib import asynccontextmanager
from fastapi import FastAPI, Header, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional

DB_PATH = "/home/user/workspace/gursanjh-birthday/rsvp.db"

def get_db():
    db = sqlite3.connect(DB_PATH, check_same_thread=False)
    db.row_factory = sqlite3.Row
    return db

def init_db():
    db = get_db()
    db.execute("""
        CREATE TABLE IF NOT EXISTS rsvps (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            guest_name TEXT NOT NULL,
            num_adults INTEGER DEFAULT 1,
            num_kids INTEGER DEFAULT 0,
            message TEXT DEFAULT '',
            attending TEXT DEFAULT 'yes',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    db.commit()
    db.close()

@asynccontextmanager
async def lifespan(app):
    init_db()
    yield

app = FastAPI(lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

# Admin password for viewing guest list
ADMIN_PASSWORD = "gursanjh2026"

class RSVPCreate(BaseModel):
    guest_name: str
    num_adults: int = 1
    num_kids: int = 0
    message: str = ""
    attending: str = "yes"

@app.post("/api/rsvp", status_code=201)
def create_rsvp(rsvp: RSVPCreate):
    db = get_db()
    cur = db.execute(
        "INSERT INTO rsvps (guest_name, num_adults, num_kids, message, attending) VALUES (?, ?, ?, ?, ?)",
        [rsvp.guest_name, rsvp.num_adults, rsvp.num_kids, rsvp.message, rsvp.attending]
    )
    db.commit()
    row_id = cur.lastrowid
    db.close()
    return {"id": row_id, "status": "success"}

@app.get("/api/rsvps")
def list_rsvps(password: str = Query(...)):
    if password != ADMIN_PASSWORD:
        return {"error": "unauthorized", "rsvps": []}
    db = get_db()
    rows = db.execute("SELECT id, guest_name, num_adults, num_kids, message, attending, created_at FROM rsvps ORDER BY created_at DESC").fetchall()
    db.close()
    return {
        "rsvps": [dict(r) for r in rows],
        "total_adults": sum(r["num_adults"] for r in rows if r["attending"] == "yes"),
        "total_kids": sum(r["num_kids"] for r in rows if r["attending"] == "yes"),
        "total_guests": sum(r["num_adults"] + r["num_kids"] for r in rows if r["attending"] == "yes"),
        "total_responses": len(rows)
    }

@app.delete("/api/rsvp/{rsvp_id}")
def delete_rsvp(rsvp_id: int, password: str = Query(...)):
    if password != ADMIN_PASSWORD:
        return {"error": "unauthorized"}
    db = get_db()
    db.execute("DELETE FROM rsvps WHERE id = ?", [rsvp_id])
    db.commit()
    db.close()
    return {"deleted": rsvp_id}

@app.get("/api/stats")
def public_stats():
    """Public endpoint - only returns counts, no names."""
    db = get_db()
    rows = db.execute("SELECT num_adults, num_kids, attending FROM rsvps").fetchall()
    db.close()
    yes_rows = [r for r in rows if r["attending"] == "yes"]
    return {
        "total_guests": sum(r["num_adults"] + r["num_kids"] for r in yes_rows),
        "total_families": len(yes_rows)
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
