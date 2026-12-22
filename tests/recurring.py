from datetime import date
from fastapi.testclient import TestClient
from app.main import create_app
from app.recurring import generate,distribute


def verify_recurring(cfg):
    admin=TestClient(create_app(cfg))
    assert admin.post("/api/login",json=dict(email=cfg.admin_email,password="SoloPrueba_1024")).is_success
    url="/api/centers/1/recurrences"
    rule=dict(description="Compartido",amount="60000",frequency="monthly",start="2024-01-31",
              category=1,channel=1,shares={"1":4000,"2":3000,"3":2000,"4":1000},bucket="payable")
    assert admin.post(url,json=dict(rule,shares={"1":9500})).status_code==422
    key=admin.post(url,json=rule).json()["data"]["id"]
    cutoff=date(2024,1,31)
    assert generate(cfg,key,cutoff)
    assert not generate(cfg,key,cutoff)
    rows=admin.get("/api/centers/1/summary?day=2024-01-31&all_centers=true").json()["data"]
    assert [r["due"] for r in rows["groups"]]==["24000","18000","12000","6000"],rows
    assert int(rows["confirmed"])==60000
    assert admin.get(url).json()["data"][0]["next"]=="2024-02-29"
    assert generate(cfg,key,date(2024,2,29))
    assert admin.get(url).json()["data"][0]["next"]=="2024-03-31"
    assert admin.post(url+f"/{key}/pause?version=3").is_success
    assert not generate(cfg,key,date(2024,3,31))
    assert distribute(1,{2:5000,1:5000})=={1:1,2:0}
    print("OK: reparto exacto, consolidado, pausa, día 31, febrero bisiesto y reintento")
