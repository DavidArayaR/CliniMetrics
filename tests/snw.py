"""Compatibilidad de lectura tras retirar la conexión directa."""
from fastapi.testclient import TestClient

from app.main import create_app


def verify_snw(cfg):
    client = TestClient(create_app(cfg))
    assert client.post("/api/login",json={"email":cfg.admin_email,"password":"SoloPrueba_1024"}).is_success
    for method,path in [("POST","snw/deliveries"),("OPTIONS","snw/deliveries"),
                        ("GET","centers/1/snw"),("POST","centers/1/snw/1/confirm")]:
        assert client.request(method,"/api/"+path).status_code == 404
    print("OK: rutas directas de SNW retiradas")
