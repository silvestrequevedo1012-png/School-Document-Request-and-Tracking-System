from datetime import date

from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app.database import Base
from app.models.document_request import DocumentRequest
from app.models.status_history import StatusHistory
from app.models.user import User
from app.routers.admin import admin_requests
from app.routers.requests import request_detail


def test_request_history_shows_staff_actor_name_only_to_staff():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine)
    try:
        with Session(engine) as db:
            requester = User(full_name="Request Owner", email="owner@example.com", role="User")
            registrar = User(full_name="Registrar Name", email="registrar@example.com", role="Registrar")
            db.add_all([requester, registrar])
            db.flush()

            request = DocumentRequest(
                request_id="REQ-000001",
                user_id=requester.id,
                document_type="Transcript of Records",
                purpose="Employment",
                number_of_copies=1,
                preferred_release_date=date(2026, 12, 15),
                status="Processing",
            )
            db.add(request)
            db.flush()
            db.add(StatusHistory(
                request_id=request.id,
                previous_status="Pending",
                new_status="Processing",
                changed_by=registrar.id,
            ))
            db.commit()

            staff_result = request_detail(request.request_id, db, registrar)
            requester_result = request_detail(request.request_id, db, requester)
            request_list = admin_requests(db=db, admin=registrar)

            assert staff_result["status_history"][0]["changed_by_name"] == "Registrar Name"
            assert requester_result["status_history"][0]["changed_by_name"] is None
            assert request_list["items"][0]["processed_by"] == "Registrar Name"
            assert request_list["items"][0]["preferred_release_date"] == date(2026, 12, 15)
            assert staff_result["preferred_release_date"] == date(2026, 12, 15)
    finally:
        Base.metadata.drop_all(bind=engine)
        engine.dispose()
