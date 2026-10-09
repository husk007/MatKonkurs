"""Source/config checks, not an Android runtime test."""
from pathlib import Path
import unittest
import xml.etree.ElementTree as ET
ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT / 'app/src/main'
ANDROID = '{http://schemas.android.com/apk/res/android}'

class DiagnosticBoundaries(unittest.TestCase):
    def test_private_storage_not_external_or_backed_up(self):
        code = (BASE / 'java/com/example/diagnostics/AndroidDiagnostics.kt').read_text()
        self.assertIn('context.noBackupFilesDir', code)
        self.assertNotIn('getExternal', code)
        self.assertNotIn('READ_LOGS', (BASE / 'AndroidManifest.xml').read_text())

    def test_provider_has_only_export_cache(self):
        paths = ET.parse(BASE / 'res/xml/diagnostic_paths.xml').getroot()
        self.assertEqual([(x.tag, x.attrib['path']) for x in paths], [('cache-path', 'diagnostic-exports/')])
        provider = ET.parse(BASE / 'AndroidManifest.xml').find('./application/provider')
        self.assertEqual(provider.attrib[ANDROID + 'exported'], 'false')
        self.assertEqual(provider.attrib[ANDROID + 'grantUriPermissions'], 'true')

    def test_startup_precedes_firebase(self):
        code = (BASE / 'java/com/example/MatKonkursApplication.kt').read_text()
        self.assertLess(code.index('AndroidDiagnostics.install(this)'), code.index('FirebaseApp.initializeApp'))

    def test_only_read_grant_and_system_document_picker(self):
        code = (BASE / 'java/com/example/diagnostics/AndroidDiagnostics.kt').read_text()
        ui = (BASE / 'java/com/example/ui/screens/DiagnosticsScreen.kt').read_text()
        self.assertIn('FLAG_GRANT_READ_URI_PERMISSION', code)
        self.assertNotIn('FLAG_GRANT_WRITE_URI_PERMISSION', code)
        self.assertIn('ActivityResultContracts.CreateDocument("text/plain")', ui)
        self.assertIn('AlertDialog(', ui)
        self.assertIn('SettingsWithDiagnostics(viewModel', (BASE / 'java/com/example/MainActivity.kt').read_text())

    def test_no_network_or_raw_logcat_in_diagnostic_package(self):
        code = '\n'.join(p.read_text() for p in (BASE / 'java/com/example/diagnostics').glob('*.kt'))
        for forbidden in ['okhttp', 'firebase', 'Runtime.getRuntime()', 'ProcessBuilder(', 'logcat', 'printStackTrace(']:
            self.assertNotIn(forbidden, code)

    def test_signatures_are_from_installed_apk(self):
        code = (BASE / 'java/com/example/diagnostics/AndroidDiagnostics.kt').read_text()
        self.assertIn('.signingInfo?.apkContentsSigners', code)
        self.assertIn('listOf("SHA-1", "SHA-256")', code)
        self.assertIn('signature.toByteArray()', code)

if __name__ == '__main__':
    unittest.main()
