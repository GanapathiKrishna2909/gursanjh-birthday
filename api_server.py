#!/usr/bin/env python3
"""RSVP API server for Gursanjh's 1st Birthday.
Uses JSONBin (free cloud JSON storage) for permanent data persistence.
"""
import httpx
import time
from contextlib import asynccontextmanager
from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

# JSONBin configuration — permanent free cloud storage
JSONBIN_URL = "https://jsonbin-zeta.vercel.app/api/bins/kxDvOOBaFD"
ADMIN_PASSWORD = "gursanjh2026"

def read_bin():
    """Read all data from JSONBin."""
    try:
        r = httpx.get(JSONBIN_URL, timeout=10)
        return r.json()
    except Exception:
        return {"rsvps": [], "admin_password": ADMIN_PASSWORD}

def write_bin(data):
    """Write data back to JSONBin."""
    try:
        httpx.put(JSONBIN_URL, json=data, timeout=10)
    except Exception:
        pass

@asynccontextmanager
async def lifespan(app):
    yield

app = FastAPI(lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

class RSVPCreate(BaseModel):
    guest_name: str
    num_adults: int = 1
    num_kids: int = 0
    message: str = ""
    attending: str = "yes"

@app.post("/api/rsvp", status_code=201)
def create_rsvp(rsvp: RSVPCreate):
    data = read_bin()
    rsvps = data.get("rsvps", [])

    # Generate next ID
    max_id = max((r.get("id", 0) for r in rsvps), default=0)
    new_id = max_id + 1

    new_rsvp = {
        "id": new_id,
        "guest_name": rsvp.guest_name,
        "num_adults": rsvp.num_adults,
        "num_kids": rsvp.num_kids,
        "message": rsvp.message,
        "attending": rsvp.attending,
        "created_at": time.strftime("%Y-%m-%d %H:%M:%S"),
    }

    rsvps.append(new_rsvp)
    data["rsvps"] = rsvps
    write_bin(data)

    return {"id": new_id, "status": "success"}

@app.get("/api/rsvps")
def list_rsvps(password: str = Query(...)):
    if password != ADMIN_PASSWORD:
        return {"error": "unauthorized", "rsvps": []}

    data = read_bin()
    rsvps = data.get("rsvps", [])

    yes_rsvps = [r for r in rsvps if r.get("attending") == "yes"]

    return {
        "rsvps": sorted(rsvps, key=lambda r: r.get("created_at", ""), reverse=True),
        "total_adults": sum(r.get("num_adults", 0) for r in yes_rsvps),
        "total_kids": sum(r.get("num_kids", 0) for r in yes_rsvps),
        "total_guests": sum(r.get("num_adults", 0) + r.get("num_kids", 0) for r in yes_rsvps),
        "total_responses": len(rsvps),
    }

@app.delete("/api/rsvp/{rsvp_id}")
def delete_rsvp(rsvp_id: int, password: str = Query(...)):
    if password != ADMIN_PASSWORD:
        return {"error": "unauthorized"}

    data = read_bin()
    rsvps = data.get("rsvps", [])
    data["rsvps"] = [r for r in rsvps if r.get("id") != rsvp_id]
    write_bin(data)

    return {"deleted": rsvp_id}

@app.get("/api/stats")
def public_stats():
    """Public endpoint — only returns counts, no names."""
    data = read_bin()
    rsvps = data.get("rsvps", [])
    yes_rsvps = [r for r in rsvps if r.get("attending") == "yes"]
    return {
        "total_guests": sum(r.get("num_adults", 0) + r.get("num_kids", 0) for r in yes_rsvps),
        "total_families": len(yes_rsvps),
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
