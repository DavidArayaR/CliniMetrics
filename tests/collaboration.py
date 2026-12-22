from uuid import uuid4
from fastapi.testclient import TestClient
from app.main import create_app
from app.database import connect
from app.auth import password_hash


def verify_collaboration(cfg):
    account = dict(email="editor@example.invalid",password="Edicion_Prueba_123")
    with connect(cfg) as db, db.cursor() as cur:
        cur.execute("INSERT INTO users(name,email,password_hash) VALUES ('Editor',%s,%s)",
                    (account["email"],password_hash(account["password"])))
        cur.execute("INSERT INTO memberships SELECT %s,1,id FROM roles WHERE code='editor'",(cur.lastrowid,))
        db.commit()
    app=create_app(cfg)
    a,b=TestClient(app),TestClient(app)
    assert a.post("/api/login",json=dict(email=cfg.admin_email,password="SoloPrueba_1024")).is_success
    assert b.post("/api/login",json=account).is_success
    base="/api/centers/1/"
    ids=[]
    for i in range(50):
        r=a.post("/api/movements",json=dict(center_id=1,effective_date="2025-01-15",operation_id=str(uuid4()),
                 category_id=1,channel_id=1,cut_amount="1",payable="0",description=str(i)))
        assert r.is_success,r.text
        ids.append(r.json()["data"]["id"])

    def cell(i,field,value,version=1):
        return dict(center_id=1,operation_id=str(uuid4()),movement_id=i,field=field,value=value,version=version)
    def batch(client,items):
        return client.post(base+"batch",json=dict(cells=items))

    lock=base+"locks/"+str(ids[-1])
    lease=dict(field="payable",lease=str(uuid4()))
    assert a.post(lock,json=lease).is_success
    assert b.post(lock,json=dict(lease,lease=str(uuid4()))).status_code==409
    cells=[cell(i,k,"20") for i in ids for k in ("cut_amount","payable")]
    failed=batch(b,cells)
    assert failed.status_code==409 and failed.json()["error"]["index"]==99,failed.text
    day=base+"movements?day=2025-01-15"
    assert all(row["cut_amount"]=="1" for row in a.get(day).json()["data"])
    with connect(cfg) as db,db.cursor() as cur:
        cur.execute("UPDATE cell_locks SET expires_at=UTC_TIMESTAMP()-INTERVAL 1 SECOND WHERE movement_id=%s",(ids[-1],))
        db.commit()
    first=batch(b,cells)
    assert first.is_success,first.text
    assert batch(b,cells).json()==first.json()
    assert all(row["version"]==3 and row["payable"]=="20" for row in a.get(day).json()["data"])
    assert batch(a,[cell(ids[0],"cut_amount","26",3)]).is_success
    assert batch(b,[cell(ids[0],"payable","42",3)]).is_success
    assert batch(a,[cell(ids[0],"cut_amount","9",3)]).json()["error"]["current"]=="26"
    note=base+"days/2025-01-15"
    data=dict(version=0,operation_id=str(uuid4()),body="Cierre del día")
    assert a.put(note,json=data).is_success
    assert a.put(note,json=data).json()["data"]["version"]==1
    assert b.put(note,json=dict(data,operation_id=str(uuid4()))).status_code==409
    assert b.get(note).json()["data"]["body"]==data["body"]
    assert b.get("/api/centers/2/days/2025-01-15").status_code==403
    assert b.get(base+"summary?day=2024-02-29&mode=month").json()["data"]["calendar_days"]==29
    annual=b.get(base+"summary?day=2025-01-15&mode=year").json()["data"]
    assert annual["days"]==1 and int(annual["confirmed"])==2028,annual
    assert sum(int(g["cut"])+int(g["due"]) for g in annual["groups"])==2028
    print("OK: 100 celdas, bloqueo, expiración, rollback, reintento, versiones compatibles y notas")

    month=base+"periods/2025-01-01"
    close=dict(previous="open",state="closed",reason="Prueba")
    assert b.put(month,json=close).status_code==403
    assert a.put(month,json=close).is_success
    assert batch(b,[cell(ids[0],"payable","99",5)]).json()["error"]["code"]=="PERIOD_CLOSED"
    assert a.put(note,json=dict(data,version=1,operation_id=str(uuid4()))).status_code==409
    reopen=dict(previous="closed",state="reopened")
    assert a.put(month,json=reopen).status_code==409
    assert a.put(month,json=dict(reopen,reason="Corrección")).is_success
    item=ids[-2]
    move=dict(target=2,day="2025-02-14",reason="Traslado",operation_id=str(uuid4()),version=3)
    path=base+"move/"+str(item)
    assert b.post(path,json=move).status_code==403
    assert a.post(path,json=move).is_success
    assert a.post(path,json=move).json()["data"]["version"]==4
    totals=a.get(base+"summary?day=2025-01-15&mode=year&all_centers=true").json()["data"]
    assert int(totals["confirmed"])==2028
    assert len(a.get(day).json()["data"])==49
    assert a.get("/api/centers/2/movements?day=2025-02-14").json()["data"][0]["id"]==item
    assert a.post("/api/centers/2/move/"+str(item),json=dict(move,target=1,version=4,day="2025-01-15",operation_id=str(uuid4()))).is_success
    cursor=a.get(base+"history?limit=1").json()["data"][0]["id"]
    change=cell(ids[1],"cut_amount","801",3)
    assert batch(b,[change]).is_success
    restarted=TestClient(create_app(cfg))
    restarted.cookies.update(a.cookies)
    with restarted.websocket_connect(base+"events?after="+str(cursor),headers={"origin":cfg.public_url}) as ws:
        packet=ws.receive_json()
        assert packet["events"][0]["entity_id"]==ids[1]
    print("OK: cierre y reapertura, permisos, traslado entre centros y meses sin duplicación")
