import os
import secrets
import subprocess
import sys
from unittest.mock import patch

from app.database import check_database, connect, migrate, migrations, Settings
from app.configuration import runtime


def verify_startup(cfg):
    assert cfg.env=="test" and cfg.db_name=="cf_test" and cfg.db_port!=3306
    password=secrets.token_hex(24)
    with connect(cfg) as db, db.cursor() as cur:
        cur.execute("CREATE DATABASE cf_startup")
        cur.execute("CREATE USER 'cf_web'@'localhost' IDENTIFIED BY %s",(password,))
        cur.execute("GRANT SELECT, INSERT, UPDATE, DELETE ON cf_startup.* TO 'cf_web'@'localhost'")
    admin=cfg.model_copy(update={"db_name":"cf_startup"})
    web=Settings(env="test",db_port=cfg.db_port,db_name="cf_startup",db_user="cf_web",db_password=password)
    env={k:v for k,v in os.environ.items() if not k.upper().startswith("CF_")}
    env.update(CF_ENV="test",CF_DB_PORT=str(web.db_port),CF_DB_NAME=web.db_name,
               CF_DB_USER=web.db_user,CF_DB_PASSWORD=password,CF_SMTP_HOST="test.invalid")
    def startup():
        return subprocess.run([sys.executable,"-m","app.configuration"],env=env,capture_output=True,timeout=20)
    assert not check_database(web)
    with patch("app.database.migrations",return_value=[p for p in migrations() if p.name<"011"]):
        migrate(admin)
    before=startup()
    assert before.returncode!=0 and b"-Migrate" in before.stderr and b"Traceback" not in before.stderr
    with connect(admin) as db,db.cursor() as cur:
        cur.execute("""INSERT INTO users(name,email,password_hash,active) VALUES
          ('Mixed','mixed@example.invalid','test',1),('Revoked','revoked@example.invalid','test',1),
          ('Inactive','inactive@example.invalid','test',0),('Editor','editor@example.invalid','test',1)""")
        cur.execute("""INSERT INTO memberships VALUES (1,1,1),(1,2,2),(1,3,3),(3,1,2),(4,1,2)""")
        db.commit()
    migrate(admin)
    with connect(admin) as db,db.cursor() as cur:
        cur.execute("SELECT user_id,center_id,role_id FROM memberships ORDER BY user_id,center_id")
        assert cur.fetchall()==((1,1,1),(1,2,2),(1,3,3),(1,4,3),(3,1,2),
                                (4,1,2),(4,2,2),(4,3,2),(4,4,2))
    assert check_database(web)
    assert startup().returncode==0 and runtime(web).smtp_host=="test.invalid"
    env["CF_SMTP_HOST"]="ignored.invalid"
    assert startup().returncode==0 and runtime(web).smtp_host=="test.invalid"
    from app.main import create_app
    from app.auth import password_hash
    from fastapi.testclient import TestClient
    client=TestClient(create_app(runtime(web)))
    assert client.get("/api/ready").status_code==200
    with connect(admin) as db,db.cursor() as cur:
        cur.execute("INSERT INTO users(name,email,password_hash) VALUES ('Admin','admin@example.invalid',%s)",
                    (password_hash(password),))
        owner=cur.lastrowid
        cur.execute("INSERT INTO memberships SELECT %s,id,1 FROM centers",(owner,))
        db.commit()
    assert client.post("/api/login",json=dict(email="admin@example.invalid",password=password)).is_success
    with patch("app.auth.send_link") as mail:
        assert client.post("/api/invitations",json=dict(email="new@example.invalid",role="editor")).is_success
        token=mail.call_args.args[-1]
    created=client.post("/api/centers/1/catalog/centers",json=dict(
        name="Nueva",code="NEW",color="#123456",sort_order=9,active=True))
    assert created.is_success,created.text
    center=created.json()["data"]["id"]
    with connect(admin) as db,db.cursor() as cur:
        cur.execute("SELECT user_id,role_id FROM memberships WHERE center_id=%s ORDER BY user_id",(center,))
        assert cur.fetchall()==((1,3),(4,2),(owner,1))
    assert client.post("/api/accept",json=dict(token=token,name="Test",password=password)).is_success
    team=client.get("/api/team").json()["data"]
    assert len(team["members"])==len({u["id"] for u in team["members"]})
    mixed=next(u for u in team["members"] if u["id"]==1)
    assert mixed["role"]=="mixed" and len(mixed["clinic_roles"])==5
    assert any(u["email"]=="new@example.invalid" and u["role"]=="editor" for u in team["members"])
    print("OK: inicio sin CREATE, mantenimiento separado y configuración persistente")
