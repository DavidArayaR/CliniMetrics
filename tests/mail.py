from datetime import datetime,timezone
from unittest.mock import patch
from fastapi.testclient import TestClient
from pydantic import SecretStr
from app.main import create_app
from app.schedules import run_mail,SANTIAGO
from app.database import connect


def verify_mail(cfg):
    admin=TestClient(create_app(cfg))
    assert admin.post("/api/login",json=dict(email=cfg.admin_email,password="SoloPrueba_1024")).is_success
    base="/api/centers/1/schedules"
    rule=dict(name="Prueba",email="mail@example.invalid",frequency="daily",clock="08:00",fmt="xlsx")
    assert admin.post(base+"/preview",json=rule).is_success
    key=admin.post(base,json=rule).json()["data"]["id"]
    assert admin.put(f"{base}/{key}?active=true").is_success
    now=datetime(2024,2,1,8,0,tzinfo=SANTIAGO)
    with patch("app.schedules.smtplib.SMTP") as transport:
        assert run_mail(cfg,now)[key]=="disabled"
        test=cfg.model_copy(update={"reports_enabled":True,"smtp_password":SecretStr("test-only")})
        assert run_mail(test,now.replace(hour=7))[key]=="early"
        assert run_mail(test,now)[key]=="sent"
        assert run_mail(test,now)[key]=="sent"
        smtp=transport.return_value.__enter__.return_value
        smtp.send_message.assert_called_once()
        msg=smtp.send_message.call_args.args[0]
        assert msg["To"]==rule["email"] and "24000" in msg.get_body(("plain",)).get_content()
        assert next(msg.iter_attachments()).get_filename()=="gastos-2024-01-31.xlsx"
        smtp.send_message.side_effect=OSError("interrupted")
        assert run_mail(test,now.replace(day=2))[key]=="uncertain"
        assert run_mail(test,now.replace(day=2))[key]=="uncertain"
        assert smtp.send_message.call_count==2
        assert admin.put(f"{base}/{key}?active=false").is_success
        assert run_mail(test,now)=={}
        smtp.send_message.side_effect=None
        for date_utc,hour,clock in [((2024,4,7),2,"23:30"),((2024,9,8),4,"00:30")]:
            schedule=dict(rule,clock=clock,fmt="csv")
            key=admin.post(base,json=schedule).json()["data"]["id"]
            assert admin.put(f"{base}/{key}?active=true").is_success
            instant=datetime(*date_utc,hour,45,tzinfo=timezone.utc)
            count=smtp.send_message.call_count
            assert run_mail(test,instant)[key]=="sent"
            assert run_mail(test,instant.replace(hour=hour+1))[key]=="sent"
            assert smtp.send_message.call_count==count+1
            assert admin.put(f"{base}/{key}?active=false").is_success
    print("OK: SMTP simulado, adjunto, horario, pausa y prevención de envíos duplicados")
