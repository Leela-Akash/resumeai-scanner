"""Read one PDF in a throwaway process: bytes on stdin, JSON on stdout.

A small malicious PDF can expand to hundreds of megabytes. Doing this here means it can only
take down this process, not the API. PyMuPDF also isn't thread-safe, which this sidesteps."""
import json
import os
import sys

import pymupdf

MAX_PAGES = 5
MAX_CHARS = 100_000


def _limit_memory() -> None:
    try:
        import resource
    except ImportError:
        return  # Windows (local development) has no rlimits.
    limit = int(os.getenv("PDF_MEMORY_LIMIT_MB", "150")) * 1024 * 1024
    resource.setrlimit(resource.RLIMIT_DATA, (limit, limit))


def read(file_bytes: bytes) -> dict:
    try:
        doc = pymupdf.open(stream=file_bytes, filetype="pdf")
    except Exception:
        return {"error": "Could not read this PDF. Try exporting it again."}
    try:
        if doc.needs_pass:
            return {"error": "This PDF is password-protected. Remove the password and upload again."}
        if doc.page_count > MAX_PAGES:
            return {"error": f"Resume is {doc.page_count} pages. Upload a resume of {MAX_PAGES} pages or fewer."}
        return {"text": "\n".join(page.get_text() for page in doc)[:MAX_CHARS]}
    finally:
        doc.close()


if __name__ == "__main__":
    _limit_memory()
    pymupdf.TOOLS.mupdf_display_errors(False)
    sys.stdout.write(json.dumps(read(sys.stdin.buffer.read())))
