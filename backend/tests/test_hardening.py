"""Regression tests for abuse, privacy and error-handling problems."""
import pytest
from fastapi.testclient import TestClient

import main
from routes import analyze as analyze_route
from services import pdf_service
from tests.test_api import AUTH, JD, RESUME_PDF, post

ORIGIN = "https://getshortlisted.me"


@pytest.fixture
def client(store, monkeypatch):
    main.limiter.reset()

    async def fake_analyze(text, jd):
        return {"ats_score": 72, "job_title": "Backend Engineer"}

    monkeypatch.setattr(analyze_route, "analyze_resume", fake_analyze)
    return TestClient(main.app, raise_server_exceptions=False)


def test_oversized_upload_is_refused_before_sign_in(client):
    r = client.post("/api/analyze", files={"resume": ("r.pdf", b"%PDF" + b"0" * 7_000_000)}, data={"job_description": JD})
    assert r.status_code == 413


def test_oversized_chunked_upload_is_refused(client):
    def chunks():
        yield b'--x\r\nContent-Disposition: form-data; name="resume"; filename="r.pdf"\r\n\r\n%PDF'
        for _ in range(8):
            yield b"0" * 1_000_000

    r = client.post("/api/analyze", content=chunks(), headers={"Content-Type": "multipart/form-data; boundary=x", **AUTH})
    assert r.status_code == 413


def test_spoofed_forwarded_header_does_not_reset_the_rate_limit(client):
    codes = [post(client, headers={**AUTH, "X-Forwarded-For": f"10.0.0.{i}"}).status_code for i in range(11)]
    assert codes[-1] == 429


def test_each_user_has_their_own_rate_limit(client):
    for _ in range(10):
        post(client)
    assert post(client).status_code == 429
    assert post(client, headers={"Authorization": "Bearer user2"}).status_code == 200


def test_delete_one_scan_only_for_its_owner(client, store):
    scan_id = post(client).json()["id"]
    other = {"Authorization": "Bearer user2"}
    assert client.delete(f"/api/history/{scan_id}", headers=other).status_code == 404
    assert client.delete(f"/api/history/{scan_id}", headers=AUTH).status_code == 204
    assert client.get("/api/history", headers=AUTH).json() == []


def test_delete_all_data_leaves_other_users_alone(client, store):
    post(client)
    post(client, headers={"Authorization": "Bearer user2"})
    assert client.delete("/api/history", headers=AUTH).json() == {"deleted": 1}
    assert len(client.get("/api/history", headers={"Authorization": "Bearer user2"}).json()) == 1


def test_delete_requires_sign_in(client):
    assert client.delete("/api/history").status_code in (401, 403)


def test_browser_is_allowed_to_delete(client):
    r = client.options("/api/history", headers={"Origin": ORIGIN, "Access-Control-Request-Method": "DELETE"})
    assert r.status_code == 200
    assert "DELETE" in r.headers["access-control-allow-methods"]


def test_crash_response_is_readable_by_the_website(client, monkeypatch):
    async def boom(*_):
        raise RuntimeError("secret internals")

    monkeypatch.setattr(analyze_route, "analyze_resume", boom)
    r = post(client, headers={**AUTH, "Origin": ORIGIN})
    assert r.status_code == 500
    assert r.headers["access-control-allow-origin"] == ORIGIN
    assert "secret" not in r.text


def test_slow_pdf_is_abandoned(monkeypatch):
    monkeypatch.setattr(pdf_service, "TIMEOUT_SECONDS", 0.001)
    with pytest.raises(pdf_service.PDFError, match="too long"):
        pdf_service.extract_text(RESUME_PDF)


def test_api_keys_are_not_passed_to_the_pdf_reader(monkeypatch):
    monkeypatch.setenv("GROQ_API_KEY", "very-secret")
    assert "GROQ_API_KEY" not in pdf_service.worker_env()
