"""Reject files larger than 500 KiB before committing."""

import sys
from pathlib import Path

oversized = [name for name in sys.argv[1:] if Path(name).stat().st_size > 500 * 1024]
for name in oversized:
    print(f"{name} exceeds 500 KiB")
sys.exit(bool(oversized))
