from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app.database import Base
from app.models.user import User
from app.routers.auth import password_login, register
from app.schemas.auth import LoginRequest, RegisterRequest


def test_new_account_is_not_marked_as_previously_logged_in():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine)
    try:
        with Session(engine) as db:
            register(
                RegisterRequest(
                    full_name="New User",
                    email="new-user@example.com",
                    password="password123",
                ),
                db,
            )
            user = db.query(User).filter(User.email == "new-user@example.com").one()
            assert user.last_login is None

            password_login(
                LoginRequest(email="new-user@example.com", password="password123"),
                db,
            )
            assert user.last_login is not None
    finally:
        Base.metadata.drop_all(bind=engine)
        engine.dispose()
