import base64
import secrets
import unittest
from email.message import EmailMessage
from datetime import date
from app.gmail import received_bounds
from unittest.mock import patch
from urllib.parse import parse_qs, urlsplit

from app.gmail_sync import SCOPE, TOKEN, synchronize
from app.database import connect
from app.meta_receipts import SENDER, parse_receipt

WABA = "99999999999999999"


def sample(total="119.000", auth="pass"):
    mail = EmailMessage()
    mail["From"] = "WhatsApp Business Team <"+SENDER+">"
    mail["Subject"] = "Tu recibo de WhatsApp para el identificador de la cuenta "+WABA
    mail["Authentication-Results"] = "mx.google.com; dmarc="+auth+" header.from=business.whatsapp.com"
    mail.set_content("<div>Importe facturado</div><b>$"+total+"</b> Intervalo de fechas "
                     "1 dic. 2026, 12:00 a. m. - 10 dic. 2026, 11:59 p. m. "
                     "<p>Subtotal $100.000</p><p>VAT Amount: $19.000 (Tasa: 19%)</p>",subtype="html")
    return mail.as_bytes()


class ReceiptTests(unittest.TestCase):
    def test_santiago_dates(self):
        self.assertEqual(received_bounds(date(2026,12,1),None),(1796094000,1796180400))
        self.assertEqual(received_bounds(date(2026,12,1),date(2026,12,23)),(1796094000,1798081200))
        start,end=received_bounds(date(2026,9,6),None)
        self.assertEqual(end-start,23*3600)

    def test_html(self):
        w,_,start,end,sub,vat,total,issue = parse_receipt(sample(),0)
        self.assertEqual((w,str(start),str(end),sub,vat,total,issue),
                         (WABA,"2026-12-01","2026-12-10",100000,19000,119000,None))

    def test_auth_and_amount(self):
        self.assertIsNone(parse_receipt(sample(auth="fail"),0))
        self.assertIsNone(parse_receipt(sample().replace(SENDER.encode(),b"user@example.invalid"),0))
        self.assertEqual(parse_receipt(sample("404.605"),0)[-1],"FORMATO")


def verify_gmail(cfg,admin,other):
    assert cfg.env=="test"
    assert other.get("/api/gmail").status_code==403
    assert other.post("/api/gmail/sync").status_code==403
    store={}
    def protect(data,decrypt=False):
        if decrypt:
            return store[data]
        key=secrets.token_bytes(32)
        store[key]=data
        return key

    def google(client,url,**kwargs):
        if url==TOKEN:
            return dict(access_token="access",refresh_token="refresh",scope=SCOPE)
        if url.endswith("/profile"):
            return {"emailAddress":"test@example.invalid"}
        if url.endswith("/messages"):
            return {"messages":[{"id":"a"},{"id":"b"}]}
        return dict(raw=base64.urlsafe_b64encode(sample()).decode(),internalDate="1796094000000")

    base="/api/gmail"
    headers={"Origin":cfg.public_url,"Host":urlsplit(cfg.public_url).netloc}
    with patch("app.gmail_sync.crypt",side_effect=protect),patch("app.gmail.google",side_effect=google), \
            patch("app.gmail_sync.google",side_effect=google) as remote:
        assert admin.post(base+"/accounts",json=dict(system="SNW",waba=WABA,center=1)).is_success
        assert admin.put(base+"/client",json=dict(client_id="fake.apps.googleusercontent.com",
                         client_secret="secret-test")).is_success
        start=admin.post(base+"/start",headers=headers)
        assert start.is_success,start.text
        auth=start.json()["data"]
        params=parse_qs(urlsplit(auth).query)
        assert params["redirect_uri"]==[cfg.public_url+base+"/callback"]
        assert params["scope"]==[SCOPE] and params["code_challenge_method"]==["S256"]
        body=dict(code="sample",state=params["state"][0])
        assert admin.post(base+"/callback",headers=headers,json=dict(body,state="x"*48)).status_code==409
        assert admin.post(base+"/callback",headers=headers,json=body).is_success
        assert admin.post(base+"/callback",headers=headers,json=body).status_code==409
        assert admin.post(base+"/search",json={"start":"2026-12-02","end":"2026-12-01"}).status_code==422
        assert admin.post(base+"/search",json={"start":"2026-11-30"}).json()["data"]["added"]==0
        assert admin.post(base+"/search",json={"start":"2026-12-01"}).json()["data"]["added"]==1
        query=next(call.kwargs["params"]["q"] for call in reversed(remote.call_args_list)
                   if call.args[1].endswith("/messages"))
        assert "after:1796093999 before:1796180400" in query and "newer_than" not in query
        assert admin.get(base+"?start=2026-11-30").json()["data"]["receipts"]==[]
        assert admin.get(base+"?start=2026-11-30&end=2026-12-01").json()["data"]["pending"]==1
        assert synchronize(cfg)["added"]==0
        remote.reset_mock()
        assert synchronize(cfg) is None
        remote.assert_not_called()
        with connect(cfg) as db,db.cursor() as cur:
            cur.execute("SELECT TIMESTAMPDIFF(SECOND,last_sync,next_sync),refresh_token FROM gmail_settings")
            seconds,token=cur.fetchone()
            assert seconds==3600 and token!=b"refresh"
        assert admin.post(base+"/sync?history=true").json()["data"]["added"]==0
        result=admin.get(base)
        assert "secret-test" not in result.text and "refresh" not in result.text
        info=result.json()["data"]
        receipt=info["receipts"][0]
        assert info["pending"]==1 and receipt["clinic"]=="SMPT" and receipt["total"]==119000
        assert info["totals"]==dict(count=1,subtotal="100000",vat="19000",total="119000",invalid=0)
        assert admin.get(base+"?waba="+WABA+"&start=2026-12-01").json()["data"]["totals"]==info["totals"]
        empty=admin.get(base+"?waba=111111").json()["data"]
        assert not empty["receipts"] and empty["pending"]==0 and empty["totals"]["total"]=="0"
        assert admin.get(base+"?waba=invalid").status_code==422
        assert admin.get(base+"?offset=50").json()["data"]["totals"]==info["totals"]
        assert admin.post(base+"/review/"+str(receipt["id"])).is_success
        assert admin.get(base+"/alerts").json()["data"]["pending"]==0
        assert admin.delete(base).is_success
        assert admin.get(base).json()["data"]["mailbox"] is None
    print("OK Gmail simulado: OAuth, recibos, duplicados, permisos, intervalo de una hora y desconexión")
