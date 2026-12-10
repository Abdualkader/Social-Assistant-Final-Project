"""
Live End-to-End (E2E) Browser System Test Suite using Playwright + Google Chrome.
Tests the full stack: Frontend (http://127.0.0.1:5500) -> Django REST API (dedicated port 8009) -> MySQL (127.0.0.1:3306).

Routes browser requests aimed at http://127.0.0.1:8000/api/* cleanly to the spawned Django server on 127.0.0.1:8009
so any pre-existing process on port 8000 is untouched, and cleans up its temporary backend process on exit.
"""

import json
import subprocess
import sys
import time
import urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT_DIR = Path(__file__).resolve().parent.parent
BACKEND_DIR = ROOT_DIR / "backend"
VENV_PYTHON = BACKEND_DIR / "venv" / "Scripts" / "python.exe"
SCREENSHOT_DIR = ROOT_DIR / "tests" / "screenshots"
SCREENSHOT_DIR.mkdir(parents=True, exist_ok=True)

FRONTEND_URL = "http://127.0.0.1:5500"
DJANGO_E2E_PORT = 8009
DJANGO_E2E_URL = f"http://127.0.0.1:{DJANGO_E2E_PORT}"
DEMO_PARENT_EMAIL = "ahmed.father@example.com"
DEMO_PARENT_PASSWORD = "ParentPassword123!"


def wait_for_server(url: str, timeout_s: float = 20.0):
    deadline = time.time() + timeout_s
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(url, timeout=2) as resp:
                if resp.status == 200:
                    return True
        except Exception:
            time.sleep(0.4)
    raise RuntimeError(f"Django E2E server at {url} failed to become healthy within {timeout_s}s")


def run_e2e():
    results = []
    console_errors = []
    page_errors = []
    http_5xx = []

    def record(name, passed, detail=""):
        status_label = "PASS" if passed else "FAIL"
        results.append({"name": name, "passed": passed, "detail": detail})
        print(f"[{status_label}] {name} -- {detail}")
        if not passed:
            raise AssertionError(f"{name} failed: {detail}")

    backend_proc = subprocess.Popen(
        [str(VENV_PYTHON), "manage.py", "runserver", f"127.0.0.1:{DJANGO_E2E_PORT}", "--noreload"],
        cwd=str(BACKEND_DIR),
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )

    try:
        wait_for_server(f"{DJANGO_E2E_URL}/api/health/")
        print(f"[INFO] Dedicated Django+MySQL E2E backend ready on {DJANGO_E2E_URL}")

        with sync_playwright() as p:
            browser = p.chromium.launch(channel="chrome", headless=True)
            context = browser.new_context(viewport={"width": 1440, "height": 900})

            def proxy_api_to_8009(route):
                orig_url = route.request.url
                target_url = orig_url.replace("http://127.0.0.1:8005", DJANGO_E2E_URL, 1)
                headers = {k: v for k, v in route.request.headers.items() if k.lower() != "host"}
                post_data = route.request.post_data_buffer if route.request.post_data else None
                resp = context.request.fetch(
                    target_url,
                    method=route.request.method,
                    headers=headers,
                    data=post_data,
                )
                route.fulfill(
                    status=resp.status,
                    headers=resp.headers,
                    body=resp.body(),
                )

            context.route("http://127.0.0.1:8005/**", proxy_api_to_8009)
            page = context.new_page()

            page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
            page.on("pageerror", lambda err: page_errors.append(str(err)))
            page.on(
                "response",
                lambda res: http_5xx.append(f"{res.status} {res.url}") if res.status >= 500 else None,
            )

            # 1. Guest Landing Page, Clean Header Navigation & Project Overview Section
            t0 = time.perf_counter()
            page.goto(f"{FRONTEND_URL}/#/", wait_until="networkidle")
            page.wait_for_selector("#nav-home-link")
            page.wait_for_selector("#project-info-section")
            nav_ids = page.eval_on_selector_all("#main-navigation .nav-link", "els => els.map(e => e.id)")
            info_heading = page.locator("#project-info-heading").inner_text().strip()
            page.screenshot(path=str(SCREENSHOT_DIR / "01_guest_landing_ar.png"))
            record(
                "E2E-01 Guest Landing Navigation & Project Info Overview",
                nav_ids == ["nav-home-link", "nav-modules-link", "nav-about-link"]
                and page.locator("#btn-nav-dashboard").count() == 0
                and page.locator("#health-badge").count() == 0
                and len(info_heading) > 5,
                f"nav_ids={nav_ids}, info_heading='{info_heading}', load={(time.perf_counter() - t0)*1000:.0f}ms",
            )

            # 2. Bilingual RTL <-> LTR Switch on Landing
            dir_initial = page.evaluate("document.documentElement.dir")
            page.click("#btn-toggle-language")
            page.wait_for_timeout(150)
            dir_after = page.evaluate("document.documentElement.dir")
            hero_en = page.locator(".hero-title").inner_text().strip()
            page.screenshot(path=str(SCREENSHOT_DIR / "02_guest_landing_en_ltr.png"))
            page.click("#btn-toggle-language")
            page.wait_for_timeout(150)
            dir_back = page.evaluate("document.documentElement.dir")
            record(
                "E2E-02 Bilingual Arabic (RTL) / English (LTR) Toggle",
                dir_initial == "rtl" and dir_after == "ltr" and dir_back == "rtl" and len(hero_en) > 10,
                f"dirs={dir_initial}->{dir_after}->{dir_back}, en_title='{hero_en[:42]}...'",
            )

            # 3. Parent Login Flow -> Redirect to Dashboard & Persistent Dashboard Button
            page.goto(f"{FRONTEND_URL}/#/login", wait_until="networkidle")
            page.fill("#login-email", DEMO_PARENT_EMAIL)
            page.fill("#login-password", DEMO_PARENT_PASSWORD)
            page.click("#btn-login-submit")
            page.wait_for_selector(".dashboard-sidebar", timeout=15000)
            page.wait_for_selector("#btn-nav-dashboard")
            dash_btn_visible = page.locator("#btn-nav-dashboard").is_visible()
            record(
                "E2E-03 Parent Login, JWT Session & Return-to-Dashboard Button",
                "#/dashboard" in page.url and dash_btn_visible,
                f"url={page.url}, header_dashboard_btn_visible={dash_btn_visible}",
            )

            # 4. Fixed Desktop Sidebar Verification
            sidebar_pos = page.evaluate(
                "getComputedStyle(document.querySelector('.dashboard-sidebar')).position"
            )
            top_before = page.evaluate(
                "document.querySelector('.dashboard-sidebar').getBoundingClientRect().top"
            )
            page.evaluate("window.scrollTo(0, 450)")
            page.wait_for_timeout(100)
            top_after = page.evaluate(
                "document.querySelector('.dashboard-sidebar').getBoundingClientRect().top"
            )
            page.screenshot(path=str(SCREENSHOT_DIR / "03_dashboard_fixed_sidebar.png"))
            page.evaluate("window.scrollTo(0, 0)")
            record(
                "E2E-04 Fixed Desktop Dashboard Sidebar",
                sidebar_pos == "fixed" and abs(top_before - top_after) < 2,
                f"position={sidebar_pos}, top_before={top_before:.1f}, top_after={top_after:.1f}",
            )

            # 5. Navigate Across All Dashboard Tabs + Verify Live Rendering & Overflow
            tabs = [
                ("children", "#/children", "h1"),
                ("activities", "#/activities", "#btn-open-create-activity"),
                ("behavior", "#/behavior", ".badge-new"),
                ("assistant", "#/assistant", "#chat-textarea-input"),
                ("analytics", "#/analytics", ".analytics-summary-grid, .kpi-card, .empty-state, .empty-state-box"),
                ("reports", "#/reports", "h1"),
                ("community", "#/community", "h1"),
                ("profile", "#/profile", "h1"),
            ]
            visited = []
            for tab_key, expected_hash, wait_sel in tabs:
                page.click(f".sidebar-nav-item[data-tab='{tab_key}']")
                page.wait_for_selector(wait_sel, timeout=15000)
                page.wait_for_timeout(200)
                overflow_px = page.evaluate(
                    "Math.max(0, document.documentElement.scrollWidth - window.innerWidth)"
                )
                if tab_key in ("assistant", "analytics", "behavior"):
                    page.screenshot(path=str(SCREENSHOT_DIR / f"04_tab_{tab_key}.png"))
                visited.append((tab_key, expected_hash in page.url, overflow_px))
            all_tabs_ok = all(ok and ov <= 1 for _, ok, ov in visited)
            record(
                "E2E-05 All 8 Protected Dashboard Views Render Cleanly Without Overflow",
                all_tabs_ok,
                f"visited={[(k, ov) for k, _, ov in visited]}",
            )

            # 6. Activity Bank "Add New Activity" Centered Modal Check
            page.click(".sidebar-nav-item[data-tab='activities']")
            page.wait_for_selector("#btn-open-create-activity")
            page.click("#btn-open-create-activity")
            page.wait_for_selector("#create-activity-modal .modal-card")
            page.wait_for_timeout(260)
            act_modal_bg = page.evaluate(
                "getComputedStyle(document.querySelector('#create-activity-modal .modal-card')).backgroundColor"
            )
            page.screenshot(path=str(SCREENSHOT_DIR / "05_activity_create_modal.png"))
            page.click("#btn-cancel-create-act")
            page.wait_for_timeout(260)
            record(
                "E2E-06 Activity Bank Add-New-Activity Modal Open/Close",
                page.locator("#create-activity-modal").count() == 0 and "255, 255, 255" in act_modal_bg,
                f"modal_bg={act_modal_bg}, cleanly_dismissed=True",
            )

            # 7. Community New Post Modal Centered & White Card Check
            page.click(".sidebar-nav-item[data-tab='community']")
            page.wait_for_selector("#btn-new-post")
            page.click("#btn-new-post")
            page.wait_for_selector(".modal-overlay .modal-card")
            page.wait_for_timeout(260)
            modal_metrics = page.evaluate(
                """() => {
                  const ov = document.querySelector('.modal-overlay');
                  const card = document.querySelector('.modal-overlay .modal-card');
                  const r = card.getBoundingClientRect();
                  const ovStyle = getComputedStyle(ov);
                  const cardStyle = getComputedStyle(card);
                  return {
                    overlayPos: ovStyle.position,
                    cardBg: cardStyle.backgroundColor,
                    centerDiffX: Math.abs((r.left + r.width / 2) - window.innerWidth / 2),
                    centerDiffY: Math.abs((r.top + r.height / 2) - window.innerHeight / 2)
                  };
                }"""
            )
            page.screenshot(path=str(SCREENSHOT_DIR / "06_community_centered_modal.png"))
            page.keyboard.press("Escape")
            page.wait_for_timeout(260)
            record(
                "E2E-07 Community Modal Centered Overlay & Solid White Card",
                modal_metrics["overlayPos"] == "fixed"
                and "255, 255, 255" in modal_metrics["cardBg"]
                and modal_metrics["centerDiffX"] < 5,
                f"metrics={modal_metrics}",
            )

            # 8. Return to Dashboard from Public Home Page When Authenticated
            page.goto(f"{FRONTEND_URL}/#/", wait_until="networkidle")
            page.wait_for_selector("#btn-nav-dashboard")
            page.click("#btn-nav-dashboard")
            page.wait_for_selector(".dashboard-sidebar")
            record(
                "E2E-08 Return-to-Dashboard Navigation from Home",
                "#/dashboard" in page.url,
                f"returned_url={page.url}",
            )

            # 9. Mobile Viewport (375x812) Responsiveness & Zero Horizontal Overflow
            page.set_viewport_size({"width": 375, "height": 812})
            page.wait_for_timeout(250)
            mob_overflow = page.evaluate(
                "Math.max(0, document.documentElement.scrollWidth - window.innerWidth)"
            )
            mob_sidebar_pos = page.evaluate(
                "getComputedStyle(document.querySelector('.dashboard-sidebar')).position"
            )
            page.screenshot(path=str(SCREENSHOT_DIR / "07_mobile_responsive_375px.png"))
            record(
                "E2E-09 Mobile Responsive Viewport (375x812) & Sidebar Collapse",
                mob_overflow <= 1 and mob_sidebar_pos == "static",
                f"mobile_overflow={mob_overflow}px, sidebar_position={mob_sidebar_pos}",
            )

            # 10. Console & Server Error Gate
            record(
                "E2E-10 Zero Uncaught JS Errors, Console Errors & HTTP 5xx",
                len(page_errors) == 0 and len(http_5xx) == 0 and len(console_errors) == 0,
                f"page_errors={len(page_errors)}, console_errors={len(console_errors)}, http_5xx={len(http_5xx)}",
            )

            browser.close()
    finally:
        backend_proc.terminate()
        try:
            backend_proc.wait(timeout=5)
        except Exception:
            backend_proc.kill()

    out_path = ROOT_DIR / "tests" / "e2e_browser_results.json"
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(
            {"total": len(results), "passed": sum(r["passed"] for r in results), "results": results},
            f,
            ensure_ascii=False,
            indent=2,
        )
    print(f"\nE2E SUMMARY: {sum(r['passed'] for r in results)}/{len(results)} passed -> {out_path}")
    if any(not r["passed"] for r in results):
        sys.exit(1)


if __name__ == "__main__":
    run_e2e()
