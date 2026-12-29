import logging
import re
import unittest
from unittest.mock import patch
from urllib.parse import parse_qs, urlsplit

from fastapi.testclient import TestClient
from pydantic import SecretStr, ValidationError

from app.auth import send_link
from app.database import Settings
from app.main import create_app, redact_callback

ORIGIN = "https://snw.sermada.cl"
PREFIX = "/clinimetrics"


class PrefixTests(unittest.TestCase):
    def test_config(self):
        for value in ("/", "//snw", "/../snw", "/clinimetrics/", "/a?b", "/a#b", "/a%2fb", "https://host"):
            with self.assertRaises(ValidationError):
                Settings(root_path=value)
        with patch.dict("os.environ", CF_ROOT_PATH=PREFIX):
            self.assertEqual(Settings.from_env().root_path, PREFIX)

    def test_pages_and_transport(self):
        for prefix in ("", PREFIX):
            cfg = Settings(env="production", public_url=ORIGIN, root_path=prefix)
            client = TestClient(create_app(cfg), base_url=ORIGIN)
            for path in ("/", "/access", "/api/gmail/callback"):
                page = client.get(prefix + path)
                self.assertEqual(page.status_code, 200)
                self.assertIn('data-root="'+prefix+'"', page.text)
                self.assertNotIn("__CF_ROOT__", page.text)
                for asset in re.findall(r'(?:src|href)="(/[^"]+)"', page.text):
                    self.assertTrue(asset.startswith(prefix + "/"), asset)
                    self.assertEqual(client.get(asset).status_code, 200, asset)
            # El proxy real entrega el path sin prefijo.
            self.assertEqual(client.get("/modules/urls.js").status_code, 200)
            self.assertEqual(client.get(prefix + "/api/health").headers["cache-control"], "no-store")
            self.assertEqual(client.get("/api/health",headers={"host":"otro.invalid"}).status_code,403)
            self.assertEqual(client.post(prefix+"/api/login", headers={"origin": ORIGIN+PREFIX}).status_code,403)
            for i in range(5):
                self.assertEqual(client.post(prefix+"/api/forgot", json={}).status_code,422)
            self.assertEqual(client.post("/api/forgot", json={}).status_code,429)

    def test_links_and_logs(self):
        for prefix in ("", PREFIX):
            cfg=Settings(env="production", public_url=ORIGIN,root_path=prefix,smtp_password=SecretStr("fake"))
            with patch("app.auth.smtplib.SMTP") as smtp:
                for kind in ("invite","reset"):
                    send_link(cfg,"test@example.invalid",kind,"test-token")
                    mail=smtp.return_value.__enter__.return_value.send_message.call_args.args[0]
                    self.assertIn(ORIGIN+prefix+"/access#"+kind+"=test-token",mail.get_content())
            path=prefix+"/api/gmail/callback"
            record=logging.makeLogRecord({"args":("client","GET",path+"?code=private&state=x","1.1",200)})
            redact_callback(record)
            self.assertEqual(record.args[2],path)


def verify_prefix(cfg):
    """Solo con la base temporal. El cliente ASGI nunca contacta el dominio público."""
    assert cfg.env=="test" and cfg.db_name=="cf_test"
    for prefix in ("", PREFIX):
        local=cfg.model_copy(update={"public_url":ORIGIN,"root_path":prefix})
        api=prefix+"/api"
        client=TestClient(create_app(local),base_url=ORIGIN,headers={"origin":ORIGIN})
        client.cookies.set("snw_session", "example", path="/")
        assert client.get(api+"/me",headers={"X-Forwarded-User":"example"}).status_code==401
        assert "cf_session" not in client.cookies
        login=client.post(api+"/login",json={"email":"test@example.invalid","password":"SoloPrueba_1024"})
        assert login.is_success,login.text
        cookie=next(c for c in client.cookies.jar if c.name=="cf_session")
        assert cookie.path==prefix+"/" and cookie.secure
        assert client.get(api+"/me").is_success
        with client.websocket_connect(ORIGIN.replace("https:", "wss:")+api+"/centers/1/events", headers={"origin":ORIGIN}) as socket:
            assert "events" in socket.receive_json()
        def fake_google(http,url,**args):
            if url.endswith("/token"):
                assert args["data"]["redirect_uri"]==ORIGIN+api+"/gmail/callback"
                return dict(access_token="test",refresh_token="test",scope="https://www.googleapis.com/auth/gmail.readonly")
            assert url.endswith("/profile")
            return {"emailAddress":"test@example.invalid"}
        with patch("app.gmail_sync.crypt",side_effect=lambda raw,*args:raw),patch("app.gmail.google",side_effect=fake_google):
            assert client.put(api+"/gmail/client",json={"client_id":"test.apps.googleusercontent.com","client_secret":"fake-secret"}).is_success
            start=client.post(api+"/gmail/start")
            params=parse_qs(urlsplit(start.json()["data"]).query)
            assert params["redirect_uri"]==[ORIGIN+api+"/gmail/callback"]
            body={"code":"example","state":params["state"][0]}
            result=client.post(api+"/gmail/callback",json=body)
            assert result.is_success,result.text
            assert client.post(api+"/gmail/callback",json=body).status_code==409
            assert client.delete(api+"/gmail").is_success
        logout=client.post(api+"/logout")
        assert logout.is_success and "cf_session" not in client.cookies
        assert client.cookies.get("snw_session")=="example"
        assert client.get(api+"/me").status_code==401
    print("OK: sesiones, WSS y OAuth simulado con y sin prefijo")
