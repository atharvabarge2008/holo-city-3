from fastapi import APIRouter, HTTPException, Request, Depends
from slowapi import Limiter
from slowapi.util import get_remote_address
from app.models.schemas import LoginRequest, TokenResponse
from app.core.security import create_access_token, decode_access_token
from app.core.config import settings
import time

router = APIRouter(prefix="/auth", tags=["auth"])
limiter = Limiter(key_func=get_remote_address)

# In-memory attempt tracking (reset on restart — acceptable for demo)
_attempts: dict[str, list[float]] = {}
MAX_ATTEMPTS = 5
WINDOW_SECONDS = 300


def _check_rate_limit(ip: str) -> bool:
    now = time.time()
    attempts = [t for t in _attempts.get(ip, []) if now - t < WINDOW_SECONDS]
    _attempts[ip] = attempts
    return len(attempts) < MAX_ATTEMPTS


def _record_attempt(ip: str):
    _attempts.setdefault(ip, []).append(time.time())


@router.post("/login", response_model=TokenResponse)
async def login(request: Request, body: LoginRequest):
    client_ip = request.client.host if request.client else "unknown"
    if not _check_rate_limit(client_ip):
        raise HTTPException(status_code=429, detail="Too many login attempts. Try again in 5 minutes.")
    _record_attempt(client_ip)

    # Only admin username accepted
    if body.username != "admin":
        raise HTTPException(status_code=401, detail="Invalid credentials")

    # Compare against env-configured password directly (argon2 would need a stored hash setup)
    if body.password != settings.ADMIN_PASSWORD:
        raise HTTPException(status_code=401, detail="Invalid credentials")

    token = create_access_token({"sub": "admin", "role": "admin"})
    return TokenResponse(access_token=token, token_type="bearer", expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60)


def get_current_admin(request: Request) -> dict:
    auth = request.headers.get("Authorization", "")
    if not auth.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")
    token = auth[7:]
    payload = decode_access_token(token)
    if not payload or payload.get("role") != "admin":
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    return payload
