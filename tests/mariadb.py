import tempfile, subprocess, socket, time, secrets
from pathlib import Path
from app.database import Settings, migrate, check_database, pymysql
from app.main import create_app
from fastapi.testclient import TestClient
import os
bin = Path(os.getenv('CF_MYSQL_BIN', 'D:/XAMPP/mysql/bin'))
with tempfile.TemporaryDirectory() as tmp:
    data=Path(tmp)/'db'
    with socket.socket() as sock:
        sock.bind(('127.0.0.1',0))
        port=sock.getsockname()[1]
    pw=secrets.token_hex(16)
    subprocess.run([bin/'mysql_install_db.exe','--datadir='+str(data),'--password='+pw,'--port='+str(port)],check=True)
    proc=subprocess.Popen([bin/'mysqld.exe','--no-defaults','--datadir='+str(data),'--port='+str(port),'--bind-address=127.0.0.1','--console'],stderr=subprocess.PIPE)
    try:
        for i in range(80):
            if proc.poll()!=None: raise Exception(proc.stderr.read()[-700:])
            try:
                db=pymysql.connect(host='127.0.0.1',user='root',password=pw,port=port)
                break
            except pymysql.err.OperationalError:
                if i==79: raise
                time.sleep(.15)
        with db.cursor() as cur: cur.execute("CREATE DATABASE cf_test")
        cfg=Settings(env="test",db_port=port,db_user="root",db_password=pw,db_name="cf_test")
        migrate(cfg)
        migrate(cfg)
        assert check_database(cfg)
        from tests.startup import verify_startup
        verify_startup(cfg)
        assert TestClient(create_app(cfg)).get('/api/ready').status_code == 200
        from tests.integration import verify
        verify(cfg)
        from tests.collaboration import verify_collaboration
        verify_collaboration(cfg)
        from tests.snw import verify_snw
        verify_snw(cfg)
        from tests.recurring import verify_recurring
        verify_recurring(cfg)
        from tests.reports import verify_reports
        verify_reports(cfg)
        from tests.mail import verify_mail
        verify_mail(cfg)
        from tests.budgets import verify_budgets
        verify_budgets(cfg)
        from tests.imports import verify_imports
        verify_imports(cfg)
        from app.operations import inspect_status
        status=inspect_status(cfg)
        assert status["estado"]=="revisar" and status["entregas"]["uncertain"]==1
        assert status["snw_pendientes"] and not status["secuencias_inconsistentes"]
        assert status["eventos"]>100 and "@" not in str(status)
        print("OK: estado operativo, secuencias, SNW y correo incierto")
        if os.getenv("CF_UI_NODE"):
            import threading
            import uvicorn
            with socket.socket() as web:
                web.bind(("127.0.0.1",0))
                cfg.public_url = f"http://127.0.0.1:{web.getsockname()[1]}"
                server=uvicorn.Server(uvicorn.Config(create_app(cfg),log_level="error"))
                thread=threading.Thread(target=server.run,kwargs={"sockets":[web]},daemon=True)
                thread.start()
                try:
                    for _ in range(100):
                        if server.started: break
                        time.sleep(.05)
                    for script in ("tests/home.cjs","tests/live.cjs","tests/visual.cjs"):
                        if script=="tests/visual.cjs":
                            from tests.configuration import verify_configuration
                            verify_configuration(cfg)
                        subprocess.run([os.environ["CF_UI_NODE"],script],check=True,
                                   env={**os.environ,"CF_UI_TEST_URL":cfg.public_url,"CF_TEST_TOKEN":cfg.snw_token.get_secret_value()},timeout=150)
                finally:
                    server.should_exit=True
                    thread.join(5)
        else:
            from tests.configuration import verify_configuration
            verify_configuration(cfg)
        if os.getenv('CF_UI_NODE'):
            from tests.proxy import verify_proxy
            verify_proxy(cfg)
        from tests.restore import verify_restore
        verify_restore(cfg,bin)
        with db.cursor() as cur: cur.execute('SHUTDOWN')
        proc.wait(timeout=8)
    finally:
        if proc.poll() is None: proc.terminate();proc.wait()
