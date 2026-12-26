import json
import os
import subprocess
import sys
import threading

BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MIN_TEXT_CHARS = 200
TIMEOUT_SECONDS = 20.0
# One PDF at a time keeps worst-case memory within a small instance. A normal resume takes well under a second.
_one_at_a_time = threading.Semaphore(1)

# The reader handles untrusted files, so it gets none of the app's secrets.
_PASSED_THROUGH = {"PATH", "SYSTEMROOT", "TEMP", "TMP", "LANG", "PDF_MEMORY_LIMIT_MB"}


class PDFError(Exception):
    """User-facing problem with the uploaded PDF."""


def worker_env() -> dict[str, str]:
    env = {k: v for k, v in os.environ.items() if k.upper() in _PASSED_THROUGH}
    env["PYTHONDONTWRITEBYTECODE"] = "1"
    return env


def extract_text(file_bytes: bytes) -> str:
    try:
        with _one_at_a_time:
            proc = subprocess.run(
                [sys.executable, "-m", "services.pdf_worker"],
                input=file_bytes,
                capture_output=True,
                timeout=TIMEOUT_SECONDS,
                cwd=BACKEND_DIR,
                env=worker_env(),
            )
    except subprocess.TimeoutExpired:
        raise PDFError("This PDF took too long to read. Export a simpler PDF and try again.")

    if proc.returncode != 0:
        raise PDFError("Could not read this PDF. Try exporting it again.")
    result = json.loads(proc.stdout)
    if "error" in result:
        raise PDFError(result["error"])

    cleaned = "\n".join(line.strip() for line in result["text"].splitlines() if line.strip())
    if len(cleaned) < MIN_TEXT_CHARS:
        raise PDFError(
            "We couldn't find text in this PDF. It may be a scanned image. "
            "Export your resume as a text-based PDF and try again."
        )
    return cleaned
