import unittest
from datetime import date
from types import SimpleNamespace
from unittest.mock import patch

from fastapi.testclient import TestClient
from app.database import Settings
from app.main import create_app
from app.recurring import following
from app.schedules import dates


class ReleaseTests(unittest.TestCase):
    def test_websocket_loopback(self):
        from app.auth import websocket_origin_allowed as accepts
        cfg = Settings(env="development")
        for host in ("localhost:8010", "127.0.0.1:8010"):
            self.assertTrue(accepts(cfg,"http://"+host,host))
        for origin in (None,"null","http://localhost:8011","https://localhost:8010",
                       "http://localhost.invalid:8010","http://localhost:8010/"):
            self.assertFalse(accepts(cfg,origin,"localhost:8010"))
        self.assertFalse(accepts(cfg,"http://localhost:8010","other.invalid:8010"))
        cfg.public_url="http://localhost:8010"
        self.assertTrue(accepts(cfg,"http://127.0.0.1:8010","127.0.0.1:8010"))
        cfg.env="production"
        self.assertFalse(accepts(cfg,"http://127.0.0.1:8010","127.0.0.1:8010"))
        cfg.public_url="https://clinicas.example"
        self.assertTrue(accepts(cfg,cfg.public_url,"clinicas.example"))
        self.assertFalse(accepts(cfg,"http://localhost:8010","localhost:8010"))

    def test_windows_script_types(self):
        import mimetypes
        from html.parser import HTMLParser

        class Scripts(HTMLParser):
            def __init__(self):
                super().__init__()
                self.urls = []

            def handle_starttag(self, tag, attrs):
                if tag == "script" and "src" in dict(attrs):
                    self.urls.append(dict(attrs)["src"])

        mimetypes.init()
        with patch.dict(mimetypes.types_map, {".js":"text/plain", ".css":"text/plain"}):
            with TestClient(create_app(Settings(env="test"))) as client:
                scripts=Scripts()
                scripts.feed(client.get("/").text)
                self.assertTrue(scripts.urls)
                for path in scripts.urls + ["/modules/style.css"]:
                    response=client.get(path)
                    self.assertEqual(response.status_code,200)
                    self.assertEqual(response.headers["x-content-type-options"],"nosniff")
                    expected="text/css" if path.endswith(".css") else "text/javascript"
                    self.assertEqual(response.headers["content-type"].split(";")[0],expected,path)
                self.assertEqual(client.get("/modules/missing.js").status_code,404)

    def test_transport(self):
        app=create_app(Settings(env="production", public_url="https://testserver"))
        for origin in ("http://testserver","https://other.invalid"):
            self.assertEqual(TestClient(app,base_url=origin).get("/api/health").status_code,403)
        c=TestClient(app,base_url="https://testserver")
        self.assertEqual(c.get("/api/health").headers["cache-control"],"no-store")
        self.assertEqual(c.post("/api/login",headers={"Origin":"https://other.invalid"}).status_code,403)
        self.assertEqual(c.get("/docs").status_code,404)

    def test_rates(self):
        c=TestClient(create_app(Settings(env="test")))
        with patch("app.access_control.monotonic",return_value=0) as clock:
            for _ in range(20):
                self.assertEqual(c.post("/api/login",json={}).status_code,422)
            self.assertEqual(c.post("/api/login",json={}).status_code,429)
            self.assertEqual(c.post("/api/forgot",json={}).status_code,422)
            clock.return_value=60
            self.assertEqual(c.post("/api/login",json={}).status_code,422)

    def test_calendar(self):
        rule=SimpleNamespace(frequency="monthly",start=date(2023,1,31))
        for year in (2023,2024):
            for month in range(1,13):
                from calendar import monthrange
                day=date(year,month,monthrange(year,month)[1])
                following_day=following(day,rule)
                self.assertEqual(dates(following_day,"monthly"),(day.replace(day=1),day))
        self.assertEqual(dates(date(2024,1,1),"weekly"),(date(2023,12,25),date(2023,12,31)))
        self.assertEqual(dates(date(2025,1,1),"daily"),(date(2024,12,31),date(2024,12,31)))
