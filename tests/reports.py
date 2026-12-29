from io import BytesIO
from zipfile import ZipFile
from fastapi.testclient import TestClient
from app.main import create_app


def verify_reports(cfg):
    app=create_app(cfg)
    admin,editor=TestClient(app),TestClient(app)
    assert admin.post("/api/login",json=dict(email=cfg.admin_email,password="SoloPrueba_1024")).is_success
    assert editor.post("/api/login",json=dict(email="editor@example.invalid",password="Edicion_Prueba_123")).is_success
    url="/api/centers/1/reports?start=2024-01-31&end=2024-01-31&all_centers=true"
    report=admin.get(url).json()["data"]
    assert int(report["total"])==60000 and int(report["previous"])==0
    assert sum(int(v) for v in report["groups"]["categories"].values())==60000
    assert editor.get(url).json()["data"]["total"]=="24000"
    for fmt in ("xlsx","csv","pdf"):
        raw=editor.get(url+"&fmt="+fmt)
        assert raw.is_success,raw.text[:100]
        if fmt=="xlsx":
            with ZipFile(BytesIO(raw.content)) as book:
                strings=book.read("xl/sharedStrings.xml")
                assert b"Pagado" in strings
                assert b"SMPT" in strings and b"Prosalud" not in strings
                assert b"<v>24000</v>" in book.read("xl/worksheets/sheet1.xml")
        elif fmt=="pdf":
            assert raw.content.startswith(b"%PDF-") and b"%%EOF" in raw.content
        else:
            assert "SMPT" in raw.text and "Prosalud" not in raw.text
            assert ";Pagado;Por pagar;" in raw.text
            assert "Total CLP;$24.000" in raw.text
        assert editor.get(url.replace("/1/","/2/")+"&fmt="+fmt).status_code==403
    from unittest.mock import patch
    from app.reports import export
    from uuid import uuid4

    url=url.replace("2024-01-31","2023-01-31")
    payload=dict(center_id=1,effective_date="2023-01-31",operation_id=str(uuid4()),
                 category_id=1,channel_id=1,cut_amount="17",payable="0",description="Posterior al corte")
    assert editor.post("/api/movements",json=payload,headers={"X-CF-User":"0"}).status_code==401

    def during_export(data,fmt):
        assert editor.post("/api/movements",json=payload).is_success
        return export(data,fmt)

    with patch("app.reports.export",side_effect=during_export):
        cut=admin.get(url+"&fmt=csv")
        assert "Total CLP;$0" in cut.text and "Posterior al corte" not in cut.text
    assert admin.get(url).json()["data"]["total"]=="17"
    print("OK: estadísticas, corte por centro, Excel numérico, PDF y CSV")
