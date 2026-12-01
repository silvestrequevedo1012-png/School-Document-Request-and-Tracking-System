import smtplib
from unittest.mock import Mock

from fastapi import BackgroundTasks

from app.services import email_service


class FakeDatabase:
    def add(self, item):
        self.item = item

    def flush(self):
        pass

    def commit(self):
        pass


class FakeSMTP:
    attempts = []
    sent_from = []
    fail_username = None

    def __init__(self, host, port, timeout):
        self.host = host
        self.port = port

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc_value, traceback):
        return False

    def ehlo(self):
        pass

    def starttls(self):
        pass

    def login(self, username, password):
        self.attempts.append(username)
        if username == self.fail_username:
            raise smtplib.SMTPAuthenticationError(535, b"authentication failed")

    def send_message(self, message):
        self.sent_from.append(message["From"])


def configure_providers(monkeypatch, *, mailjet=True, brevo=True):
    settings = email_service.settings
    values = {
        "mailjet_smtp_host": "in-v3.mailjet.com",
        "mailjet_smtp_port": 587,
        "mailjet_smtp_username": "mailjet-user" if mailjet else "",
        "mailjet_smtp_password": "mailjet-password" if mailjet else "",
        "mailjet_from_email": "mailjet@example.com" if mailjet else "",
        "brevo_smtp_host": "smtp-relay.brevo.com",
        "brevo_smtp_port": 587,
        "brevo_smtp_username": "brevo-user" if brevo else "",
        "brevo_smtp_password": "brevo-password" if brevo else "",
        "brevo_from_email": "brevo@example.com" if brevo else "",
    }
    for name, value in values.items():
        monkeypatch.setattr(settings, name, value)
    monkeypatch.setattr(settings, "brevo_from_name", "School Document Request System")
    FakeSMTP.attempts = []
    FakeSMTP.sent_from = []
    FakeSMTP.fail_username = None
    monkeypatch.setattr(email_service.smtplib, "SMTP", FakeSMTP)


def test_brevo_smtp_is_tried_before_mailjet(monkeypatch):
    configure_providers(monkeypatch)
    mailjet_post = Mock()
    monkeypatch.setattr(email_service.requests, "post", mailjet_post)
    db = FakeDatabase()

    sent = email_service._send(db, "student@example.com", "Subject", "<p>Body</p>", "Test")

    assert sent is True
    assert FakeSMTP.attempts == ["brevo-user"]
    assert FakeSMTP.sent_from == ["School Document Request System <brevo@example.com>"]
    mailjet_post.assert_not_called()
    assert db.item.status == "Sent"


def test_mailjet_is_used_when_brevo_smtp_fails(monkeypatch):
    configure_providers(monkeypatch)
    FakeSMTP.fail_username = "brevo-user"
    response = Mock()
    response.json.return_value = {"Messages": [{"Status": "success"}]}
    mailjet_post = Mock(return_value=response)
    monkeypatch.setattr(email_service.requests, "post", mailjet_post)
    db = FakeDatabase()

    sent = email_service._send(db, "student@example.com", "Subject", "<p>Body</p>", "Test")

    assert sent is True
    assert FakeSMTP.attempts == ["brevo-user"]
    mailjet_post.assert_called_once()
    assert db.item.status == "Sent"
    assert "Brevo SMTP failed:" in db.item.error_message
    assert "Email sent via Mailjet API" in db.item.error_message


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
    assert FakeSMTP.attempts == []


def test_request_email_is_queued_as_a_background_task():
    background_tasks = BackgroundTasks()

    email_service.schedule_request_email(background_tasks, 12, "processing")

    assert len(background_tasks.tasks) == 1
    task = background_tasks.tasks[0]
    assert task.func is email_service._send_request_email_in_background
    assert task.args == (12, "processing")
