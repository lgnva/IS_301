"""Isolated local setup. Run from a fresh clone with Python 3.13 and Docker Compose."""

import subprocess
import sys
from pathlib import Path
from secrets import token_hex

ROOT = Path(__file__).resolve().parents[1]
env = ROOT / ".env"
if not env.exists():
    with env.open("x", encoding="utf-8") as file:
        file.write(f"""POSTGRES_DB=polka
POSTGRES_USER=polka
POSTGRES_PASSWORD={token_hex(20)}
SECRET_KEY={token_hex(40)}
POSTGRES_PORT=15439
WEB_PORT=18080
MAILPIT_PORT=18028
FRONTEND_HOST_PORT=15173
VITE_USE_POLLING=1
""")
if "FRONTEND_HOST_PORT=15173" not in env.read_text(encoding="utf-8"):
    sys.exit("Используйте чистую копию проекта для демонстрационного стенда.")


def compose(*args):
    subprocess.run(["docker", "compose", "-p", "polka-demo", *args], cwd=ROOT, check=True)


compose("up", "-d", "--build", "web", "mailpit")
for command in ("migrate", "seed_demo"):
    compose("exec", "-T", "web", "python", "manage.py", command)
compose("up", "-d", "frontend")
print("После npm ci откройте http://localhost:15173/")
