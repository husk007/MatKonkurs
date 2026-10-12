"""Static incident-contract checks. Run with python3 -m unittest discover -s tests -p 'test_android_incident_recovery.py'.

These checks are not a replacement for Android ICU/device or live Firebase tests.
"""
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
APP = ROOT / "app/src/main/java/com/example"


def read(path: str) -> str:
    return (APP / path).read_text(encoding="utf-8")


class AndroidIncidentRecoveryTest(unittest.TestCase):
    def test_android_icu_placeholders_close_the_curly_brace(self):
        correct = r'Regex("\\{([^{}]+)\\}")'
        for name in ("KangurCore.kt", "AlfikCore.kt"):
            source = read("data/generator/" + name)
            self.assertIn(correct, source, name)
            self.assertNotIn(r'Regex("\\{([^{}]+)}")', source, name)

    def test_pdf_destination_survives_manual_offline_fallback(self):
        vm = read("ui/viewmodel/MatKonkursViewModel.kt")
        dialog = read("ui/screens/GenerationSourceDialog.kt")
        app = read("MainActivity.kt")
        preview = read("ui/screens/PrintPreviewScreen.kt")
        self.assertIn("pendingPrintOnly = openPrintDirectly", vm)
        self.assertIn("retryOfflineAfterAiFailure() = forceOfflineGenerate(openPrintDirectly = pendingPrintOnly)", vm)
        self.assertIn("retryAiAfterOfflineExhaustion() = generateTest(openPrintDirectly = pendingPrintOnly)", vm)
        self.assertEqual(vm.count("allowSolutions = true, autoPrint = true"), 2)
        self.assertIn("viewModel.retryOfflineAfterAiFailure()", dialog)
        self.assertIn("viewModel.retryAiAfterOfflineExhaustion()", dialog)
        self.assertIn("autoPrint = screen.autoPrint", app)
        self.assertIn("LaunchedEffect(test.testId, autoPrint)", preview)
        self.assertIn("launchAndroidPrint(context, test, uiState.studentName, PrintMode.WITHOUT_ANSWERS", preview)

    def test_firestore_sync_reports_server_emptiness_and_failures(self):
        service = read("data/generator/SharedReferenceLibraryService.kt")
        vm = read("ui/viewmodel/MatKonkursViewModel.kt")
        self.assertIn(".get(Source.SERVER)", service)
        self.assertIn("remoteDocumentCount", service)
        self.assertIn("rejectedDocumentCount", service)
        self.assertIn("downloadSharedLibraryWithStatus()", vm)
        self.assertIn("reference_library_v1 jest pusta", vm)
        self.assertIn("DiagnosticEvent.SYNC_FAILED, e", vm)

    def test_ai_configuration_error_is_actionable(self):
        ai = read("data/generator/GeminiExamService.kt")
        environment = read("data/generator/GenerationEnvironment.kt")
        self.assertIn("com.google.firebase.ai.type.APINotConfiguredException", ai)
        self.assertIn('-> "configuration"', ai)
        self.assertIn('"configuration" -> "Firebase AI Logic', environment)


if __name__ == "__main__":
    unittest.main()
