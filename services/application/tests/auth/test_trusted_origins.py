import pytest

from teaching.classroom.auth import LOCAL_ORIGINS, AuthSettings


def test_environment_origins_extend_local_defaults(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("CLASSROOM_TRUSTED_ORIGINS", " http://192.168.10.4:3000/ , ,http://demo.lan:3000")
    settings = AuthSettings.from_environment()
    assert settings.trusted_origins == (*LOCAL_ORIGINS, "http://192.168.10.4:3000", "http://demo.lan:3000")


def test_missing_environment_keeps_local_origins(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("CLASSROOM_TRUSTED_ORIGINS", raising=False)
    assert AuthSettings.from_environment().trusted_origins == LOCAL_ORIGINS
