import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient
from app.database import Settings
from app.main import create_app


class ApiTests(unittest.TestCase):
    def test_public_origin(self):
        from app.configuration import public_origin
        with self.assertRaises(ValueError):
            public_origin("http://example.invalid", "production")
        self.assertEqual(public_origin("https://EXAMPLE.invalid:8443/", "production"),
                         "https://example.invalid:8443")
        self.assertEqual(public_origin("http://localhost:8010/", "development"),
                         "http://localhost:8010")

    def test_snw_probe(self):
        client = TestClient(create_app(Settings(env="production", public_url="https://testserver")),
                            base_url="https://testserver")
        with patch("app.snw.ingest") as ingest, patch("app.configuration.runtime") as runtime:
            response = client.options("/api/snw/deliveries")
            self.assertEqual(response.status_code, 204)
            self.assertEqual(response.content, b"")
            self.assertIn("POST", response.headers["allow"])
            runtime.assert_not_called()
            ingest.assert_not_called()

    def test_health(self):
        client = TestClient(create_app(Settings(env="test", demo=False)))
        assert client.get("/api/health").json()["data"]["status"] == "ok"
        with patch("app.main.check_database", return_value=True):
            assert client.get("/api/ready").status_code == 200
        with patch("app.main.check_database", return_value=False):
            assert client.get("/api/ready").json()["error"]["code"] == "MIGRATIONS_PENDING"
        with patch("app.main.check_database", side_effect=ValueError("secret")):
            response = client.get("/api/ready")
            assert response.status_code == 503 and "secret" not in response.text
        assert TestClient(create_app(Settings(env="production", demo=True, public_url="https://testserver")), base_url="https://testserver").get("/demo/").status_code == 404


    def test_relay(self):
        with TestClient(create_app(Settings(env="test", demo=True))) as client:
            headers = {"origin": "http://testserver"}
            with client.websocket_connect("/demo/ws", headers=headers) as a:
                with client.websocket_connect("/demo/ws", headers=headers) as b:
                    a.send_text("[]")
                    assert b.receive_text() == "[]"
