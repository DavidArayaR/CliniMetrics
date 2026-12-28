import secrets
import unittest
from unittest.mock import patch

import httpx

from app.database import connect
from app.meta_api import consult,read_account


class MetaTests(unittest.TestCase):
    def test_pages(self):
        def graph(request):
            self.assertEqual(request.url.host,"graph.facebook.com")
            if not request.url.path.endswith("pricing_analytics"):
                return httpx.Response(200,json={"id":"12345","currency":"CLP"})
            data = dict(data=[dict(data_points=[dict(cost=2.1,volume=2)])])
            if not request.url.params.get("after"):
                data["paging"] = dict(next="https://example.invalid",cursors=dict(after="page2"))
            return httpx.Response(200,json=data)
        with httpx.Client(base_url="https://graph.facebook.com/v27.0/",transport=httpx.MockTransport(graph)) as client:
            result=read_account(client,{"waba":"12345"},1,2)
            self.assertEqual((result["cost"],result["volume"]),("4.2",4))

    def test_safe_error(self):
        def graph(request):
            return httpx.Response(400,json={"error":{"code":190,"message":"private"}})
        with httpx.Client(base_url="https://graph.facebook.com/",transport=httpx.MockTransport(graph)) as client:
            self.assertEqual(read_account(client,{"waba":"12345"},1,2),{"waba":"12345","error":"TOKEN"})


def verify_meta(cfg,admin,other):
    assert cfg.env=="test"
    assert other.get("/api/meta").status_code==403
    dates=dict(start="2026-12-01",end="2026-12-15")
    assert other.post("/api/meta/test",json=dates).status_code==403
    secret=secrets.token_urlsafe(40)
    values=dict(version=1,token=secret,enabled=True,api_version="v27.0")
    assert admin.put("/api/meta",json=dict(values,api_version="https://example.invalid")).status_code==422
    assert admin.get("/api/meta").json()["data"]["has_token"] is False
    with connect(cfg) as db,db.cursor() as cur:
        cur.execute("SELECT COUNT(*) FROM movements")
        before=cur.fetchone()
        for i in range(5):
            cur.execute("INSERT INTO meta_accounts VALUES (%s,%s,%s)",(str(88888000000000001+i),1+i//2,"CRM" if i%2==0 else "SNW"))
        db.commit()
    transport=httpx.Client
    def fake(request):
        assert request.headers["authorization"]=="Bearer "+secret and secret not in str(request.url)
        assert request.url.host=="graph.facebook.com"
        _,version,waba,*rest=request.url.path.split("/")
        assert version=="v27.0" and len(waba)==17
        if waba.endswith("2"):
            return httpx.Response(403,json={"error":{"code":10}})
        if not rest:
            return httpx.Response(200,json=dict(id=waba,currency="CLP"))
        assert rest==["pricing_analytics"]
        assert request.url.params["metric_types"]=='["COST","VOLUME"]'
        return httpx.Response(200,json={"data":[{"data_points":[dict(cost=99.5,volume=10)]}]})
    def mock_client(**kwargs):
        return transport(**kwargs,transport=httpx.MockTransport(fake))
    protected={}
    def vault(value,decrypt=False):
        if decrypt:
            return protected[value]
        encrypted=secrets.token_bytes(32)
        protected[encrypted]=value
        return encrypted
    with patch("app.meta_api.vault",side_effect=vault), \
         patch("app.meta_api.httpx.Client",side_effect=mock_client):
        response=admin.put("/api/meta",json=values)
        assert response.is_success and secret not in response.text
        assert admin.put("/api/meta",json=values).status_code==409
        assert admin.put("/api/meta",json=dict(values,token="",version=2)).is_success
        assert admin.post("/api/meta/test",json=dict(dates,end="2027-01-05")).status_code==409
        result=admin.post("/api/meta/test",json=dates)
        assert secret not in result.text
        rows=result.json()["data"]["rows"]
        assert len(rows)==6 and sum(r.get("cost")=="99.5" for r in rows)==5
        assert sum(r.get("error")=="PERMISSION" for r in rows)==1
        assert admin.get("/api/meta").json()["data"]["last"] is None
        assert consult(cfg) and consult(cfg) is None
        assert len(admin.get("/api/meta").json()["data"]["result"]["rows"])==6
        with connect(cfg) as db,db.cursor() as cur:
            cur.execute("SELECT access_token,TIMESTAMPDIFF(SECOND,last_sync,next_sync) FROM meta_api_settings")
            encrypted,seconds=cur.fetchone()
            assert protected[encrypted]==secret and seconds==3600
            cur.execute("SELECT COUNT(*) FROM movements")
            assert before==cur.fetchone()
        secret=secrets.token_urlsafe(40)
        rotated=admin.put("/api/meta",json=dict(values,token=secret,version=3))
        assert rotated.is_success and secret not in rotated.text
        assert admin.post("/api/meta/test",json=dates).is_success
        assert admin.put("/api/meta",json=dict(values,token="",enabled=False,clear_token=True,version=4)).is_success
        assert not admin.get("/api/meta").json()["data"]["has_token"]
        assert admin.post("/api/meta/test",json=dates).status_code==409
    print("OK Meta simulado: seis WABA, permisos, errores independientes, ciclo horario sin crear movimientos")
