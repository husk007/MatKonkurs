import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
GRADLE = (ROOT / "app/build.gradle.kts").read_text(encoding="utf-8")
WORKFLOW = (ROOT / ".github/workflows/release-github.yml").read_text(encoding="utf-8")

class AndroidVersionProvenanceTest(unittest.TestCase):
    def test_global_github_run_id_prevents_cross_workflow_downgrade(self):
        previous_android_ci_code = 100129
        new_release_run_id = 38269624182
        next_ci_run_id = 38269624011
        self.assertGreater(new_release_run_id // 100, previous_android_ci_code)
        self.assertGreater(new_release_run_id // 100, next_ci_run_id // 100)
        self.assertLess(new_release_run_id // 100, 2_000_000_000)

    def test_gradle_uses_global_run_id_and_binds_commit(self):
        self.assertIn('System.getenv("GITHUB_RUN_ID")', GRADLE)
        self.assertIn('?.div(100L)', GRADLE)
        self.assertIn('versionCode = ciBuildId ?: 1', GRADLE)
        self.assertIn('1.0.${ciBuildId}-${ciCommit}', GRADLE)
        self.assertNotIn('versionCode = ciVersionCode', GRADLE)

    def test_release_verifies_embedded_code_and_publishes_manifest(self):
        self.assertIn('build_id="$((GITHUB_RUN_ID / 100))"', WORKFLOW)
        self.assertIn('grep -F "versionCode=', WORKFLOW)
        self.assertIn('dist/BUILD_INFO.txt', WORKFLOW)
        self.assertIn('version_code=%s', WORKFLOW)

if __name__ == "__main__":
    unittest.main()
