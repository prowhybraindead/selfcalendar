#!/usr/bin/env python3
"""Simple backend smoke test for Self Calendar v1.0.0.

Covers:
1) Start backend server
2) GET /health returns 200
3) Protected endpoint without auth returns 401 + error envelope
4) Optional protected endpoint call with valid auth headers (if env vars provided)

Optional env vars for valid-auth probe:
- SMOKE_ACCESS_TOKEN
- SMOKE_PERSONAL_ACCESS_TOKEN
"""

from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any

BASE_DIR = Path(__file__).resolve().parent

DUMMY_ANON_JWT = (
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9."
    "eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRlc3QiLCJyb2xlIjoiYW5vbiIsImlhdCI6MTYwMDAwMDAwMCwiZXhwIjoyMDAwMDAwMDAwfQ."
    "fake_signature"
)
DUMMY_SERVICE_JWT = (
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9."
    "eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRlc3QiLCJyb2xlIjoic2VydmljZV9yb2xlIiwiaWF0IjoxNjAwMDAwMDAwLCJleHAiOjIwMDAwMDAwMDB9."
    "fake_signature"
)


def request_json(url: str, headers: dict[str, str] | None = None) -> tuple[int, dict[str, Any] | str]:
    req = urllib.request.Request(url, headers=headers or {}, method="GET")
    try:
        with urllib.request.urlopen(req, timeout=5) as response:
            status = response.status
            payload = response.read().decode("utf-8")
    except urllib.error.HTTPError as exc:
        status = exc.code
        payload = exc.read().decode("utf-8")

    try:
        return status, json.loads(payload)
    except json.JSONDecodeError:
        return status, payload


def wait_for_server(base_url: str, timeout_s: int = 20) -> bool:
    deadline = time.time() + timeout_s
    while time.time() < deadline:
        try:
            status, _ = request_json(f"{base_url}/health")
            if status == 200:
                return True
        except Exception:
            pass
        time.sleep(0.5)
    return False


def start_server(host: str, port: int) -> subprocess.Popen[str]:
    env = os.environ.copy()
    env.setdefault("SUPABASE_URL", "https://example.supabase.co")
    env.setdefault("SUPABASE_ANON_KEY", DUMMY_ANON_JWT)
    env.setdefault("SUPABASE_SERVICE_ROLE_KEY", DUMMY_SERVICE_JWT)
    env.setdefault("APP_VERSION", "1.0.0")

    command = [
        sys.executable,
        "-m",
        "uvicorn",
        "app:app",
        "--host",
        host,
        "--port",
        str(port),
        "--app-dir",
        str(BASE_DIR),
    ]

    return subprocess.Popen(
        command,
        cwd=str(BASE_DIR),
        env=env,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
    )


def stop_server(process: subprocess.Popen[str]) -> None:
    if process.poll() is not None:
        return

    process.terminate()
    try:
        process.wait(timeout=5)
    except subprocess.TimeoutExpired:
        process.kill()


def main() -> int:
    parser = argparse.ArgumentParser(description="Self Calendar backend smoke test")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8011)
    parser.add_argument(
        "--require-valid-auth",
        action="store_true",
        help="Fail if SMOKE_ACCESS_TOKEN/SMOKE_PERSONAL_ACCESS_TOKEN are missing or valid auth check fails.",
    )
    args = parser.parse_args()

    base_url = f"http://{args.host}:{args.port}"
    print(f"[smoke] starting backend on {base_url}")
    process = start_server(args.host, args.port)

    try:
        if not wait_for_server(base_url):
            print("[smoke] FAIL: server did not become healthy in time")
            if process.stdout:
                print(process.stdout.read())
            return 1

        status, health = request_json(f"{base_url}/health")
        if status != 200:
            print(f"[smoke] FAIL: /health returned {status}: {health}")
            return 1
        print(f"[smoke] PASS: /health -> {status}")

        status, unauthorized = request_json(f"{base_url}/subscriptions")
        if status != 401:
            print(f"[smoke] FAIL: /subscriptions without headers expected 401, got {status}: {unauthorized}")
            return 1
        if not isinstance(unauthorized, dict) or unauthorized.get("success") is not False or "error" not in unauthorized:
            print(f"[smoke] FAIL: unauthorized response missing error envelope: {unauthorized}")
            return 1
        print("[smoke] PASS: unauthorized route returns 401 with standard envelope")

        access_token = os.getenv("SMOKE_ACCESS_TOKEN")
        personal_token = os.getenv("SMOKE_PERSONAL_ACCESS_TOKEN")
        if access_token and personal_token:
            headers = {
                "Authorization": f"Bearer {access_token}",
                "X-Personal-Access-Token": personal_token,
            }
            status, payload = request_json(f"{base_url}/subscriptions", headers=headers)
            if status >= 500:
                print(f"[smoke] FAIL: valid auth probe returned server error {status}: {payload}")
                return 1
            if status in (401, 403):
                print(
                    f"[smoke] FAIL: valid auth probe expected non-auth failure response, got {status}: {payload}"
                )
                return 1
            print(f"[smoke] PASS: valid auth probe returned {status}")
        else:
            message = (
                "[smoke] SKIP: valid auth probe requires SMOKE_ACCESS_TOKEN and "
                "SMOKE_PERSONAL_ACCESS_TOKEN"
            )
            print(message)
            if args.require_valid_auth:
                print("[smoke] FAIL: --require-valid-auth set but valid auth env vars are missing")
                return 1

        print("[smoke] SUCCESS")
        return 0
    finally:
        stop_server(process)


if __name__ == "__main__":
    raise SystemExit(main())
