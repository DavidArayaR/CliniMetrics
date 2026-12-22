import unittest
from unittest.mock import patch

from app.auth import initialize, validate_password
from app.database import Settings


class AdminTests(unittest.TestCase):
    def test_limits(self):
        for size in (12, 256):
            validate_password("a" * size)
        for size in (0, 11, 257):
            with self.assertRaisesRegex(ValueError, "12 y 256"):
                validate_password("a" * size)

    def test_missing_name_before_prompt(self):
        with patch("app.auth.getpass") as ask:
            with self.assertRaisesRegex(SystemExit, "nombre"):
                initialize(Settings(admin_name="  ", admin_email="test@example.invalid"))
            ask.assert_not_called()

    def test_retry(self):
        cfg = Settings(admin_name="Test", admin_email="test@example.invalid")
        valid = "x" * 12
        with patch("app.auth.getpass", side_effect=["short", valid, "other", valid, valid]), \
                patch("app.auth.bootstrap") as create, patch("builtins.print"):
            initialize(cfg)
            create.assert_called_once_with(cfg, valid)
