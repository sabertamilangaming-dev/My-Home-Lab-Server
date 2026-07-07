from __future__ import annotations

import logging
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.database import get_db
from app.models.user import AuthProvider, User
from app.schemas.auth import (
    LoginRequest,
    PasswordChange,
    RefreshTokenRequest,
    RegisterRequest,
    TokenResponse,
    TwoFactorSetup,
    TwoFactorVerify,
    UserResponse,
    UserUpdate,
)
from app.services.auth import AuthService, get_current_user

logger = logging.getLogger(__name__)

router = APIRouter()


@router.post("/login", response_model=TokenResponse)
async def login(request: LoginRequest, db: AsyncSession = Depends(get_db)):
    user = await AuthService.authenticate_user(db, request.email, request.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    if user.two_factor_enabled:
        if not request.totp_code:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="TOTP code required",
            )
        if not AuthService.verify_totp(user.two_factor_secret, request.totp_code):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid TOTP code",
            )

    await AuthService.update_last_login(db, user)

    access_token = AuthService.create_access_token(
        data={"sub": str(user.id), "role": user.role.value, "email": user.email}
    )
    refresh_token = AuthService.create_refresh_token(
        data={"sub": str(user.id), "type": "refresh"}
    )

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        token_type="bearer",
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
    )


@router.post(
    "/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED
)
async def register(request: RegisterRequest, db: AsyncSession = Depends(get_db)):
    user = await AuthService.create_user(db, request.model_dump())
    await db.commit()
    await db.refresh(user)
    return UserResponse.model_validate(user)


@router.post("/refresh", response_model=TokenResponse)
async def refresh_token(
    request: RefreshTokenRequest, db: AsyncSession = Depends(get_db)
):
    payload = AuthService.decode_token(request.refresh_token)
    if payload.get("type") != "refresh":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid refresh token",
        )
    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token payload",
        )

    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found or inactive",
        )

    access_token = AuthService.create_access_token(
        data={"sub": str(user.id), "role": user.role.value, "email": user.email}
    )
    refresh_token = AuthService.create_refresh_token(
        data={"sub": str(user.id), "type": "refresh"}
    )

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        token_type="bearer",
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
    )


@router.post("/logout")
async def logout(current_user: User = Depends(get_current_user)):
    return {"message": "Logged out successfully"}


@router.get("/me", response_model=UserResponse)
async def get_me(current_user: User = Depends(get_current_user)):
    return UserResponse.model_validate(current_user)


@router.put("/me", response_model=UserResponse)
async def update_me(
    update: UserUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    update_data = update.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if value is not None:
            setattr(current_user, field, value)
    db.add(current_user)
    await db.commit()
    await db.refresh(current_user)
    return UserResponse.model_validate(current_user)


@router.post("/change-password")
async def change_password(
    request: PasswordChange,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if current_user.auth_provider != AuthProvider.LOCAL:
        raise HTTPException(
            status_code=status.HTTP_BAD_REQUEST,
            detail="Cannot change password for OAuth accounts",
        )
    if not AuthService.verify_password(
        request.old_password, current_user.password_hash
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect",
        )
    current_user.password_hash = AuthService.hash_password(request.new_password)
    db.add(current_user)
    await db.commit()
    return {"message": "Password changed successfully"}


@router.post("/setup-2fa", response_model=TwoFactorSetup)
async def setup_2fa(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    secret = AuthService.generate_totp_secret()
    uri = AuthService.get_totp_uri(secret, current_user.email)
    qr_code = AuthService.generate_qr_code(uri)
    backup_codes = AuthService.generate_backup_codes()

    current_user.two_factor_secret = secret
    current_user.backup_codes = backup_codes
    db.add(current_user)
    await db.commit()

    return TwoFactorSetup(
        secret=secret,
        qr_code=qr_code,
        backup_codes=backup_codes,
    )


@router.post("/verify-2fa")
async def verify_2fa(
    request: TwoFactorVerify,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if not current_user.two_factor_secret:
        raise HTTPException(
            status_code=status.HTTP_BAD_REQUEST,
            detail="2FA not set up",
        )
    if AuthService.verify_totp(current_user.two_factor_secret, request.code):
        current_user.two_factor_enabled = True
        db.add(current_user)
        await db.commit()
        return {"message": "2FA enabled successfully", "enabled": True}
    raise HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail="Invalid verification code",
    )


@router.get("/oauth/{provider}")
async def oauth_login(provider: str, redirect: Optional[str] = Query(None)):
    provider = provider.lower()
    base_url = settings.OAuth_REDIRECT_BASE_URL

    if provider == "github":
        if not settings.OAuth_GITHUB_CLIENT_ID:
            raise HTTPException(status_code=501, detail="GitHub OAuth not configured")
        redirect_uri = f"{base_url}/github/callback"
        params = f"?client_id={settings.OAuth_GITHUB_CLIENT_ID}&redirect_uri={redirect_uri}&scope=user:email"
        return {
            "authorization_url": f"https://github.com/login/oauth/authorize{params}"
        }

    elif provider == "google":
        if not settings.OAuth_GOOGLE_CLIENT_ID:
            raise HTTPException(status_code=501, detail="Google OAuth not configured")
        redirect_uri = f"{base_url}/google/callback"
        params = f"?client_id={settings.OAuth_GOOGLE_CLIENT_ID}&redirect_uri={redirect_uri}&response_type=code&scope=email+profile"
        return {
            "authorization_url": f"https://accounts.google.com/o/oauth2/v2/auth{params}"
        }

    elif provider == "discord":
        if not settings.OAuth_DISCORD_CLIENT_ID:
            raise HTTPException(status_code=501, detail="Discord OAuth not configured")
        redirect_uri = f"{base_url}/discord/callback"
        params = f"?client_id={settings.OAuth_DISCORD_CLIENT_ID}&redirect_uri={redirect_uri}&response_type=code&scope=identify+email"
        return {
            "authorization_url": f"https://discord.com/api/oauth2/authorize{params}"
        }

    raise HTTPException(
        status_code=400, detail=f"Unsupported OAuth provider: {provider}"
    )


@router.get("/oauth/{provider}/callback")
async def oauth_callback(
    provider: str,
    code: str = Query(...),
    state: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
):
    import httpx

    provider = provider.lower()
    base_url = settings.OAuth_REDIRECT_BASE_URL
    token_url = ""
    user_url = ""
    client_id = ""
    client_secret = ""

    if provider == "github":
        token_url = "https://github.com/login/oauth/access_token"
        user_url = "https://api.github.com/user"
        client_id = settings.OAuth_GITHUB_CLIENT_ID
        client_secret = settings.OAuth_GITHUB_CLIENT_SECRET
    elif provider == "google":
        token_url = "https://oauth2.googleapis.com/token"
        user_url = "https://www.googleapis.com/oauth2/v2/userinfo"
        client_id = settings.OAuth_GOOGLE_CLIENT_ID
        client_secret = settings.OAuth_GOOGLE_CLIENT_SECRET
    elif provider == "discord":
        token_url = "https://discord.com/api/oauth2/token"
        user_url = "https://discord.com/api/users/@me"
        client_id = settings.OAuth_DISCORD_CLIENT_ID
        client_secret = settings.OAuth_DISCORD_CLIENT_SECRET
    else:
        raise HTTPException(status_code=400, detail=f"Unsupported provider: {provider}")

    if not client_id or not client_secret:
        raise HTTPException(
            status_code=501, detail=f"{provider.title()} OAuth not configured"
        )

    redirect_uri = f"{base_url}/{provider}/callback"

    async with httpx.AsyncClient() as client:
        token_response = await client.post(
            token_url,
            data={
                "client_id": client_id,
                "client_secret": client_secret,
                "code": code,
                "redirect_uri": redirect_uri,
                "grant_type": "authorization_code",
            },
            headers={"Accept": "application/json"},
        )
        if token_response.status_code != 200:
            raise HTTPException(
                status_code=401, detail="Failed to exchange authorization code"
            )

        token_data = token_response.json()
        access_token = token_data.get("access_token")

        user_response = await client.get(
            user_url,
            headers={"Authorization": f"Bearer {access_token}"},
        )
        if user_response.status_code != 200:
            raise HTTPException(status_code=401, detail="Failed to fetch user info")

        user_info = user_response.json()

    email = user_info.get("email", "")
    if provider == "github" and not email:
        async with httpx.AsyncClient() as client:
            emails_response = await client.get(
                "https://api.github.com/user/emails",
                headers={"Authorization": f"Bearer {access_token}"},
            )
            if emails_response.status_code == 200:
                emails = emails_response.json()
                primary = [e for e in emails if e.get("primary")]
                email = primary[0]["email"] if primary else emails[0]["email"]

    username = (
        user_info.get("login")
        or user_info.get("name", "").lower().replace(" ", "_")
        or email.split("@")[0]
    )
    display_name = user_info.get("name") or username
    avatar_url = user_info.get("avatar_url")

    result = await db.execute(
        select(User).where(
            (User.auth_provider == provider)
            & (User.auth_provider_id == str(user_info.get("id")))
        )
    )
    user = result.scalar_one_or_none()

    if not user:
        result = await db.execute(select(User).where(User.email == email))
        existing = result.scalar_one_or_none()
        if existing:
            existing.auth_provider = AuthProvider(provider)
            existing.auth_provider_id = str(user_info.get("id"))
            existing.avatar_url = avatar_url or existing.avatar_url
            user = existing
        else:
            user = User(
                email=email,
                username=username,
                display_name=display_name,
                avatar_url=avatar_url,
                auth_provider=AuthProvider(provider),
                auth_provider_id=str(user_info.get("id")),
                is_verified=True,
            )
            db.add(user)

    await AuthService.update_last_login(db, user)
    await db.commit()
    await db.refresh(user)

    access_token = AuthService.create_access_token(
        data={"sub": str(user.id), "role": user.role.value, "email": user.email}
    )
    refresh_token = AuthService.create_refresh_token(data={"sub": str(user.id)})

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        token_type="bearer",
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
    )
