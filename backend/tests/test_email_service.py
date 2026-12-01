from unittest.mock import Mock

from app.services import email_service
from fastapi import BackgroundTasks


class FakeDatabase:
    def add(self, item):
        self.item = item

    def flush(self):
        pass

    def commit(self):
        pass


def configure_providers(monkeypatch, *, mailjet=True, brevo=True):
    settings = email_service.settings
    values = {
        "mailjet_smtp_username": "mailjet-user" if mailjet else "",
        "mailjet_smtp_password": "mailjet-password" if mailjet else "",
        "mailjet_from_email": "mailjet@example.com" if mailjet else "",
        "brevo_api_key": "brevo-api-key" if brevo else "",
        "brevo_from_email": "brevo@example.com" if brevo else "",
    }
    for name, value in values.items():
        monkeypatch.setattr(settings, name, value)
    monkeypatch.setattr(settings, "brevo_from_name", "School Document Request System")


def test_brevo_api_is_tried_before_mailjet(monkeypatch):
    configure_providers(monkeypatch)
    response = Mock(status_code=201)
    brevo_post = Mock(return_value=response)
    monkeypatch.setattr(email_service.requests, "post", brevo_post)
    db = FakeDatabase()

    sent = email_service._send(db, "student@example.com", "Subject", "<p>Body</p>", "Test")

    assert sent is True
    brevo_post.assert_called_once_with(
        "https://api.brevo.com/v3/smtp/email",
        headers={"api-key": "brevo-api-key"},
        json={
            "sender": {"email": "brevo@example.com", "name": "School Document Request System"},
            "to": [{"email": "student@example.com"}],
            "subject": "Subject",
            "textContent": "Please view this email in an HTML-capable email client.",
            "htmlContent": "<p>Body</p>",
        },
        timeout=20,
    )
    assert db.item.status == "Sent"


def test_mailjet_is_used_when_brevo_api_fails(monkeypatch):
    configure_providers(monkeypatch)
    response = Mock()
    response.json.return_value = {"Messages": [{"Status": "success"}]}
    mailjet_post = Mock(side_effect=[
        email_service.requests.Timeout("timed out"),
        response,
    ])
    monkeypatch.setattr(email_service.requests, "post", mailjet_post)
    db = FakeDatabase()

    sent = email_service._send(db, "student@example.com", "Subject", "<p>Body</p>", "Test")

    assert sent is True
    assert mailjet_post.call_count == 2
    assert db.item.status == "Sent"
    assert "Brevo API failed: timed out" in db.item.error_message
    assert "Email sent via Mailjet API" in db.item.error_message


def test_brevo_unauthorized_error_explains_api_key_configuration(monkeypatch):
    configure_providers(monkeypatch, mailjet=False)
    response = Mock(status_code=401)
    monkeypatch.setattr(email_service.requests, "post", Mock(return_value=response))
    db = FakeDatabase()

    sent = email_service._send(db, "student@example.com", "Subject", "<p>Body</p>", "Test")

    assert sent is False
    assert "Brevo API authentication failed (HTTP 401)" in db.item.error_message
    assert "BREVO_API_KEY" in db.item.error_message
    assert "authorized IP settings" in db.item.error_message


def test_mailjet_unauthorized_error_explains_which_credentials_to_check(monkeypatch):
    configure_providers(monkeypatch, brevo=False)
    response = Mock(status_code=401)
    monkeypatch.setattr(email_service.requests, "post", Mock(return_value=response))
    db = FakeDatabase()

    sent = email_service._send(db, "student@example.com", "Subject", "<p>Body</p>", "Test")

    assert sent is False
    assert "Mailjet authentication failed (HTTP 401)" in db.item.error_message
    assert "MAILJET_SMTP_USERNAME" in db.item.error_message
    assert "MAILJET_SMTP_PASSWORD" in db.item.error_message


def test_send_fails_when_no_provider_is_configured(monkeypatch):
    configure_providers(monkeypatch, mailjet=False, brevo=False)
    db = FakeDatabase()

    sent = email_service._send(db, "student@example.com", "Subject", "<p>Body</p>", "Test")

    assert sent is False
    assert db.item.status == "Failed"
    assert db.item.error_message == "No email providers are configured"


def test_request_email_is_queued_as_a_background_task():
    background_tasks = BackgroundTasks()

    email_service.schedule_request_email(background_tasks, 12, "processing")

    assert len(background_tasks.tasks) == 1
    task = background_tasks.tasks[0]
    assert task.func is email_service._send_request_email_in_background
    assert task.args == (12, "processing")
