from datetime import date

import requests
from fastapi import BackgroundTasks
from sqlalchemy.orm import Session
from ..config import settings
from ..database import SessionLocal
from ..models.document_request import DocumentRequest
from ..models.email_log import EmailLog


def _send_via_brevo_api(api_key, from_email, recipient, subject, html):
    response = requests.post(
        "https://api.brevo.com/v3/smtp/email",
        headers={"api-key": api_key},
        json={
            "sender": {"email": from_email, "name": settings.brevo_from_name},
            "to": [{"email": recipient}],
            "subject": subject,
            "textContent": "Please view this email in an HTML-capable email client.",
            "htmlContent": html,
        },
        timeout=20,
    )
    if response.status_code in (401, 403):
        raise RuntimeError(
            f"Brevo API authentication failed (HTTP {response.status_code}). "
            "Verify BREVO_API_KEY and check Brevo's authorized IP settings."
        )
    response.raise_for_status()


def _send_via_mailjet_api(api_key, secret_key, from_email, recipient, subject, html):
    response = requests.post(
        "https://api.mailjet.com/v3.1/send",
        auth=(api_key, secret_key),
        json={
            "Messages": [{
                "From": {"Email": from_email, "Name": settings.brevo_from_name},
                "To": [{"Email": recipient}],
                "Subject": subject,
                "TextPart": "Please view this email in an HTML-capable email client.",
                "HTMLPart": html,
            }]
        },
        timeout=20,
    )
    if response.status_code == 401:
        raise RuntimeError(
            "Mailjet authentication failed (HTTP 401). Verify MAILJET_SMTP_USERNAME "
            "is the Mailjet API key and MAILJET_SMTP_PASSWORD is its matching secret key."
        )
    response.raise_for_status()
    result = response.json()
    messages = result.get("Messages", [])
    if not messages or messages[0].get("Status") != "success":
        raise RuntimeError(f"Mailjet did not accept the email: {result}")


def _send(db: Session, recipient: str, subject: str, html: str, email_type: str, request=None, user=None):
    subject = subject
    log = EmailLog(
        request_id=request.id if request else None,
        user_id=user.id if user else None,
        recipient_email=recipient,
        email_type=email_type,
        subject=subject,
        status="Pending",
    )
    db.add(log)
    db.flush()
    providers = [
        (
            "Brevo API",
            settings.brevo_api_key,
            "",
            settings.brevo_from_email,
        ),
        (
            "Mailjet API",
            settings.mailjet_smtp_username,
            settings.mailjet_smtp_password,
            settings.mailjet_from_email,
        ),
    ]
    configured_providers = []
    errors = []
    for provider, api_key, secret_key, from_email in providers:
        required_values = (api_key, from_email)
        if provider == "Mailjet API":
            required_values = (api_key, secret_key, from_email)
        if all(required_values):
            configured_providers.append((provider, api_key, secret_key, from_email))
        elif any(required_values):
            errors.append(f"{provider} configuration is incomplete")

    if not configured_providers:
        log.status = "Failed"
        log.error_message = "; ".join(errors) or "No email providers are configured"
        db.commit()
        return False

    for provider, api_key, secret_key, from_email in configured_providers:
        try:
            if provider == "Brevo API":
                _send_via_brevo_api(api_key, from_email, recipient, subject, html)
            else:
                _send_via_mailjet_api(api_key, secret_key, from_email, recipient, subject, html)
            log.status = "Sent"
            if errors:
                errors.append(f"Email sent via {provider}")
                log.error_message = "; ".join(errors)
            db.commit()
            return True
        except Exception as exc:
            errors.append(f"{provider} failed: {exc}")

    log.status = "Failed"
    log.error_message = "; ".join(errors)
    db.commit()
    return False


def _html(title: str, request, status: str, explanation: str, next_step: str):
    release = request.release_date.strftime("%B %d, %Y") if getattr(request, "release_date", None) else "Not set"
    return f"""
    <html><body style="font-family:Arial,sans-serif;color:#1f2937">
      <div style="max-width:600px;margin:auto;border:1px solid #e5e7eb;padding:24px;border-radius:12px">
        <h2 style="color:#12372A">{settings.brevo_from_name}</h2>
        <h3>{title}</h3>
        <p><strong>Request ID:</strong> {request.request_id}</p>
        <p><strong>Document:</strong> {request.document_type}</p>
        <p><strong>Status:</strong> {status}</p>
        <p><strong>Document Release Date:</strong> {release}</p>
        <p>{explanation}</p>
        <p><strong>Next step:</strong> {next_step}</p>
      </div>
    </body></html>
    """


def send_request_submitted_email(db, request):
    html = _html("Request Submitted", request, "Pending", "Your document request was submitted successfully.", "Wait for an administrator to process the request.")
    _send(db, request.user.email, f"Request Submitted - {request.request_id}", html, "Request Submitted", request, request.user)


def send_processing_email(db, request):
    html = _html("Request Processing", request, "Processing", "Your request is now being processed.", "Please wait for the registrar to complete processing.")
    _send(db, request.user.email, f"Request Processing - {request.request_id}", html, "Processing", request, request.user)


def send_hold_email(db, request):
    html = _html("Request On Hold", request, "On Hold", "Your request has been placed on hold.", "An administrator will review or resume the request.")
    _send(db, request.user.email, f"Request On Hold - {request.request_id}", html, "On Hold", request, request.user)


def send_rejection_email(db, request):
    html = _html("Request Rejected", request, "Rejected", f"Reason: {request.rejection_reason}", "Review the rejection reason and submit a new request if needed.")
    _send(db, request.user.email, f"Request Rejected - {request.request_id}", html, "Rejected", request, request.user)


def send_ready_for_claim_email(db, request):
    html = _html("Document Ready for Claim", request, "Ready for Claim", "Your document is ready for claim.", "Visit the registrar office on or after the document release date.")
    _send(db, request.user.email, f"Ready for Claim - {request.request_id}", html, "Ready for Claim", request, request.user)


def send_release_email(db, request):
    html = _html("Document Released", request, "Released", "Your document has been released.", "Keep this notice and the released document for your records.")
    _send(db, request.user.email, f"Document Released - {request.request_id}", html, "Released", request, request.user)


def send_cancelled_email(db, request):
    html = _html("Request Cancelled", request, "Cancelled", f"Cancellation reason: {request.cancellation_reason}", "No further action is required.")
    _send(db, request.user.email, f"Request Cancelled - {request.request_id}", html, "Cancelled", request, request.user)


def send_release_date_changed_email(db, request):
    html = _html("Release Date Updated", request, request.status, "The document release date has been updated.", "Check the new date before visiting the registrar.")
    _send(db, request.user.email, f"Release Date Updated - {request.request_id}", html, "Release Date Changed", request, request.user)


def send_test_email(db, recipient: str):
    class TestRequest:
        request_id = "TEST-EMAIL"
        document_type = "System Test"
        release_date = None
    html = _html("Email Delivery Test", TestRequest(), "Test", "This is a test email sent by the School Document Request System.", "No further action is required.")
    return _send(db, recipient, "School System - Email Delivery Test", html, "Test")


_REQUEST_EMAIL_SENDERS = {
    "submitted": send_request_submitted_email,
    "processing": send_processing_email,
    "on_hold": send_hold_email,
    "rejected": send_rejection_email,
    "ready_for_claim": send_ready_for_claim_email,
    "released": send_release_email,
    "cancelled": send_cancelled_email,
    "release_date_changed": send_release_date_changed_email,
}


def _send_request_email_in_background(request_id: int, email_type: str):
    sender = _REQUEST_EMAIL_SENDERS.get(email_type)
    if sender is None:
        raise ValueError(f"Unknown request email type: {email_type}")

    db = SessionLocal()
    try:
        request = db.query(DocumentRequest).filter(DocumentRequest.id == request_id).first()
        if request is None:
            raise LookupError(f"Cannot send {email_type} email: request {request_id} was not found")
        sender(db, request)
    finally:
        db.close()


def schedule_request_email(background_tasks: BackgroundTasks, request_id: int, email_type: str):
    if email_type not in _REQUEST_EMAIL_SENDERS:
        raise ValueError(f"Unknown request email type: {email_type}")
    background_tasks.add_task(_send_request_email_in_background, request_id, email_type)
