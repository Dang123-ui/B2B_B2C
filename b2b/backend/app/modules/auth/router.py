from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.db import get_db
from app.core.security import create_session, delete_session, hash_password, verify_password
from app.modules.auth.deps import current_user
from app.modules.auth.schemas import LoginRequest, MeOut, RegisterRequest, RegisterResponse
from app.modules.users.models import User
from app.modules.users.roles import AccountStatus
from app.modules.users.service import AccountError, create_account, primary_organization

router = APIRouter(prefix="/auth", tags=["auth"])

# So khớp với hash giả khi email không tồn tại để thời gian phản hồi không lộ email nào có thật.
_DUMMY_HASH = hash_password("dummy-password-for-timing")


@router.post("/register", response_model=RegisterResponse, status_code=status.HTTP_201_CREATED)
def register(body: RegisterRequest, db: Session = Depends(get_db)) -> RegisterResponse:
    try:
        create_account(
            db, email=body.email, password=body.password, role=body.account_type,
            full_name=body.full_name, phone=body.phone, status=AccountStatus.PENDING,
            business_type=body.business_type if body.account_type == "business" else None,
            organization_name=body.organization_name, tax_code=body.tax_code,
        )  # fmt: skip
    except AccountError as e:
        code = status.HTTP_409_CONFLICT if "đã được đăng ký" in str(e) else 422
        raise HTTPException(code, str(e)) from None
    return RegisterResponse(
        status=AccountStatus.PENDING,
        message="Đã nhận đăng ký. FUDII sẽ thẩm định thông tin và kích hoạt tài khoản.",
    )


@router.post("/login", response_model=MeOut)
def login(body: LoginRequest, response: Response, db: Session = Depends(get_db)) -> MeOut:
    user = db.scalar(select(User).where(User.email == body.email.strip().lower()))
    valid = verify_password(body.password, user.password_hash if user else _DUMMY_HASH)
    if user is None or not valid:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Sai email hoặc mật khẩu")
    if user.status in (AccountStatus.REJECTED, AccountStatus.SUSPENDED):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Tài khoản đã bị từ chối hoặc tạm khóa")
    s = get_settings()
    response.set_cookie(
        s.session_cookie_name, create_session(user.id), max_age=s.session_ttl_hours * 3600,
        httponly=True, secure=s.session_cookie_secure, samesite="lax",
        domain=s.session_cookie_domain, path="/",
    )  # fmt: skip
    return MeOut.of(user, primary_organization(db, user.id))


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(request: Request, response: Response) -> None:
    s = get_settings()
    token = request.cookies.get(s.session_cookie_name)
    if token:
        delete_session(token)
    response.delete_cookie(s.session_cookie_name, domain=s.session_cookie_domain, path="/")


@router.get("/me", response_model=MeOut)
def me(user: User = Depends(current_user), db: Session = Depends(get_db)) -> MeOut:
    return MeOut.of(user, primary_organization(db, user.id))
