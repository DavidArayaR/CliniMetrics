from uuid import uuid4
from unittest.mock import patch
from pydantic import SecretStr
from fastapi.testclient import TestClient
from app.main import create_app
from app.budgets import send_alerts


def verify_budgets(cfg):
    app=create_app(cfg)
    admin,editor=TestClient(app),TestClient(app)
    assert admin.post("/api/login",json=dict(email=cfg.admin_email,password="SoloPrueba_1024")).is_success
    assert editor.post("/api/login",json=dict(email="editor@example.invalid",password="Edicion_Prueba_123")).is_success
    url="/api/centers/1/budgets"
    rule=dict(category=1,month="2022-01-01",span="month",levels=[75,90,100],amount="100",version=0,notify=True)
    def add(n):
        r=editor.post("/api/movements",json=dict(center_id=1,effective_date="2022-01-15",operation_id=str(uuid4()),
                 category_id=1,channel_id=1,cut_amount=str(n),payable="0",description="Prueba"))
        assert r.is_success,r.text
        return r.json()["data"]["id"]
    add(74)
    assert editor.put(url,json=rule).status_code==403
    for obj in [rule,dict(rule,span="year",amount="200",notify=False)]:
        res=admin.put(url,json=obj)
        assert res.is_success,res.text
    assert admin.put(url,json=rule).status_code==409
    def read():
        return admin.get(url+"?month=2022-01-01").json()["data"]["items"]
    assert read()[0]["alerts"]==[]
    key=add(1)
    assert read()[0]["alerts"]==[75]
    assert read()[1]["available"]=="125"
    for version,value in enumerate(["0","1","27"],1):
        r=editor.patch("/api/movements/"+str(key),json=dict(center_id=1,operation_id=str(uuid4()),
                    version=version,field="cut_amount",value=value))
        assert r.is_success,r.text
    assert read()[0]["alerts"]==[75,90,100] and read()[0]["available"]=="-1"
    with patch("app.schedules.smtplib.SMTP") as transport:
        assert not send_alerts(cfg)
        test=cfg.model_copy(update={"reports_enabled":True,"smtp_password":SecretStr("test-only")})
        assert list(send_alerts(test).values())==["sent"]*3
        assert not send_alerts(test)
        assert transport.return_value.__enter__.return_value.send_message.call_count==3
    print("OK: presupuestos, permisos, cruce y recruce, correo simulado único por umbral")
