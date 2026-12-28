import hashlib
import hmac
import json
from datetime import date
from typing import Literal

from fastapi import APIRouter, Request, HTTPException, Response
from pydantic import BaseModel, ConfigDict, Field, model_validator

from .auth import identity, ok
from .database import connect
from .expenses import require, Conflict
from .journal import record
from .periods import lock_period


class Split(BaseModel):
    model_config = ConfigDict(extra="forbid",str_strip_whitespace=True)
    cut_amount: str = Field(pattern=r"^(0|[1-9][0-9]{0,18})$")
    payable: str = Field(pattern=r"^(0|[1-9][0-9]{0,18})$")

    @property
    def total(self):
        return int(self.cut_amount)+int(self.payable)


class Delivery(Split):
    clinic: str = Field(min_length=1,max_length=120)
    reference: str = Field(min_length=1,max_length=180)
    revision: int = Field(gt=0,le=2**63-1)
    effective_date: date
    messages: int = Field(gt=0,le=2**31-1)
    unit_cost: str = Field(pattern=r"^[0-9]{1,14}(\.[0-9]{1,10})?$")
    currency: Literal["CLP"]
    estimate: str = Field(pattern=r"^(0|[1-9][0-9]{0,19})$")

    @model_validator(mode="after")
    def check_split(self):
        if self.total!=int(self.estimate):
            raise ValueError("Desglose incompatible")
        return self


class Invoice(Split):
    version: int = Field(gt=0)
    invoice: str = Field(min_length=1,max_length=160)


def ingest(cfg,item):
    raw=item.model_dump_json()
    digest=hashlib.sha256(raw.encode()).digest()
    period=item.effective_date.replace(day=1)
    actor=cfg.snw_actor
    with connect(cfg) as db,db.cursor() as cur:
        def defer(reason):
            cur.execute("""INSERT INTO inbound_snw(clinic_ref,external_ref,revision,payload,reason)
                           VALUES(%s,%s,%s,%s,%s) ON DUPLICATE KEY UPDATE reason=VALUES(reason)""",
                        (item.clinic,item.reference,item.revision,raw,reason))
            db.commit()
            return ok({"status":"pending","reason":reason})

        cur.execute("SELECT id,code FROM centers WHERE snw_ref=%s AND active FOR UPDATE",(item.clinic,))
        clinic=cur.fetchone()
        if not clinic:
            return defer("UNMAPPED")
        center,code=clinic
        require(cur,actor,center,("admin","editor"))
        cur.execute("""SELECT i.movement_id,i.revision,i.payload_hash,m.version,m.confirmed,m.estimate,m.effective_date
                       FROM integrations i JOIN movements m ON i.movement_id=m.id
                       WHERE i.source_name='snw' AND i.center_id=%s AND i.external_ref=%s FOR UPDATE""",
                    (center,item.reference))
        old=cur.fetchone()
        if old:
            if old[1]==item.revision and old[2]==digest:
                return ok({"status":"duplicate","id":old[0]})
            if item.revision<=old[1]:
                raise Conflict("STALE_SOURCE")
            if old[4] is not None or old[6]!=item.effective_date:
                return defer("REVIEW_REQUIRED")
        if lock_period(cur,center,period)=="closed":
            return defer("PERIOD_CLOSED")
        cur.execute("""SELECT m.id FROM movements m JOIN categories k ON k.id=m.category_id
                       WHERE m.center_id=%s AND m.effective_date=%s AND m.status='active'
                       AND m.origin='meta' AND k.snw_only LIMIT 1 FOR UPDATE""",(center,item.effective_date))
        if cur.fetchone():
            return defer("REVIEW_REQUIRED")
        cur.execute("""SELECT k.id,h.id,k.name,h.name FROM catalog a JOIN categories k ON k.id=a.category_id
                       JOIN channels h ON h.id=a.channel_id WHERE a.center_id=%s AND a.active AND k.active
                       AND h.active AND k.snw_only AND h.whatsapp_api""",(center,))
        pair=cur.fetchall()
        if len(pair)!=1:
            return defer("CATALOG")
        category,channel,category_name,channel_name=pair[0]
        if old:
            key=old[0]
            version=old[3]+1
            cur.execute("""UPDATE movements SET estimate=%s,cut_amount=%s,payable=%s,updated_by=%s,
                           version=version+1 WHERE id=%s""",(item.total,item.cut_amount,item.payable,actor,key))
        else:
            version=1
            cur.execute("""INSERT INTO movements(center_id,period_start,effective_date,category_id,channel_id,
                           cut_amount,payable,initial_estimate,estimate,origin,external_ref,description,created_by,updated_by)
                           VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,'snw',%s,'SNW (WhatsApp API)',%s,%s)""",
                        (center,period,item.effective_date,category,channel,item.cut_amount,item.payable,item.total,
                         item.total,item.reference,actor,actor))
            key=cur.lastrowid
        cur.execute("""INSERT INTO integrations(center_id,source_name,external_ref,payload_hash,movement_id,
                       status,revision,messages,unit_cost) VALUES (%s,'snw',%s,%s,%s,'estimated',%s,%s,%s)
                       ON DUPLICATE KEY UPDATE revision=VALUES(revision),messages=VALUES(messages),
                       unit_cost=VALUES(unit_cost),payload_hash=VALUES(payload_hash),synced_at=UTC_TIMESTAMP(6)""",
                    (center,item.reference,digest,key,item.revision,item.messages,item.unit_cost))
        record(cur,actor,center,"movement",key,"estimate" if old else "create",
               {"estimate":str(old[5])} if old else None,dict(json.loads(raw),labels=[category_name,channel_name,code]),
               version=version,source="snw",period=period)
        cur.execute("DELETE FROM inbound_snw WHERE clinic_ref=%s AND external_ref=%s AND revision<=%s",
                    (item.clinic,item.reference,item.revision))
        db.commit()
        return ok({"status":"estimated","id":key,"version":version})


def routes(cfg):
    router=APIRouter(prefix="/api")

    @router.options("/snw/deliveries", status_code=204)
    def delivery_options():
        # SNW comprueba la ruta sin enviar credenciales ni registrar gastos.
        return Response(status_code=204, headers={"Allow": "OPTIONS, POST"})

    @router.post("/snw/deliveries")
    def receive(payload:Delivery, request:Request):
        from .configuration import runtime
        current=runtime(cfg)
        secret=current.snw_token.get_secret_value()
        if not current.snw_actor or len(secret)<32:
            raise HTTPException(503)
        if not hmac.compare_digest(request.headers.get("authorization","").encode(),("Bearer "+secret).encode()):
            raise HTTPException(401)
        return ingest(current,payload)

    @router.get("/centers/{center}/snw")
    def details(center:int,request:Request):
        with connect(cfg) as db,db.cursor() as cur:
            require(cur,identity(cur,request)[0],center)
            cur.execute("""SELECT m.id,m.effective_date,i.external_ref,i.messages,i.unit_cost,m.initial_estimate,
                           m.estimate,m.confirmed,i.status,i.synced_at,m.version,i.invoice_ref
                           FROM movements m JOIN integrations i ON m.id=i.movement_id
                           WHERE m.center_id=%s AND i.source_name='snw' ORDER BY i.synced_at DESC""",(center,))
            return ok([dict(id=i,date=d,reference=ref,messages=n,unit=str(u),initial=str(first),
                            estimate=str(est),confirmed=str(real) if real is not None else None,status=s,
                            synced=ts.isoformat()+"Z",version=v,invoice=inv)
                       for i,d,ref,n,u,first,est,real,s,ts,v,inv in cur])

    @router.post("/centers/{center}/snw/{movement}/confirm")
    def confirm(center:int,movement:int,payload:Invoice,request:Request):
        with connect(cfg) as db,db.cursor() as cur:
            actor,_=identity(cur,request)
            require(cur,actor,center,("admin",))
            cur.execute("""SELECT period_start,version,estimate,confirmed FROM movements
                           WHERE id=%s AND center_id=%s AND origin='snw' AND status='active' FOR UPDATE""",
                        (movement,center))
            row=cur.fetchone()
            if not row or row[1]!=payload.version or row[3] is not None:
                raise Conflict("STALE_VERSION")
            if lock_period(cur,center,row[0])=="closed":
                raise Conflict("PERIOD_CLOSED")
            cur.execute("""UPDATE movements SET confirmed=%s,cut_amount=%s,payable=%s,
                           version=version+1,updated_by=%s WHERE id=%s""",
                        (payload.total,payload.cut_amount,payload.payable,actor,movement))
            cur.execute("UPDATE integrations SET status='confirmed',invoice_ref=%s WHERE movement_id=%s",
                        (payload.invoice,movement))
            record(cur,actor,center,"movement",movement,"confirm",{"estimate":str(row[2])},
                   dict(payload.model_dump(),confirmed=str(payload.total)),period=row[0],version=row[1]+1)
            db.commit()
            return ok(dict(difference=str(payload.total-int(row[2]))))
    return router
