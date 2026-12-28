"""Configuración compartida. Las credenciales se protegen con DPAPI del usuario del servicio."""
import ctypes
import os
from urllib.parse import urlsplit
from pydantic import HttpUrl
from ctypes import wintypes
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, SecretStr
from .database import Settings, connect


class Blob(ctypes.Structure):
    _fields_ = [("size", wintypes.DWORD), ("data", ctypes.c_void_p)]


def dpapi(data, decrypt=False):
    if os.name != "nt":
        raise RuntimeError("Las credenciales de esta instalación requieren Windows DPAPI")
    buf = ctypes.create_string_buffer(data)
    source = Blob(len(data), ctypes.addressof(buf))
    dest = Blob()
    crypt = ctypes.windll.crypt32
    transform = crypt.CryptUnprotectData if decrypt else crypt.CryptProtectData
    if not transform(ctypes.byref(source), None, None, None, None, 1, ctypes.byref(dest)):
        raise RuntimeError("No se pudo acceder al secreto con la cuenta de Windows del servicio")
    try:
        return ctypes.string_at(dest.data, dest.size)
    finally:
        ctypes.windll.kernel32.LocalFree(ctypes.c_void_p(dest.data))


def protect(value):
    return dpapi(value.encode()) if value else None


class Preferences(BaseModel):
    model_config = ConfigDict(extra="forbid")
    theme: Literal["light", "dark", "system"]
    compact: bool


class Options(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    version: int = Field(ge=1)
    public_url: str | None = Field(default=None, max_length=512)
    smtp_host: str = Field(pattern=r"^[a-zA-Z0-9.-]+$", max_length=255)
    smtp_port: int = Field(ge=1, le=65535)
    smtp_from: str = Field(pattern=r"^[^@\s<>]+@[^@\s<>]+\.[^@\s<>]+$", max_length=254)
    smtp_user: str = Field(min_length=1, max_length=254, pattern=r"^[^\r\n]+$")
    reports_enabled: bool
    snw_actor: int | None = Field(default=None, gt=0, le=9007199254740991)
    smtp_password: SecretStr = Field(default=SecretStr(""), max_length=1024)
    snw_token: SecretStr = Field(default=SecretStr(""), max_length=1024)
    clear_password: bool = False
    clear_token: bool = False


def public_origin(value, env):
    value = value.strip()
    if any(c.isspace() or ord(c)<32 or c in "\\?#@%" for c in value):
        raise ValueError
    parts = urlsplit(value)
    if (parts.scheme not in ("http", "https") or not parts.hostname
            or parts.path not in ("", "/") or parts.port == 0 or parts.netloc.endswith(":")
            or (env == "production" and parts.scheme != "https")):
        raise ValueError
    origin = str(HttpUrl(value)).rstrip("/")
    if len(origin) > 512:
        raise ValueError
    return origin


def seed(cfg):
    """Importar una única vez la configuración anterior, sin sobrescribir la de MariaDB."""
    with connect(cfg) as db, db.cursor() as cur:
        cur.execute("SELECT id FROM app_settings WHERE id=1")
        if cur.fetchone():
            return
        legacy = Settings(**{k: os.environ["CF_"+k.upper()] for k in (
            "public_url","smtp_host","smtp_port","smtp_from","smtp_user","smtp_password",
            "reports_enabled","snw_actor","snw_token") if "CF_"+k.upper() in os.environ})
        cur.execute("""INSERT INTO app_settings
            (id,public_url,smtp_host,smtp_port,smtp_from,smtp_user,smtp_password,reports_enabled,snw_actor,snw_token)
            VALUES(1,%s,%s,%s,%s,%s,%s,%s,%s,%s) ON DUPLICATE KEY UPDATE id=id""",
            (legacy.public_url,legacy.smtp_host,legacy.smtp_port,legacy.smtp_from,legacy.smtp_user,
             protect(legacy.smtp_password.get_secret_value()),legacy.reports_enabled,legacy.snw_actor,
             protect(legacy.snw_token.get_secret_value())))
        db.commit()


def read(cur, lock=False):
    cur.execute("""SELECT version,public_url,smtp_host,smtp_port,smtp_from,smtp_user,
                   smtp_password,reports_enabled,snw_actor,snw_token FROM app_settings WHERE id=1"""
                + (" FOR UPDATE" if lock else ""))
    row = cur.fetchone()
    if not row:
        return None
    values = dict(zip([d[0] for d in cur.description], row))
    values["reports_enabled"] = bool(values["reports_enabled"])
    return values


def runtime(cfg):
    if not cfg.db_password.get_secret_value():
        return cfg
    with connect(cfg) as db, db.cursor() as cur:
        values = read(cur)
    if not values:
        return cfg
    values.pop("version")
    for key in ("smtp_password","snw_token"):
        raw = values[key]
        values[key] = SecretStr(dpapi(raw, True).decode() if raw else "")
    return cfg.model_copy(update=values)


if __name__ == "__main__":
    from .database import check_database
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument("--public-url")
    args = parser.parse_args()
    cfg = Settings.from_env()
    if not check_database(cfg):
        raise SystemExit("Esquema pendiente. Ejecuta iniciar.ps1 -Migrate con una cuenta de mantenimiento y vuelve a iniciar.")
    seed(cfg)
    if args.public_url:
        try:
            url = public_origin(args.public_url, cfg.env)
        except ValueError:
            parser.error("Se requiere el origen exacto, sin ruta ni credenciales y con HTTPS en producción")
        with connect(cfg) as db, db.cursor() as cur:
            cur.execute("UPDATE app_settings SET public_url=%s,version=version+1,updated_by=NULL WHERE id=1",(url,))
            db.commit()
    runtime(cfg)
