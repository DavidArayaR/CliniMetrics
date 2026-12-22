import unittest
from unittest.mock import Mock

from app.database import Settings, apply_statement, migrations
from tests.mysql import verify_mysql


class MysqlMigrationTests(unittest.TestCase):
    def test_resume_alter(self):
        sql = next(p for p in migrations() if p.name.startswith("007_")).read_text(encoding="utf8")
        statement = next(part.strip() for part in sql.split(";") if "ALTER TABLE integrations" in part)
        cur = Mock()
        cur.fetchall.return_value = [("revision",), ("messages",)]
        apply_statement(cur, statement)
        emitted = cur.execute.call_args.args[0]
        self.assertNotIn("IF NOT EXISTS", emitted)
        self.assertNotIn("ADD COLUMN revision", emitted)
        self.assertNotIn("ADD COLUMN messages", emitted)
        self.assertIn("ADD COLUMN unit_cost DECIMAL(24,10)", emitted)
        self.assertIn("MODIFY external_ref", emitted)

    def test_enum_and_index(self):
        cur = Mock()
        cur.fetchall.return_value = []
        apply_statement(cur, "ALTER TABLE periods ADD COLUMN IF NOT EXISTS state ENUM('open','closed')")
        self.assertEqual(cur.execute.call_args.args[0], "ALTER TABLE periods ADD COLUMN state ENUM('open','closed')")
        sql = "CREATE UNIQUE INDEX IF NOT EXISTS delivery_once ON delivery_log(delivery_key)"
        cur.fetchone.return_value = None
        apply_statement(cur, sql)
        self.assertEqual(cur.execute.call_args.args[0], sql.replace("IF NOT EXISTS ", ""))
        cur.reset_mock()
        cur.fetchone.return_value = (1,)
        apply_statement(cur, sql)
        self.assertEqual(cur.execute.call_count, 1)
        self.assertIn("information_schema.statistics", cur.execute.call_args.args[0])

    def test_reject_real_database(self):
        with self.assertRaises(SystemExit):
            verify_mysql(Settings())
