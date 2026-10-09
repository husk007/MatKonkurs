"""Shell integration with fake apksigner/Firebase/gh; no network or real credentials."""
import json
import os
import subprocess
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ONE, TWO = 'ab' * 20, 'cd' * 32
REPORT = (f'Signer (minSdkVersion=24, maxSdkVersion=2147483647) certificate SHA-256 digest: {TWO}\r\n'
          f'Signer (minSdkVersion=24, maxSdkVersion=2147483647) certificate SHA-1 digest: {ONE}\r\n')

class CertificateScript(unittest.TestCase):
    def run_case(self, register=False, report=REPORT, verify_status=0, existing=False, wrong_app=False):
        with tempfile.TemporaryDirectory() as directory:
            home = Path(directory)
            binaries = home / 'bin'; binaries.mkdir()
            apk = home / 'test.apk'; apk.write_bytes(b'fixture, not a real APK')
            report_path = home / 'input.txt'; report_path.write_text(report)
            calls = home / 'calls.txt'
            (binaries / 'apksigner').write_text('#!/bin/sh\ncat "$REPORT_INPUT"\nexit "$VERIFY_STATUS"\n')
            (binaries / 'gh').write_text('#!/bin/sh\nprintf "gh %s\\n" "$*" >> "$CALLS"\nif [ "$1" = secret ]; then cat >/dev/null; fi\n')
            for path in binaries.iterdir(): path.chmod(0o700)
            cli = home / '.matkonkurs-publikacja/cli/node_modules/firebase-tools/lib/bin/firebase.js'
            cli.parent.mkdir(parents=True)
            cli.write_text('''const fs = require('fs'); const args = process.argv.slice(2);
fs.appendFileSync(process.env.CALLS, 'fb '+args.join(' ')+'\\n');
if (args[0] === 'apps:sdkconfig') {
 const data = {project_info:{project_id:process.env.WRONG_APP==='1'?'other':'matkonkurs-wvxq'},client:[{client_info:{mobilesdk_app_id:'1:459702122337:android:f735dbf56ba08ceb6df720',android_client_info:{package_name:'com.aistudio.matkonkurs.wvxq'}}}]};
 fs.writeFileSync(args[args.indexOf('--out')+1], JSON.stringify(data));
} else if (args[0] === 'apps:android:sha:list') {
 const result = process.env.EXISTING==='1' ? [{shaHash:'ab'.repeat(20)},{shaHash:'cd'.repeat(32)}] : [];
 console.log(JSON.stringify({status:'success',result}));
}
''')
            env = dict(os.environ, HOME=str(home), PATH=str(binaries)+os.pathsep+os.environ['PATH'],
                       REPORT_INPUT=str(report_path), VERIFY_STATUS=str(verify_status), CALLS=str(calls),
                       EXISTING=str(int(existing)), WRONG_APP=str(int(wrong_app)))
            cmd = ['bash', str(ROOT/'tools/firebase/android-certificate.sh'), str(apk)]
            if register: cmd.append('--register')
            result = subprocess.run(cmd, env=env, capture_output=True, text=True, timeout=20)
            return result, calls.read_text() if calls.exists() else '', (home/'MatKonkurs-certyfikat.txt').exists(), (home/'MatKonkurs-SHA.txt').exists()

    def test_read_only_sdk_report(self):
        result, calls, raw, hashes = self.run_case()
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn('SHA-1: AB:AB:', result.stdout)
        self.assertEqual(calls, '')
        self.assertTrue(raw and hashes)

    def test_register_after_validation(self):
        result, calls, raw, hashes = self.run_case(register=True)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(calls.count('fb apps:android:sha:create'), 2)
        self.assertEqual(calls.count('fb apps:sdkconfig'), 2)
        self.assertIn('gh secret set GOOGLE_SERVICES_JSON', calls)
        self.assertLess(calls.index('fb apps:sdkconfig'), calls.index('fb apps:android:sha:create'))
        self.assertTrue(raw and hashes)

    def test_registration_is_idempotent(self):
        result, calls, _, _ = self.run_case(register=True, existing=True)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertNotIn('fb apps:android:sha:create', calls)
        self.assertIn('gh secret set GOOGLE_SERVICES_JSON', calls)

    def test_parse_failure_keeps_raw_report_and_no_writes(self):
        result, calls, raw, hashes = self.run_case(register=True, report='unexpected certificate report')
        self.assertNotEqual(result.returncode, 0)
        self.assertTrue(raw)
        self.assertFalse(hashes)
        self.assertNotIn('fb ', calls)
        self.assertNotIn('gh secret', calls)

    def test_wrong_firebase_configuration_blocks_registration(self):
        result, calls, _, _ = self.run_case(register=True, wrong_app=True)
        self.assertNotEqual(result.returncode, 0)
        self.assertNotIn('fb apps:android:sha:create', calls)
        self.assertNotIn('gh secret', calls)

    def test_verification_failure_keeps_report(self):
        result, calls, raw, hashes = self.run_case(register=True, verify_status=1)
        self.assertNotEqual(result.returncode, 0)
        self.assertTrue(raw)
        self.assertFalse(hashes)
        self.assertNotIn('fb ', calls)
        self.assertNotIn('gh secret', calls)

if __name__ == '__main__': unittest.main()
