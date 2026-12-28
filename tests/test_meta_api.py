import secrets
from datetime import date, datetime
import unittest
from unittest.mock import patch

import httpx

from app.database import connect
from app.meta_api import consult,read_account
from app.snw import Delivery, ingest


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
    assert other.post("/api/meta/sync",json=dates).status_code==403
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
    cost=99.5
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
        start=int(request.url.params["start"])
        if request.url.params["granularity"]=="HALF_HOUR":
            points=[dict(start=start,cost=cost,volume=5),dict(start=start+1800,cost=1,volume=2)]
        else:
            points=[dict(start=start,cost=99.5,volume=10)]
        return httpx.Response(200,json={"data":[{"data_points":points}]})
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
        with connect(cfg) as db,db.cursor() as cur:
            cur.execute("SELECT COUNT(*) FROM movements")
            assert before==cur.fetchone()
        with patch("app.meta_api.datetime",wraps=datetime) as clock:
            clock.now.return_value=datetime(2023,3,13)
            assert consult(cfg) and consult(cfg) is None
        assert len(admin.get("/api/meta").json()["data"]["result"]["rows"])==6
        with connect(cfg) as db,db.cursor() as cur:
            cur.execute("SELECT access_token,TIMESTAMPDIFF(SECOND,last_sync,next_sync) FROM meta_api_settings")
            encrypted,seconds=cur.fetchone()
            assert protected[encrypted]==secret and seconds==3600
            cur.execute("SELECT COUNT(*) FROM movements")
            assert cur.fetchone()[0]==before[0]+5
        interval=dict(start="2023-03-12",end="2023-03-12")
        def sync_day():
            return admin.post("/api/meta/sync",json=interval).json()["data"]["rows"]
        assert sum(r.get("changes",{}).get(interval["start"])=="UNCHANGED" for r in sync_day())==5
        cost=200.5
        assert sum(r.get("changes",{}).get(interval["start"])=="UPDATED" for r in sync_day())==5
        movements=admin.get("/api/centers/1/movements?day=2023-03-12").json()["data"]
        assert len(movements)==2 and all(r["origin"]=="meta" and r["payable"]=="202" and
                                        r["cut_amount"]=="0" and r["version"]==2 for r in movements)
        item=Delivery(clinic="1",reference="same-day",revision=1,effective_date=interval["start"],
                      messages=1,unit_cost="10",currency="CLP",estimate="10",cut_amount="0",payable="10")
        actor_cfg=cfg.model_copy(update={"snw_actor":1})
        assert ingest(actor_cfg,item)["data"]["reason"]=="REVIEW_REQUIRED"
        earlier=item.model_copy(update={"reference":"snw-first","effective_date":date(2023,3,11)})
        assert ingest(actor_cfg,earlier)["data"]["status"]=="estimated"
        interval=dict(start="2023-03-11",end="2023-03-11")
        assert any(r.get("changes",{}).get(interval["start"])=="OVERLAP" for r in sync_day())
        assert admin.put("/api/centers/1/periods/2023-03-01",json=dict(state="closed",previous="open")).is_success
        assert sum(r.get("changes",{}).get(interval["start"])=="CLOSED" for r in sync_day())==2
        secret=secrets.token_urlsafe(40)
        rotated=admin.put("/api/meta",json=dict(values,token=secret,version=3))
        assert rotated.is_success and secret not in rotated.text
        assert admin.post("/api/meta/test",json=dates).is_success
        assert admin.put("/api/meta",json=dict(values,token="",enabled=False,clear_token=True,version=4)).is_success
        assert not admin.get("/api/meta").json()["data"]["has_token"]
        assert admin.post("/api/meta/test",json=dates).status_code==409
    print("OK Meta simulado: seis WABA, pruebas sin escritura, ciclo horario, actualización y protección ante duplicados SNW")
