import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
VM = (ROOT / "app/src/main/java/com/example/ui/viewmodel/MatKonkursViewModel.kt").read_text(encoding="utf-8")
PREVIEW = (ROOT / "app/src/main/java/com/example/ui/screens/PrintPreviewScreen.kt").read_text(encoding="utf-8")
MAIN = (ROOT / "app/src/main/java/com/example/MainActivity.kt").read_text(encoding="utf-8")


class PrintSecurityBoundaryTest(unittest.TestCase):
    def test_active_exam_origin_cannot_authorize_solutions(self):
        self.assertIn("val allowSolutions = _currentScreen.value is Screen.Result", VM)
        self.assertIn("mode = securePrintMode(mode, allowSolutions)", VM)
        self.assertIn("val allowSolutions: Boolean = false", VM)

    def test_preview_hides_and_sanitizes_solution_mode(self):
        self.assertIn("PrintMode.entries.filter { allowSolutions || it != PrintMode.WITH_SOLUTIONS }", PREVIEW)
        self.assertIn("val effectivePrintMode = securePrintMode(currentPrintMode, allowSolutions)", PREVIEW)
        self.assertIn("effectivePrintMode == PrintMode.WITH_SOLUTIONS", PREVIEW)

    def test_share_and_print_recheck_policy(self):
        self.assertGreaterEqual(PREVIEW.count("securePrintMode(requestedMode, allowSolutions)"), 2)
        self.assertIn("screen.allowSolutions", MAIN)


if __name__ == "__main__":
    unittest.main()
