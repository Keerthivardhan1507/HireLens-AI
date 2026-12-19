"""Small, per-worker quota for the public hackathon demo."""
from collections import deque
from time import monotonic
from threading import Lock

from fastapi.responses import JSONResponse

recent = deque()
mutex = Lock()


async def limit_requests(request, call_next):
    if request.method == "POST":
        if not request.headers.get("content-length", "").isdigit() or int(request.headers["content-length"]) > 4_100_000:
            return JSONResponse({"detail": "Choose a file under 4 MB."}, status_code=413)
        with mutex:
            now = monotonic()
            while recent and recent[0] <= now - 3600:
                recent.popleft()
            if len(recent) >= 60 or (len(recent) >= 12 and recent[-12] > now - 60):
                return JSONResponse({"detail": "Demo quota reached. Try later or use the sample role."}, status_code=429)
            recent.append(now)
    return await call_next(request)
