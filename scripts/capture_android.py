"""Capture only verified screens of the installed Android app."""
import pathlib
import re
import subprocess
import time
import xml.etree.ElementTree as ET

APP = "com.hallan.pedidocarnes"
OUT = pathlib.Path("screenshots")
OUT.mkdir(exist_ok=True)

def adb(*args, timeout=45):
    return subprocess.run(["adb", *args], check=True, capture_output=True, timeout=timeout).stdout

def launch():
    adb("shell", "input", "keyevent", "KEYCODE_WAKEUP")
    adb("shell", "wm", "dismiss-keyguard")
    adb("shell", "am", "start", "-W", "-n", APP + "/.MainActivity", timeout=60)

def dump():
    adb("shell", "uiautomator", "dump", "/sdcard/italia-window.xml", timeout=25)
    return adb("shell", "cat", "/sdcard/italia-window.xml")

def values(node):
    return (node.get("text", ""), node.get("content-desc", ""))

def tap(node):
    a = [int(n) for n in re.findall(r"\d+", node.get("bounds", ""))]
    if len(a) != 4 or a[2] <= a[0] or a[3] <= a[1]:
        raise RuntimeError("Invalid UI bounds")
    adb("shell", "input", "tap", str((a[0]+a[2])//2), str((a[1]+a[3])//2))

def await_screen(markers, recover_launcher=False):
    deadline = time.monotonic() + 150
    while time.monotonic() < deadline:
        try:
            raw = dump()
            nodes = list(ET.fromstring(raw).iter("node"))
            app_nodes = [n for n in nodes if n.get("package") == APP]
            # A screenshot is valid only if a unique screen marker is visible.
            if any(any(marker in value for marker in markers for value in values(n)) for n in app_nodes):
                return raw, app_nodes
            if recover_launcher:
                launcher_anr = any("Launcher" in v and "responding" in v for n in nodes for v in values(n))
                if launcher_anr:
                    close = next((n for n in nodes if n.get("resource-id") == "android:id/aerr_close"), None)
                    if close is not None:
                        tap(close)
                    adb("shell", "am", "force-stop", "com.google.android.apps.nexuslauncher")
                if not app_nodes:
                    launch()
        except (subprocess.SubprocessError, ET.ParseError) as exc:
            print("UI not ready:", exc, flush=True)
        time.sleep(4)
    raise RuntimeError("Expected app screen not found: " + ", ".join(markers))

def capture(name, raw):
    (OUT / (name + ".xml")).write_bytes(raw)
    png = adb("exec-out", "screencap", "-p")
    if not png.startswith(b"\x89PNG\r\n\x1a\n"):
        raise RuntimeError("Invalid PNG")
    (OUT / (name + ".png")).write_bytes(png)

try:
    adb("shell", "wm", "size", "1080x2400")
    adb("shell", "wm", "density", "420")
    adb("shell", "am", "force-stop", "com.google.android.apps.nexuslauncher")
    launch()
    raw, nodes = await_screen(["Seus dados iniciais", "CENTRAL DO COMPRADOR", "Suas compras"], recover_launcher=True)
    skip = next((n for n in nodes if any("Continuar sem importar" in v for v in values(n))), None)
    if skip is not None:
        capture("ativacao", raw)
        tap(skip)
        raw, nodes = await_screen(["CENTRAL DO COMPRADOR", "Suas compras"])
    capture("home", raw)
    candidates = [n for n in nodes if any(v in ("Tabelas de preços", "Preços") for v in values(n))]
    if not candidates:
        raise RuntimeError("Price navigation is not visible on verified home")
    tap(candidates[0])
    raw, _ = await_screen(["Nova cotação", "Seu histórico de cotações"])
    capture("tabelas", raw)
except Exception:
    diagnostics = pathlib.Path("diagnostics")
    diagnostics.mkdir(exist_ok=True)
    for name, args in [("screen.png", ("exec-out", "screencap", "-p")), ("logcat.txt", ("logcat", "-d", "-t", "600"))]:
        try:
            (diagnostics / name).write_bytes(adb(*args))
        except Exception as exc:
            print("Diagnostic unavailable:", exc)
    raise
