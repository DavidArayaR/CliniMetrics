import os
import subprocess

from app.database import connect,check_database


def verify_restore(cfg,tools):
    assert cfg.env=="test" and cfg.db_name=="cf_test" and cfg.db_port!=3306
    args=["--no-defaults","--host=127.0.0.1",f"--port={cfg.db_port}","--user=root","--default-character-set=utf8mb4"]
    env=dict(os.environ,MYSQL_PWD=cfg.db_password.get_secret_value())
    sql=subprocess.check_output([tools/"mysqldump.exe",*args,"--single-transaction","--triggers","cf_test"],env=env)
    with connect(cfg) as db,db.cursor() as cur:
        cur.execute("CREATE DATABASE cf_restore CHARACTER SET utf8mb4")
    subprocess.run([tools/"mysql.exe",*args,"cf_restore"],input=sql,env=env,check=True)
    restored=cfg.model_copy(update={"db_name":"cf_restore"})
    assert check_database(restored)
    def totals(settings):
        with connect(settings) as db,db.cursor() as cur:
            cur.execute("""SELECT center_id,COUNT(*),SUM(cut_amount+payable),SUM(version)
                           FROM movements GROUP BY center_id ORDER BY center_id""")
            rows=cur.fetchall()
            cur.execute("SELECT COUNT(*),MAX(id) FROM changes")
            audit=cur.fetchone()
            cur.execute("SELECT COUNT(*) FROM information_schema.triggers WHERE trigger_schema=DATABASE()")
            triggers=cur.fetchone()
            cur.execute("SELECT id,amount,used_amount FROM budgets ORDER BY id")
            budgets=cur.fetchall()
            cur.execute("SELECT budget_id,level_pct,spent FROM budget_alerts ORDER BY id")
            alerts=cur.fetchall()
            cur.execute("SELECT id,fingerprint,kept FROM import_batches ORDER BY id")
            return rows,audit,triggers,budgets,alerts,cur.fetchall()
    original=totals(cfg)
    assert original[0] and original[2][0]>=5 and all(original[3:])
    assert original==totals(restored)
    print("OK: respaldo y restauración temporal con saldos, revisiones, auditoría y disparadores")
