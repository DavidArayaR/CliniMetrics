from fastapi.testclient import TestClient
from app.main import create_app
from pydantic import SecretStr
import secrets


def verify_snw(cfg):
    token=secrets.token_urlsafe(32)
    cfg.snw_token=SecretStr(token)
    cfg.snw_actor=1
    client=TestClient(create_app(cfg))
    base="/api/snw/deliveries"
    payload=dict(clinic="1",reference="campaign.demo",revision=1,effective_date="2026-01-14",
                 messages=100,unit_cost="180.00",currency="CLP",estimate="18000",cut_amount="0",payable="18000")
    assert client.post(base,json=payload).status_code==401
    headers={"authorization":"Bearer "+token}
    def send(**updates):
        return client.post(base,json=dict(payload,**updates),headers=headers)
    assert send(phone="rejected").status_code==422
    assert send(clinic="unmapped").json()["data"]["reason"]=="UNMAPPED"
    first=send()
    assert first.is_success,first.text
    key=first.json()["data"]["id"]
    assert send().json()["data"]["status"]=="duplicate"
    assert send(clinic="3").json()["data"]["id"]!=key
    assert send(clinic="2",reference="VS").is_success
    assert client.post("/api/login",json={"email":cfg.admin_email,"password":"SoloPrueba_1024"}).is_success
    url="/api/centers/1/"
    assert client.get(url+"summary?day=2026-01-14").json()["data"]["estimated"]=="18000"
    resp=client.post(url+f"snw/{key}/confirm",json=dict(version=1,invoice="INV-test",cut_amount="17500",payable="0"))
    assert resp.json()["data"]["difference"]=="-500"
    assert send(revision=2).json()["data"]["reason"]=="REVIEW_REQUIRED"
    assert client.get(url+"summary?day=2026-01-14").json()["data"]["confirmed"]=="17500"
    assert client.get(url+"snw").json()["data"][0]["initial"]=="18000"
    assert client.get(url+"summary?day=2026-01-14&category=3").json()["data"]["confirmed"]=="0"
    print("OK: SNW simulado, aislamiento, referencias, conciliación y pendientes")
