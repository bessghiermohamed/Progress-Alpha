"""Headless smoke test of the web app + cloud automation client (Playwright).
Serves Progress-Alpha/www statically, mocks the automation service, and checks:
 - app boots without JS errors (login screen)
 - cloud card hidden when no service URL is configured
 - demo session renders the meals pane without errors
 - a real (non-demo) session enrolls with the expected payload and renders status/expiry states
Usage: python3 automation-worker/test/smoke-cloud-automation.py
"""
import json
import subprocess
import sys
import threading
import time
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2] / "www"
WORKER = "https://progress-alpha-automation.test.workers.dev"
PORT = 8765


def serve():
    handler = partial(SimpleHTTPRequestHandler, directory=str(ROOT))
    handler.log_message = lambda *a, **k: None
    httpd = ThreadingHTTPServer(("127.0.0.1", PORT), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def run(configured=True):
    calls = {"enroll": [], "status": 0, "delete": 0}
    state = {"authExpired": False}

    def handle(route):
        req = route.request
        url = req.url
        if url.endswith("/automation-config.json"):
            body = json.dumps({"baseUrl": WORKER if configured else ""})
            return route.fulfill(status=200, content_type="application/json", body=body)
        if url.startswith(WORKER + "/v1/enroll") and req.method in ("PUT", "POST"):
            calls["enroll"].append(json.loads(req.post_data or "{}"))
            return route.fulfill(status=200, content_type="application/json", body=json.dumps({
                "enrolled": True, "authExpired": False, "lastRunAt": int(time.time() * 1000) - 600000,
                "nextMealAt": int(time.time() * 1000) + 3600000, "nextGradesAt": 0, "mealsEnabled": True,
                "watchEnabled": True, "logs": [{"id": "cloud_1", "at": "2026-12-29 09:00", "date": "2026-12-30",
                                                "mealId": 2, "depotName": "مطعم", "status": "ok", "reason": "", "source": "cloud"}],
                "reachable": {"mesrs": "ok"}, "slots": {"autoBookTime": "12:00", "antiWasteTime": "11:45"}}))
        if url.startswith(WORKER + "/v1/enroll") and req.method == "DELETE":
            calls["delete"] += 1
            return route.fulfill(status=200, content_type="application/json", body='{"ok":true,"deleted":true}')
        if url.startswith(WORKER + "/v1/status"):
            calls["status"] += 1
            return route.fulfill(status=200, content_type="application/json", body=json.dumps({
                "enrolled": True, "authExpired": state["authExpired"], "authExpiredAt": 0,
                "lastRunAt": int(time.time() * 1000) - 600000, "nextMealAt": int(time.time() * 1000) + 3600000,
                "nextGradesAt": 0, "mealsEnabled": True, "watchEnabled": True, "logs": [],
                "reachable": {"mesrs": "ok"}}))
        # everything else network-bound that the app may call → neutral empty responses
        if "/api/" in url or url.endswith("version.json"):
            return route.fulfill(status=404, content_type="application/json", body="{}")
        return route.continue_()

    errors = []
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page()
        page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
        page.on("console", lambda m: errors.append(f"console.{m.type}: {m.text}") if m.type == "error" else None)
        page.route("**/*", handle)
        page.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="domcontentloaded", timeout=60000)
        page.wait_for_selector("#loginView:not(.hidden)", timeout=20000)
        page.click("#loginPolicyCheck")
        page.fill("#loginUser", "1")
        page.fill("#loginPass", "1")
        page.click("#loginBtn")
        page.wait_for_selector("#appShell:not(.hidden)", timeout=20000)
        time.sleep(2)
        # switch to the auto-meals pane (reachable from the meals tab)
        page.evaluate("() => { window.WebetuApp.ui.mealMode = 'auto'; window.WebetuApp.switchTab('meals'); }")
        time.sleep(1)
        card_hidden = page.eval_on_selector("#cloudAutoCard", "el => el.classList.contains('hidden')")
        assert card_hidden == (not configured), f"cloud card hidden={card_hidden} configured={configured}"

        if not configured:
            browser.close()
            return errors, calls

        assert page.eval_on_selector("#cloudAutoCard", "el => el.textContent").find("الأتمتة السحابية") >= 0

        # simulate a real PROGRES session (non-demo) so enrollment actually happens
        page.evaluate("""() => {
          const App = window.WebetuApp;
          App.state.session = { token: 'progres-token-abcdefghijklmnop', uuid: '2217D1234' };
          App.state.profile = { wilaya: '16', residence: null, dia: { id: 9001, ouvertureOffreFormationId: 77, niveauId: 31 } };
          App.state.autoMeals.enabled = true;
          App.state.autoMeals.untilDate = '2027-01-05';
          App.state.autoMeals.plan = { 3: { 2: { enabled: true, depotId: '12' } } };
          App.state.depots = [{ id: 12, nameAR: 'مطعم الجامعة المركزي' }];
          App.saveState();
          App.renderActiveView();
        }""")
        page.evaluate("() => window.WebetuApp.enrollCloudAutomation('test')")
        page.wait_for_timeout(800)
        assert calls["enroll"], "enrollment request sent"
        body = calls["enroll"][0]
        assert body["token"] == "progres-token-abcdefghijklmnop" and body["uuid"] == "2217D1234"
        assert body["mealsEnabled"] is True and body["watchEnabled"] is True
        assert body["diaId"] == "9001" and body["wilaya"] == "16"
        assert body["untilDate"] == "2027-01-05" and body["plan"]["3"]["2"]["enabled"] is True
        assert body["defaultDepotId"] == "12" and body["depotNames"]["12"] == "مطعم الجامعة المركزي"
        assert "password" not in json.dumps(body).lower(), "no password field ever sent"
        st = page.evaluate("() => window.WebetuApp.state.cloudAutomation")
        assert st["enrolled"] is True and st["lastOkAt"] > 0, st
        assert page.evaluate("() => window.WebetuApp.cloudAutomationTakesOver()") is True
        page.wait_for_timeout(500)
        text = page.eval_on_selector("#cloudAutoCard", "el => el.textContent")
        assert "يعمل من السحابة" in text, text
        assert page.evaluate("() => window.WebetuApp.state.autoMeals.logs.some(l => l.id === 'cloud_1' && l.source === 'bg')"), "cloud log merged"

        # service reports the session expired → banner + forced in-app notification
        state["authExpired"] = True
        page.evaluate("() => window.WebetuApp.refreshCloudStatus({ force: true })")
        page.wait_for_timeout(500)
        text = page.eval_on_selector("#cloudAutoCard", "el => el.textContent")
        assert "انتهت جلسة PROGRES في السحابة" in text, text
        assert "تسجيل الدخول مجددًا" in text
        assert page.evaluate("() => window.WebetuApp.state.notifs.some(n => n.title.includes('انتهت جلسة PROGRES'))")
        page.click('[data-action="cloud-relogin"]')
        page.wait_for_selector("#loginView:not(.hidden)", timeout=5000)
        assert page.is_visible("#loginView"), "relogin opens the login screen"

        # turning the switch off → DELETE + device takes over again
        page.evaluate("() => { document.getElementById('appShell').classList.remove('hidden'); document.getElementById('loginView').classList.add('hidden'); window.WebetuApp.ui.mealMode = 'auto'; window.WebetuApp.switchTab('meals'); }")
        time.sleep(0.5)
        page.click("label:has(#cloudAutoToggle)")
        page.wait_for_timeout(800)
        assert calls["delete"] == 1, calls
        assert page.evaluate("() => window.WebetuApp.state.cloudAutomation.enabled") is False
        assert page.evaluate("() => window.WebetuApp.cloudAutomationTakesOver()") is False
        browser.close()
    return errors, calls


def main():
    httpd = serve()
    try:
        errors, _ = run(configured=False)
        print("unconfigured: console errors =", errors)
        assert not errors, errors
        errors, calls = run(configured=True)
        print("configured: enroll calls =", len(calls["enroll"]), "status =", calls["status"], "delete =", calls["delete"])
        print("console errors =", errors)
        assert not errors, errors
        print("SMOKE OK")
    finally:
        httpd.shutdown()


if __name__ == "__main__":
    sys.exit(main())
