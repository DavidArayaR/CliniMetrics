"""Ensayo en MySQL o MariaDB local aislado, con una base cf_test vacía."""
import argparse
import os
from getpass import getpass

from app.database import Settings, check_database, connect, migrate


def verify_mysql(cfg, engine="mysql"):
    if cfg.env != "test" or cfg.db_name != "cf_test" or cfg.db_host != "127.0.0.1" or cfg.db_port == 3306:
        raise SystemExit("Solo se permite cf_test en una instancia local de pruebas con puerto independiente.")
    with connect(cfg) as db, db.cursor() as cur:
        cur.execute("SELECT VERSION(), DATABASE()")
        version, name = cur.fetchone()
        if name != "cf_test" or ("mariadb" in version.lower()) != (engine == "mariadb"):
            raise SystemExit("El motor o el nombre de base no coincide con la prueba.")
        cur.execute("SHOW TABLES")
        if cur.fetchone():
            raise SystemExit("La base de pruebas debe estar vacía.")
        print(engine, version)
    migrate(cfg)
    migrate(cfg)
    if not check_database(cfg):
        raise RuntimeError("Migraciones pendientes")
    from tests.integration import verify
    from tests.collaboration import verify_collaboration
    from tests.snw import verify_snw
    from tests.recurring import verify_recurring
    from tests.reports import verify_reports
    from tests.mail import verify_mail
    from tests.budgets import verify_budgets
    from tests.imports import verify_imports
    for test in (verify, verify_collaboration, verify_snw, verify_recurring,
                 verify_reports, verify_mail, verify_budgets, verify_imports):
        test(cfg)
    from tests.configuration import verify_configuration
    verify_configuration(cfg)
    print("OK: migraciones y flujos de CliniMetrics", version)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--engine", choices=("mysql","mariadb"), default="mysql")
    parser.add_argument("--user", required=True)
    parser.add_argument("--port", type=int, default=3307)
    args = parser.parse_args()
    # app.main crea una aplicación al importarse. Aislarla del entorno de producción.
    for key in list(os.environ):
        if key.startswith("CF_"):
            del os.environ[key]
    verify_mysql(Settings(env="test", db_port=args.port, db_user=args.user,
                          db_password=getpass("Clave de la instancia de prueba: "), db_name="cf_test"),args.engine)
