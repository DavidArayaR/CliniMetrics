from concurrent.futures import ThreadPoolExecutor
from uuid import uuid4

import pymysql

from app.database import connect
from app.expenses import Conflict, Edit, Expense, save


def verify(cfg):
    with connect(cfg) as db, db.cursor() as cur:
        cur.execute("SELECT code FROM centers ORDER BY sort_order")
        assert [r[0] for r in cur] == ["SMPT","MVyS","CMS","Prosalud"]
        cur.execute("SELECT count(*) FROM catalog")
        assert cur.fetchone()[0] == 20
    from app.auth import bootstrap
    cfg.admin_name = "Test"
    cfg.admin_email = "test@example.invalid"
    actor = bootstrap(cfg,"SoloPrueba_1024")
    expense = Expense(operation_id=uuid4(), center_id=1, effective_date="2026-12-18",
                      category_id=1, channel_id=1, description="Prueba", cut_amount="0",
                      payable="24000", external_ref="REF-1")
    with ThreadPoolExecutor(2) as pool:
        a, b = pool.map(lambda _: save(cfg,actor,expense), range(2))
    assert a == b and a["version"] == 1
    edit = Edit(operation_id=uuid4(),center_id=1,version=1,field="payable",value="25000")
    assert save(cfg,actor,edit,a["id"])["version"] == 2
    try:
        save(cfg,actor,edit.model_copy(update={"operation_id":uuid4()}),a["id"])
        raise AssertionError("Se aceptó una versión antigua")
    except Conflict as e:
        assert str(e) == "STALE_VERSION"
    try:
        save(cfg,actor,expense.model_copy(update={"operation_id":uuid4()}))
        raise AssertionError("Referencia duplicada")
    except pymysql.IntegrityError as e:
        assert e.args[0] == 1062
    with connect(cfg) as db, db.cursor() as cur:
        cur.execute("SELECT version,confirmed FROM movements")
        assert cur.fetchall() == ((2,25000),)
        cur.execute("SELECT seq,field_name FROM changes ORDER BY seq")
        assert cur.fetchall() == ((1,"create"),(2,"payable"))
        cur.execute("SELECT COUNT(*) FROM operations")
        assert cur.fetchone()[0] == 2
    print("OK: catálogo, concurrencia, versiones, duplicados y auditoría")
    check_access(cfg,expense)


def check_access(cfg,expense):
    from unittest.mock import patch
    from fastapi.testclient import TestClient
    from app.main import create_app
    from starlette.websockets import WebSocketDisconnect

    api = create_app(cfg)
    admin, guest = TestClient(api), TestClient(api)
    credentials = dict(email="guest@example.invalid",password="Test_only_12345")
    assert admin.post("/api/login",json=dict(email=cfg.admin_email,password="SoloPrueba_1024")).status_code==200
    assert guest.get("/api/me").status_code==401
    from app.auth import send_link
    from pydantic import SecretStr
    with patch("app.auth.smtplib.SMTP") as transport:
        test_cfg = cfg.model_copy(update={"smtp_password":SecretStr("test-only")})
        send_link(test_cfg,credentials["email"],"invite","test-code")
        transport.assert_called_once_with(cfg.smtp_host,587,timeout=10)
        smtp = transport.return_value.__enter__.return_value
        smtp.starttls.assert_called_once()
        smtp.login.assert_called_once_with(cfg.smtp_user,"test-only")
        msg = smtp.send_message.call_args.args[0]
        assert msg["From"]==cfg.smtp_from and "/access#invite=test-code" in msg.get_content()
    with patch("app.auth.send_link") as mail:
        def invite(email):
            response=admin.post("/api/invitations",json=dict(email=email,role="viewer"))
            assert response.status_code==200,response.text
            return response.json()["data"]["id"],mail.call_args.args[-1]

        def accept(token):
            return guest.post("/api/accept",json=dict(token=token,name="Invitado",password=credentials["password"]))

        key,token=invite("expired@example.invalid")
        with connect(cfg) as db,db.cursor() as cur:
            cur.execute("UPDATE invitations SET expires_at=UTC_TIMESTAMP()-INTERVAL 1 SECOND WHERE id=%s",(key,))
            db.commit()
        assert accept(token).status_code==400
        key,token=invite("cancel@example.invalid")
        assert admin.post(f"/api/invitations/{key}/cancel").status_code==200
        assert accept(token).status_code==400
        key,token=invite(credentials["email"])
        team_url="/api/centers/1/team"
        team=admin.get(team_url).json()["data"]
        assert team["invitations"][0]["id"]==key and token not in str(team)
        assert admin.get("/api/centers/2/team").json()["data"]["invitations"][0]["id"]==key
        assert admin.post("/api/invitations",json=dict(email="legacy@example.invalid",role="viewer",centers=[1])).status_code==422
        assert admin.post(f"/api/invitations/{key}/resend").status_code==200
        assert accept(token).status_code==400
        token=mail.call_args.args[-1]
        assert accept(token).status_code==200
        assert accept(token).status_code==400
        assert guest.post("/api/login",json=credentials).status_code==200
        assert guest.get(team_url).status_code==403
        team=admin.get(team_url).json()["data"]
        assert len(team["members"])==2 and all(i["id"]!=key for i in team["invitations"])
        profile=guest.get("/api/me").json()["data"]
        assert profile["centers"]==[dict(id=i,code=c,role="viewer") for i,c in enumerate(["SMPT","MVyS","CMS","Prosalud"],1)]
        assert guest.post("/api/invitations",json=dict(email="other@example.invalid",role="admin")).status_code==403
        assert guest.get("/api/centers/1/movements").status_code==200
        assert guest.get("/api/centers/2/movements?export=true").status_code==200
        assert guest.post("/api/movements",json=expense.model_dump(mode="json")).status_code==403
        assert guest.post("/api/centers/1/catalog/categories",json=dict(name="X",code="X",color="#112233",sort_order=1,active=True)).status_code==403
        assert guest.get("/api/centers/2/catalog").status_code==200
        assert guest.post("/api/forgot",json=dict(email=credentials["email"])).status_code==200
        reset=dict(token=mail.call_args.args[-1],password="Reemplazo_test_123")
        assert guest.post("/api/reset",json=reset).status_code==200
        assert guest.post("/api/reset",json=reset).status_code==400
        assert guest.get("/api/me").status_code==401
        assert guest.post("/api/login",json=credentials).status_code==401
        credentials["password"]=reset["password"]
        assert guest.post("/api/login",json=credentials).status_code==200
        user=profile["id"]
        with connect(cfg) as db,db.cursor() as cur:
            cur.execute("""INSERT INTO cell_locks(movement_id,field_name,session_id,expires_at) SELECT 1,'description',id,UTC_TIMESTAMP()+INTERVAL 1 MINUTE
                           FROM sessions WHERE user_id=%s AND revoked_at IS NULL""",(user,))
            db.commit()
        with guest.websocket_connect("/api/centers/1/events",headers={"origin":cfg.public_url}) as ws:
            packet = ws.receive_json()
            assert len(packet["events"])==2 and packet["presence"]==[{"id":user,"name":"Invitado"}]
            assert admin.delete(f"/api/members/{user}").status_code==200
            try:
                ws.receive_json()
                raise AssertionError("Suscripción activa tras retirar acceso")
            except WebSocketDisconnect as e:
                assert e.code==1008
        assert guest.get("/api/centers/1/movements").status_code==401
        assert guest.post("/api/login",json=credentials).is_success
        assert guest.get("/api/me").json()["data"]["centers"]==[]
        assert guest.get("/api/centers/2/movements").status_code==403
        with connect(cfg) as db,db.cursor() as cur:
            cur.execute("SELECT COUNT(*) FROM cell_locks")
            assert cur.fetchone()[0]==0
        assert guest.get("/api/centers/1/history").status_code==403
        history=admin.get("/api/centers/1/history?actor=1&entity=movement&key=1").json()["data"]
        assert len(history)==2 and history[0]["reverses"]==history[1]["id"]
        assert history[0]["before"]=="24000" and history[0]["after"]=="25000"
        assert admin.get("/api/centers/1/history?start=2040-01-01T00:00").json()["data"]==[]
        with admin.websocket_connect("/api/centers/1/events?after="+str(history[1]["id"]),
                                     headers={"origin":cfg.public_url}) as ws:
            packet=ws.receive_json()
            assert packet["events"][0]["id"]==history[0]["id"]
        with connect(cfg) as db,db.cursor() as cur:
            for statement in ["DELETE FROM changes WHERE id=1","UPDATE changes SET reason='x' WHERE id=1"]:
                try:
                    cur.execute(statement)
                    raise AssertionError("Historial mutable")
                except pymysql.MySQLError as e:
                    assert e.args[0]==1644
        check_catalog(admin)
        assert admin.post("/api/logout").status_code==200
        assert admin.get("/api/me").status_code==401
    print("OK: invitaciones, sesiones, recuperación, permisos por centro y revocación en vivo")


def check_catalog(client):
    url = "/api/centers/1/catalog"
    def item(kind, **fields):
        payload = dict(name="Prueba "+kind,code="TEST",color="#123456",sort_order=8,active=True)
        payload.update(fields)
        response=client.post(url+"/"+kind,json=payload)
        assert response.status_code==200,response.text
        return response.json()["data"]["id"],payload
    clinic,values=item("centers")
    assert client.put(url+f"/centers/{clinic}",json=dict(values,active=False)).status_code==200
    assert clinic not in [c["id"] for c in client.get("/api/me").json()["data"]["centers"]]
    category,values=item("categories")
    channel,_=item("channels")
    sub,_=item("subcategories",category_id=category)
    link=dict(category_id=category,channel_id=channel,active=True)
    assert client.put(url+"/links",json=link).status_code==200
    entry=dict(operation_id=str(uuid4()),center_id=1,effective_date="2024-02-29",category_id=category,
               subcategory_id=sub,channel_id=channel,description="Ejemplo",cut_amount="900",payable="0")
    assert client.post("/api/movements",json=entry).status_code==200
    assert client.put(url+f"/categories/{category}",json=dict(values,name="Renombrada",sort_order=0)).status_code==200
    assert client.get(url).json()["data"]["categories"][0]["id"]==category
    rows=client.get("/api/centers/1/movements?day=2024-02-29").json()["data"]
    assert rows[0]["labels"]==["Prueba categories","Prueba channels","SMPT","Prueba subcategories"]
    assert client.put(url+"/links",json=dict(link,active=False)).status_code==200
    assert client.post("/api/movements",json=dict(entry,operation_id=str(uuid4()))).status_code==409
    assert client.post("/api/movements",json=dict(entry,operation_id=str(uuid4()),center_id=2)).status_code==409
    item_id=rows[0]["id"]
    def change_status(status,version,reason):
        return client.patch(f"/api/movements/{item_id}",json=dict(operation_id=str(uuid4()),
                            center_id=1,field="status",value=status,version=version,reason=reason))
    assert change_status("void",1,"").status_code==409
    assert change_status("void",1,"Duplicado").status_code==200
    assert not client.get("/api/centers/1/movements?day=2024-02-29").json()["data"]
    assert change_status("active",1,"Versión vieja").status_code==409
    assert change_status("active",2,"Verificado").status_code==200
    assert client.get("/api/centers/1/movements?day=2024-02-29").json()["data"][0]["version"]==3
    print("OK: centros, catálogo, asignación, clasificación histórica y desactivación")
