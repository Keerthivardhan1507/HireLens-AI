"""Browser-owned MySQL screening snapshots."""
import hashlib
import json
import os
import secrets
import ssl
from contextlib import contextmanager

import pymysql
from fastapi import APIRouter, HTTPException, Request, Response
from pydantic import BaseModel, Field

router = APIRouter(prefix="/history")
COOKIE = "hirelens_history"


class Snapshot(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    jd: str = Field(max_length=12000)
    posting: str
    channels: list[str]
    criteria: list[str] = Field(min_length=1, max_length=8)
    weights: list[float] = Field(min_length=1, max_length=8)
    results: list[dict] = Field(max_length=10)
    sample: bool


@contextmanager
def db():
    host = os.getenv("MYSQL_HOST")
    if not host:
        raise HTTPException(503, "MySQL is not configured.")
    try:
        if host in {"localhost", "127.0.0.1"}:
            tls = {"check_hostname": False}
        else:
            tls = ssl.create_default_context(cafile=os.getenv("MYSQL_CA") or None)
        with pymysql.connect(host=host, port=int(os.getenv("MYSQL_PORT", "3306")),
                             user=os.environ["MYSQL_USER"], password=os.environ["MYSQL_PASSWORD"],
                             database=os.environ["MYSQL_DATABASE"], ssl=tls, charset="utf8mb4",
                             connect_timeout=5, read_timeout=8, write_timeout=8,
                             cursorclass=pymysql.cursors.DictCursor) as conn:
            with conn.cursor() as cursor:
                yield cursor
            conn.commit()
    except (pymysql.MySQLError, OSError, KeyError, ValueError):
        raise HTTPException(503, "MySQL unavailable. Check the database settings.")


def owner(request, response):
    response.headers["Cache-Control"] = "private, no-store"
    token = request.cookies.get(COOKIE)
    if not token:
        token = secrets.token_urlsafe(32)
        response.set_cookie(COOKIE, token, httponly=True, samesite="strict",
                            secure=bool(os.getenv("VERCEL")) or request.url.scheme == "https",
                            max_age=30 * 86400, path="/history")
    return hashlib.sha256(token.encode()).hexdigest()


@router.get("")
def history(request: Request, response: Response):
    key = owner(request, response)
    if not os.getenv("MYSQL_HOST"):
        return {"enabled": False, "items": []}
    with db() as cur:
        cur.execute("SELECT id, role_title, UNIX_TIMESTAMP(created_at) AS stamp "
                    "FROM screenings WHERE owner_hash=%s ORDER BY created_at DESC", (key,))
        return {"enabled": True, "items": cur.fetchall()}


@router.post("")
def save(data: Snapshot, request: Request, response: Response):
    key = owner(request, response)
    body = data.model_dump_json()
    if len(body.encode()) > 500000 or len(data.criteria) != len(data.weights):
        raise HTTPException(422, "Invalid screening size or weights.")
    uid = secrets.token_hex(16)
    with db() as cur:
        cur.execute("INSERT INTO screenings (id, owner_hash, role_title, snapshot) "
                    "VALUES (%s,%s,%s,%s)", (uid, key, data.title, body))
    return {"id": uid}


@router.get("/{uid}")
def restore(uid: str, request: Request, response: Response):
    with db() as cur:
        cur.execute("SELECT snapshot FROM screenings WHERE owner_hash=%s AND id=%s",
                    (owner(request, response), uid))
        row = cur.fetchone()
        if not row:
            raise HTTPException(404, "Review not found.")
        return json.loads(row["snapshot"])


@router.delete("/{uid}")
def delete(uid: str, request: Request, response: Response):
    with db() as cur:
        cur.execute("DELETE FROM screenings WHERE owner_hash=%s AND id=%s",
                    (owner(request, response), uid))
        if not cur.rowcount:
            raise HTTPException(404, "Review not found.")
    return {"deleted": True}
