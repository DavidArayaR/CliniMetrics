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
    migrate(admin)
    assert check_database(web)
    assert startup().returncode==0 and runtime(web).smtp_host=="test.invalid"
    env["CF_SMTP_HOST"]="ignored.invalid"
    assert startup().returncode==0 and runtime(web).smtp_host=="test.invalid"
    from app.main import create_app
    from fastapi.testclient import TestClient
    assert TestClient(create_app(runtime(web))).get("/api/ready").status_code==200
    print("OK: inicio sin CREATE, mantenimiento separado y configuración persistente")
