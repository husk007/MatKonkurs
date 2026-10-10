import base64
import importlib.util
import json
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('restore_config', Path(__file__).with_name('restore-android-config.py'))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
CONFIG = {'project_info': {'project_id': 'matkonkurs-wvxq'}, 'client': [{'client_info': {'android_client_info': {'package_name': 'com.aistudio.matkonkurs.wvxq'}}}]}

class RestoreTest(unittest.TestCase):
    def call(self, overrides):
        env = {'GOOGLE_SERVICES_JSON': json.dumps(CONFIG), 'ANDROID_DEBUG_KEYSTORE_BASE64': base64.b64encode(b'x'*256).decode()}
        env.update(overrides)
        with tempfile.TemporaryDirectory() as tmp, patch.dict(os.environ, env, clear=True):
            root = Path(tmp) / 'repo'
            home = Path(tmp) / 'home'
            module.restore(root, home)
            self.assertEqual(json.loads((root / 'app/google-services.json').read_text()), CONFIG)
            self.assertEqual((home / '.android/debug.keystore').read_bytes(), b'x'*256)
            self.assertEqual((home / '.android/debug.keystore').stat().st_mode & 0o777, 0o600)

    def test_existing_config_and_key_restored(self): self.call({})
    def test_missing_config_rejected(self):
        with self.assertRaises(ValueError): self.call({'GOOGLE_SERVICES_JSON': ''})
    def test_missing_key_rejected(self):
        with self.assertRaises(ValueError): self.call({'ANDROID_DEBUG_KEYSTORE_BASE64': ''})
    def test_bad_base64_rejected(self):
        with self.assertRaises(ValueError): self.call({'ANDROID_DEBUG_KEYSTORE_BASE64': '?no-key!'})
    def test_wrong_project_rejected(self):
        with self.assertRaises(ValueError): self.call({'GOOGLE_SERVICES_JSON': '{"project_info":{"project_id":"other"}}'})
    def test_wrong_package_rejected(self):
        with self.assertRaises(ValueError): self.call({'GOOGLE_SERVICES_JSON': '{"project_info":{"project_id":"matkonkurs-wvxq"},"client":[]}'})

if __name__ == '__main__': unittest.main()
