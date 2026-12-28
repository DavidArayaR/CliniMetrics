from uuid import uuid4
from fastapi.testclient import TestClient
from app.main import create_app


def verify_imports(cfg):
    app=create_app(cfg)
    a,b=TestClient(app),TestClient(app)
    assert a.post("/api/login",json=dict(email=cfg.admin_email,password="SoloPrueba_1024")).is_success
    assert b.post("/api/login",json=dict(email="editor@example.invalid",password="Edicion_Prueba_123")).is_success
    base="/api/centers/1/"
    url=base+"imports"
    day=base+"movements?day=2021-01-01"
    content="fecha;categoria;canal;importe;por_pagar;descripcion\n2021-01-01;1;1;500;0;A\n2021-01-01;1;1;0;700;B"
    data=dict(text=content,mapping={"corte":"importe"})
    def preview(body):
        r=a.post(url+"/preview",json=body)
        assert r.is_success,r.text
        return r.json()["data"]
    assert b.post(url+"/preview",json=data).status_code==403
    assert not preview(dict(text=content))["token"]
    for heading in ("pagado","corte"):
        assert preview(dict(text=content.replace("importe",heading)))["token"]
    assert not preview(dict(data,text=content+"\n2021-01-01;1;1;500;0;A"))["token"]
    token=preview(data)["token"]
    assert token and not b.get(day).json()["data"]
    assert a.post(url+"/confirm",json=dict(data,token=token,text=content.replace("500","501"))).status_code==409
    period=base+"periods/2021-01-01"
    assert a.put(period,json=dict(previous="open",state="closed",reason="Control")).is_success
    assert not preview(data)["token"]
    assert a.post(url+"/confirm",json=dict(data,token=token)).status_code==409
    assert a.put(period,json=dict(previous="closed",state="reopened",reason="Prueba")).is_success
    assert a.post(url+"/confirm",json=dict(data,token=token)).status_code==409
    payload=dict(data,token=preview(data)["token"])
    result=a.post(url+"/confirm",json=payload)
    assert result.is_success,result.text
    key=result.json()["data"]
    assert a.post(url+"/confirm",json=payload).json()["data"]==key
    rows=b.get(day).json()["data"]
    assert len(rows)==2 and all(r["origin"]=="import" for r in rows)
    assert not preview(data)["token"]
    first=str(rows[0]["id"])
    assert b.patch("/api/movements/"+first,json=dict(operation_id=str(uuid4()),center_id=1,
            field="cut_amount",version=1,value="123")).is_success
    lock=base+"locks/"+str(rows[1]["id"])
    lease=dict(field="payable",lease=str(uuid4()))
    assert b.post(lock,json=lease).is_success
    assert "Edición activa" in str(preview(data))
    reverse=url+f"/{key}/reverse"
    assert a.post(reverse,json=dict(reason="Prueba")).status_code==409
    assert b.post(lock,json=dict(lease,release=True)).is_success
    for _ in range(2):
        result=a.post(reverse,json=dict(reason="Prueba"))
        assert result.json()["data"]==1,result.text
    kept=b.get(day).json()["data"]
    assert len(kept)==1 and kept[0]["cut_amount"]=="123"
    assert a.get(url).json()["data"][0]["reversed"]
    print("OK: CSV, mapeo, duplicados, cierre, versiones, bloqueo y reversión con correcciones")
