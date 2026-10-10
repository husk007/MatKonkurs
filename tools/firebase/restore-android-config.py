"""CI: fail closed rather than ship a cloud app without its configuration.
Requires an existing, deliberately supplied signing key. Never generates keys.
"""
import base64
import json
import os
from pathlib import Path


def restore(root: Path, home: Path) -> None:
    raw = os.environ.get("GOOGLE_SERVICES_JSON", "")
    key = os.environ.get("ANDROID_DEBUG_KEYSTORE_BASE64", "")
    if not raw or not key:
        raise ValueError("Set GOOGLE_SERVICES_JSON and ANDROID_DEBUG_KEYSTORE_BASE64 in repository secrets. Reuse the existing signing key; do not silently replace it.")
    config = json.loads(raw)
    if config.get("project_info", {}).get("project_id") != "matkonkurs-wvxq":
        raise ValueError("Unexpected Firebase project")
    if not any(c.get("client_info", {}).get("android_client_info", {}).get("package_name") == "com.aistudio.matkonkurs.wvxq" for c in config.get("client", [])):
        raise ValueError("Missing Android package in Firebase config")
    data = base64.b64decode("".join(key.split()), validate=True)
    if not 128 <= len(data) <= 1024 * 1024:
        raise ValueError("Invalid signing-keystore size")
    (root / "app").mkdir(parents=True, exist_ok=True)
    cfg = root / "app/google-services.json"
    cfg.write_text(json.dumps(config), encoding="utf-8")
    cfg.chmod(0o600)
    target = home / ".android/debug.keystore"
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(data)
    target.chmod(0o600)


if __name__ == "__main__":
    restore(Path.cwd(), Path.home())
