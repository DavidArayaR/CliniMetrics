import os
import secrets
from starlette.websockets import WebSocketDisconnect
from unittest.mock import patch
from fastapi.testclient import TestClient
from app.main import create_app
from app.configuration import seed, runtime
from app.secrets import crypt
from app.database import Settings, connect


def verify_configuration(cfg):
    assert cfg.env == "test" and cfg.db_name == "cf_test"
    with patch.dict(os.environ, {"CF_SMTP_HOST":"smtp.example.invalid","CF_PUBLIC_URL":cfg.public_url},clear=True):
        seed(cfg)
    admin = TestClient(create_app(cfg))
    other = TestClient(create_app(cfg))
    for client,email,pwd in [(admin,"test","SoloPrueba_1024"),(other,"editor","Edicion_Prueba_123")]:
        assert client.post("/api/login",json=dict(email=email+"@example.invalid",password=pwd)).is_success
    assert other.get("/api/settings").status_code==403
    from tests.test_root_path import verify_prefix
    verify_prefix(cfg)
    from tests.test_gmail import verify_gmail
    verify_gmail(cfg,admin,other)
    from tests.test_meta_api import verify_meta
    verify_meta(cfg,admin,other)
    prefs = dict(theme="dark",compact=True)
    assert other.put("/api/me/preferences",json=prefs).is_success
    assert other.get("/api/me").json()["data"]["preferences"]==prefs
    assert admin.get("/api/me").json()["data"]["preferences"]!=prefs
    assert other.put("/api/me/preferences",json=dict(prefs,user_id=1)).status_code==422
    settings = admin.get("/api/settings").json()["data"]
    assert settings["smtp_host"]=="smtp.example.invalid"
    assert settings["public_url"]==cfg.public_url
    assert "snw_actor" not in settings and "has_token" not in settings
    del settings["has_password"]
    assert admin.put("/api/settings",json=dict(settings,snw_token="obsolete")).status_code==422
    assert other.put("/api/settings",json=settings).status_code==403
    secret=secrets.token_hex(24)
    try:
        assert crypt(crypt(b"test"),True)==b"test"
        protection=crypt
        print("OK: cifrado del servicio")
    except RuntimeError:
        store={}
        def protection(value,decrypt=False):
            if decrypt:
                return store[value]
            key=secrets.token_bytes(32)
            store[key]=value
            return key
        print("Cifrado no disponible en esta cuenta de pruebas. Protector simulado.")
    with patch("app.configuration.crypt",side_effect=protection):
        for invalid in ("", "https://example.invalid/access","https://user@example.invalid",
                        "https://example.invalid:99999","https://example.invalid?a=1"):
            assert admin.put("/api/settings",json=dict(settings,public_url=invalid)).status_code==409
        changed=dict(settings,smtp_password=secret,reports_enabled=True,
                     public_url="https://FINANZAS.example.invalid:443/")
        response=admin.put("/api/settings",json=changed)
        assert response.is_success and secret not in response.text,response.status_code
        assert response.json()["data"]["public_url"]=="https://finanzas.example.invalid"
        with admin.websocket_connect("/api/centers/1/events",headers={"origin":"https://finanzas.example.invalid"}) as ws:
            assert "events" in ws.receive_json()
        try:
            with admin.websocket_connect("/api/centers/1/events",headers={"origin":"https://otro.example.invalid"}):
                raise AssertionError("Se aceptó un origen ajeno")
        except WebSocketDisconnect as exc:
            assert exc.code==1008
        from app.auth import send_link
        with patch("app.auth.smtplib.SMTP") as smtp:
            for kind in ("invite","reset"):
                send_link(cfg,"test@example.invalid",kind,"test-token")
                message=smtp.return_value.__enter__.return_value.send_message.call_args.args[0]
                assert f"https://finanzas.example.invalid/access#{kind}=test-token" in message.get_content()
        assert admin.put("/api/settings",json=settings).status_code==409
        assert secret not in admin.get("/api/settings").text
        with connect(cfg) as db,db.cursor() as cur:
            cur.execute("SELECT smtp_password,snw_token FROM app_settings")
            password,legacy=cur.fetchone()
            assert secret.encode() not in password and legacy is None
        with patch.dict(os.environ, {"CF_SMTP_HOST":"ignored.invalid"},clear=True):
            seed(cfg)
            assert Settings.from_env().smtp_host!="ignored.invalid"
        loaded=runtime(cfg)
        assert loaded.smtp_host=="smtp.example.invalid" and loaded.reports_enabled
        assert loaded.smtp_password.get_secret_value()==secret
        settings["version"]+=1
        assert admin.put("/api/settings",json=dict(settings,smtp_host="other.invalid")).status_code==409
        assert admin.put("/api/settings",json=dict(settings,clear_password=True)).is_success
        assert not runtime(cfg).smtp_password.get_secret_value()
    print("OK: preferencias por usuario, permisos, configuración compartida y persistencia")
