import hashlib
import io
import os
import sys
import tarfile
from pathlib import Path
import httpx

LOCAL_BACKEND = Path(__file__).resolve().parent / "_backend"
TMP_BACKEND = Path("/tmp/capnest_v3_backend")
EXPECTED_SHA256 = "cd017853b81cac2c7c055465f0507593e2720dfe204d23f2782264e21d3c2cc1"

if (LOCAL_BACKEND / "app" / "main.py").exists():
    if str(LOCAL_BACKEND) not in sys.path:
        sys.path.insert(0, str(LOCAL_BACKEND))
else:
    if not (TMP_BACKEND / "app" / "main.py").exists():
        supa_url = os.environ.get("SUPABASE_URL", "").rstrip("/")
        supa_key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")
        resp = httpx.get(
            f"{supa_url}/storage/v1/object/capnest-releases/backend_v3.tar.gz",
            headers={"apikey": supa_key, "Authorization": f"Bearer {supa_key}"},
            timeout=20.0,
        )
        resp.raise_for_status()
        digest = hashlib.sha256(resp.content).hexdigest()
        if digest != EXPECTED_SHA256:
            raise RuntimeError("Backend release SHA-256 integrity check failed.")
        TMP_BACKEND.mkdir(parents=True, exist_ok=True)
        with tarfile.open(fileobj=io.BytesIO(resp.content), mode="r:gz") as tar:
            tar.extractall(path=TMP_BACKEND)
    if str(TMP_BACKEND) not in sys.path:
        sys.path.insert(0, str(TMP_BACKEND))

from app.main import app  # noqa: E402, F401
