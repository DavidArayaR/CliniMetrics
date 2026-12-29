import csv
import io
import unittest
from unittest.mock import patch
from xml.etree import ElementTree
from zipfile import ZipFile

from app.reports import export


class ReportMoneyTests(unittest.TestCase):
    def setUp(self):
        day = "2026-12-29"
        self.data = dict(
            start=day, end=day, previous_start="2026-12-28", cutoff=day+"T12:00:00Z",
            filters="Todas", confirmed=0, pending=1234567, total=1234567, previous=1244567,
            groups={"daily": {day: 1234567}, "clinics": {"SMPT": 1234567},
                    "categories": {"CRM": 1234567}},
            rows=[[12001, day, "SMPT", "CRM", "WhatsApp", "snw", "active",
                   0, 1234567, 1234567, 1234567, None, "=1+1", "R001", None]])

    def test_csv_clp(self):
        raw, _ = export(self.data, "csv")
        rows = list(csv.reader(io.StringIO(raw.decode("utf-8-sig")), delimiter=";"))
        self.assertIn(["Variación CLP", "-$10.000"], rows)
        self.assertIn(["SMPT", "$1.234.567"], rows)
        self.assertEqual(rows[-1][0], "12001")
        self.assertEqual(rows[-1][7:13], ["$0", "$1.234.567", "$1.234.567", "$1.234.567", "", "'=1+1"])

    def test_xlsx_numeric_amounts_only(self):
        raw, _ = export(self.data, "xlsx")
        with ZipFile(io.BytesIO(raw)) as book:
            styles = ElementTree.fromstring(book.read("xl/styles.xml"))
            fmt = styles.find("{*}numFmts/{*}numFmt")
            self.assertIn('"$"#,##0', fmt.get("formatCode"))
            def cell(sheet, ref):
                root = ElementTree.fromstring(book.read(f"xl/worksheets/sheet{sheet}.xml"))
                return root.find(f".//{{*}}c[@r='{ref}']")
            for sheet, ref in [(1,"B8"), (1,"B11"), (2,"B2"), (3,"B2"), (4,"B2"),
                               (5,"H2"), (5,"I2"), (5,"J2"), (5,"K2"), (6,"J2"), (7,"J2")]:
                entry = cell(sheet, ref)
                xf = styles.find("{*}cellXfs")[int(entry.get("s"))]
                self.assertEqual(xf.get("numFmtId"), fmt.get("numFmtId"))
                self.assertEqual(entry.get("t", "n"), "n")
            self.assertEqual(cell(5,"J2").findtext("{*}v"), "1234567")
            self.assertIsNone(cell(5,"A2").get("s"))
            self.assertIsNone(cell(1,"B3").get("s"))

    def test_pdf_clp(self):
        with patch("reportlab.rl_config.pageCompression", 0):
            raw, _ = export(self.data, "pdf")
        self.assertIn(b"(-$10.000)", raw)
        self.assertIn(b"($0)", raw)
        self.assertGreaterEqual(raw.count(b"($1.234.567)"), 8)
