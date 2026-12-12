"""
Non-Functional Performance Latency Probe (Real HTTP over TCP against Django + MySQL).
"""
import json
import subprocess
import time
import urllib.request
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
BACKEND_DIR = ROOT_DIR / "backend"
VENV_PYTHON = BACKEND_DIR / "venv" / "Scripts" / "python.exe"
PORT = 8010
BASE = f"http://127.0.0.1:{PORT}"


def wait_healthy():
    for _ in range(40):
        try:
            with urllib.request.urlopen(f"{BASE}/api/health/", timeout=2) as r:
                if r.status == 200:
                    return
        except Exception:
            time.sleep(0.3)
    raise RuntimeError("Server failed to start")


def request_json(path, method="GET", token=None, body=None):
    data = json.dumps(body).encode("utf-8") if body is not None else None
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    req = urllib.request.Request(f"{BASE}{path}", data=data, headers=headers, method=method)
    t0 = time.perf_counter()
    with urllib.request.urlopen(req, timeout=10) as resp:
        raw = resp.read().decode("utf-8")
        ms = round((time.perf_counter() - t0) * 1000.0, 2)
        return resp.status, ms, json.loads(raw)


def main():
    proc = subprocess.Popen(
        [str(VENV_PYTHON), "manage.py", "runserver", f"127.0.0.1:{PORT}", "--noreload"],
        cwd=str(BACKEND_DIR),
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    try:
        wait_healthy()
        _, login_ms, login_data = request_json(
            "/api/v1/auth/login/",
            method="POST",
            body={"email": "ahmed.father@example.com", "password": "ParentPassword123!"},
        )
        token = login_data["data"]["token"]

        _, children_ms, children_data = request_json("/api/v1/children/", token=token)
        child_id = children_data["data"][0]["id"] if children_data.get("data") else None

        targets = [
            ("GET /api/health/", "/api/health/", None),
            ("GET /api/v1/children/", "/api/v1/children/", token),
            ("GET /api/v1/activities/", "/api/v1/activities/", token),
            ("GET /api/v1/behavior-logs/", "/api/v1/behavior-logs/", token),
            ("GET /api/v1/community/posts/", "/api/v1/community/posts/", token),
        ]
        if child_id:
            targets.append((f"GET /api/v1/children/{child_id}/analytics/", f"/api/v1/children/{child_id}/analytics/", token))

        summary = [{"endpoint": "POST /api/v1/auth/login/ (PBKDF2+JWT)", "runs_ms": [login_ms], "avg_ms": login_ms, "max_ms": login_ms, "status": 200}]
        for label, path, tok in targets:
            runs = []
            st = None
            for _ in range(5):
                st, ms, _ = request_json(path, token=tok)
                runs.append(ms)
            summary.append({
                "endpoint": label,
                "runs_ms": runs,
                "avg_ms": round(sum(runs) / len(runs), 2),
                "max_ms": max(runs),
                "status": st,
            })

        out = ROOT_DIR / "tests" / "nfr_latency_results.json"
        out.write_text(json.dumps(summary, indent=2), encoding="utf-8")
        for row in summary:
            print(f"{row['endpoint']}: avg={row['avg_ms']}ms, max={row['max_ms']}ms, status={row['status']}")
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except Exception:
            proc.kill()


if __name__ == "__main__":
    main()
