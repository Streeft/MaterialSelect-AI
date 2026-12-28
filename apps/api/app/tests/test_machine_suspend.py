"""The API machine is suspended when idle, not stopped (D-319).

Two things have to hold: the configuration meets what Fly asks of a machine that
suspends, and the login survives a clock that is a few seconds behind on resume.
The token here is really signed and really checked; only Google's key is ours.
"""

from __future__ import annotations

import json
import time
import tomllib
from pathlib import Path
from typing import Any

import pytest
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import rsa
from google.auth import crypt
from google.auth import exceptions as google_auth_exceptions
from google.auth import jwt as google_jwt

from app.services import auth_service

REPO_ROOT = Path(__file__).resolve().parents[4]
CLIENT_ID = "client-under-test"


def test_idle_machine_is_suspended_within_what_fly_asks() -> None:
    config = tomllib.loads((REPO_ROOT / "fly.toml").read_text(encoding="utf-8"))
    service = config["http_service"]
    assert service["auto_stop_machines"] == "suspend"
    assert service["auto_start_machines"] is True
    # D-284 stands: nobody pays for an idle machine.
    assert service["min_machines_running"] == 0
    assert config["vm"][0]["memory"] in ("1gb", "2gb")
    assert "swap_size_mb" not in config


@pytest.fixture()
def sign(monkeypatch: pytest.MonkeyPatch):
    """Signs an ID token issued ``ahead`` seconds from now, with a key the verifier trusts."""
    key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    private_pem = key.private_bytes(
        serialization.Encoding.PEM,
        serialization.PrivateFormat.TraditionalOpenSSL,
        serialization.NoEncryption(),
    )
    public_pem = key.public_key().public_bytes(
        serialization.Encoding.PEM, serialization.PublicFormat.SubjectPublicKeyInfo
    )

    class Response:
        status = 200
        headers: dict[str, str] = {}
        data = json.dumps({"k1": public_pem.decode()}).encode()

    monkeypatch.setattr(auth_service, "_HttpxTransportRequest", lambda: lambda *a, **k: Response())
    signer = crypt.RSASigner.from_string(private_pem, key_id="k1")

    def _sign(ahead: int) -> str:
        issued = int(time.time()) + ahead
        claims: dict[str, Any] = {
            "iss": "https://accounts.google.com",
            "aud": CLIENT_ID,
            "sub": "1",
            "iat": issued,
            "exp": issued + 3600,
        }
        return google_jwt.encode(signer, claims).decode()

    return _sign


def test_login_accepts_a_token_from_a_clock_slightly_ahead(sign) -> None:
    assert auth_service._default_verify_id_token(sign(10), CLIENT_ID)["sub"] == "1"


def test_login_still_refuses_a_token_from_far_in_the_future(sign) -> None:
    with pytest.raises(google_auth_exceptions.GoogleAuthError, match="too early"):
        auth_service._default_verify_id_token(sign(300), CLIENT_ID)


def test_login_still_refuses_an_expired_token(sign) -> None:
    with pytest.raises(google_auth_exceptions.GoogleAuthError, match="expired"):
        auth_service._default_verify_id_token(sign(-3600 - 300), CLIENT_ID)
