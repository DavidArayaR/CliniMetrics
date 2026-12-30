import os
import stat
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

from app.secrets import crypt

try:
    from cryptography.fernet import Fernet
except ImportError:
    if os.name != "nt":
        raise
    Fernet = None


@unittest.skipUnless(Fernet, "Fernet es una dependencia de la instalación Linux")
class LinuxSecrets(unittest.TestCase):
    def test_key_formats_and_permissions(self):
        with tempfile.TemporaryDirectory() as folder:
            key = Path(folder) / "master.key"
            material = Fernet.generate_key()
            key.write_bytes(material)
            key.chmod(0o600)
            # En Windows se simulan solo los bits POSIX. El cifrado es real.
            def mode(bits):
                return SimpleNamespace(st_mode=stat.S_IFREG | bits)
            with patch("app.secrets.WINDOWS", False), patch.dict(os.environ, {}, clear=True):
                with self.assertRaises(RuntimeError):
                    crypt(b"missing-key")
                os.environ["CF_GMAIL_KEY_FILE"] = str(key)
                with patch("app.secrets.os.fstat", return_value=mode(0o644)):
                    with self.assertRaises(RuntimeError):
                        crypt(b"public-key")
                if os.name == "nt":
                    check = patch("app.secrets.os.fstat", return_value=mode(0o600))
                else:
                    from contextlib import nullcontext
                    check = nullcontext()
                with check:
                    legacy = Fernet(material).encrypt(b"gmail")
                    self.assertEqual(crypt(legacy, True), b"gmail")
                    os.environ["CF_MASTER_KEY_FILE"] = str(key)
                    for token in (b"smtp", b"meta", b"gmail"):
                        encrypted = crypt(token)
                        self.assertNotEqual(token, encrypted)
                        self.assertEqual(crypt(encrypted, True), token)
                    key.write_bytes(Fernet.generate_key())
                    with self.assertRaises(RuntimeError):
                        crypt(encrypted, True)
