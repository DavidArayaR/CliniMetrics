import os
import socket
import subprocess
import sys
import tempfile
import time
from pathlib import Path
from urllib.request import build_opener, ProxyHandler
from app.database import ROOT


def free_port():
    with socket.socket() as sock:
        sock.bind(("127.0.0.1",0))
        return sock.getsockname()[1]


def stop(child):
    if child and child.poll() is None:
        child.terminate()
        child.wait(timeout=10)


def verify_proxy(cfg, prefix=""):
    assert cfg.env=="test" and cfg.db_name=="cf_test" and cfg.db_port!=3306
    apache=Path(os.getenv("CF_APACHE_ROOT","D:/XAMPP/apache"))
    port=free_port()
    backend=free_port()
    while backend==port:
        backend=free_port()
    url=f"https://127.0.0.1:{port}"
    env={k:v for k,v in os.environ.items() if not k.upper().startswith("CF_")}
    env.update(CF_ROOT_PATH=prefix,CF_ENV="production",CF_DB_HOST="127.0.0.1",CF_DB_PORT=str(cfg.db_port),
               CF_DB_NAME=cfg.db_name,CF_DB_USER=cfg.db_user,CF_DB_PASSWORD=cfg.db_password.get_secret_value())
    subprocess.run([sys.executable,"-m","app.configuration","--public-url",url],
                   env=env,cwd=ROOT,check=True)
    with tempfile.TemporaryDirectory(dir=ROOT/"tests") as tmp:
        folder=Path(tmp)
        subprocess.run([apache/"bin/openssl.exe","req","-x509","-newkey","rsa:2048","-nodes","-days","1",
                        "-config",apache/"conf/openssl.cnf","-subj","/CN=127.0.0.1","-addext","subjectAltName=IP:127.0.0.1",
                        "-keyout","test.key","-out","test.crt"],cwd=tmp,check=True,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE)
        modules=["authz_core","headers","proxy","proxy_http","ssl","socache_shmcb"]
        conf=folder/"httpd.conf"
        proxy=(ROOT/"deploy/proxy.conf.template").read_text(encoding="utf8").replace("BACKEND_PORT",str(backend))
        if prefix:
            proxy=proxy.replace('Pass "/"',f'Pass "{prefix}/"').replace('PassReverse "/"',f'PassReverse "{prefix}/"')
        conf.write_text(f'ServerRoot "{folder.as_posix()}"\n'+"".join(
            f'LoadModule {name}_module "{apache.as_posix()}/modules/mod_{name}.so"\n' for name in modules)+f"""
ServerName 127.0.0.1
Listen 127.0.0.1:{port}
PidFile test.pid
ErrorLog error.log
DocumentRoot "{folder.as_posix()}/empty"
<Directory />
  Require all denied
</Directory>
<VirtualHost 127.0.0.1:{port}>
  SSLEngine on
  SSLCertificateFile test.crt
  SSLCertificateKeyFile test.key
  {proxy}
</VirtualHost>
""",encoding="utf8")
        (folder/"empty").mkdir()
        def start():
            p=subprocess.Popen([sys.executable,"-m","uvicorn","app.main:app","--host","127.0.0.1","--port",str(backend),
                                "--forwarded-allow-ips","127.0.0.1","--log-level","error"],env=env,cwd=ROOT)
            opener=build_opener(ProxyHandler({}))
            for _ in range(120):
                if p.poll() is not None:
                    raise RuntimeError("El servidor temporal no arrancó")
                try:
                    # Se rechaza la conexión HTTP directa aunque Uvicorn ya esté disponible.
                    from urllib.error import HTTPError
                    opener.open(f"http://127.0.0.1:{backend}/api/health",timeout=1)
                except HTTPError as e:
                    if e.code==403:
                        return p
                except OSError:
                    pass
                time.sleep(.1)
            stop(p)
            raise RuntimeError("El servidor temporal no rechazó HTTP")
        server=proxy_server=browser=None
        try:
            server=start()
            proxy_server=subprocess.Popen([apache/"bin/httpd.exe","-X","-d",folder.as_posix(),"-f","httpd.conf"],cwd=tmp)
            for _ in range(80):
                if proxy_server.poll() is not None:
                    log=folder/"error.log"
                    raise RuntimeError(log.read_text(errors="replace")[-600:] if log.exists() else "Fallo de Apache")
                with socket.socket() as sock:
                    if sock.connect_ex(("127.0.0.1",port))==0:
                        break
                time.sleep(.1)
            browser=subprocess.Popen([os.environ["CF_UI_NODE"],ROOT/"tests/proxy.cjs",url+prefix,tmp],cwd=ROOT)
            restarted=False
            end=time.monotonic()+75
            while browser.poll() is None and time.monotonic()<end:
                if not restarted and (folder/"restart").exists():
                    stop(server)
                    time.sleep(2)
                    server=start()
                    restarted=True
                time.sleep(.1)
            assert browser.poll()==0 and restarted
        finally:
            for child in (browser,proxy_server,server):
                stop(child)
