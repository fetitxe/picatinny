"""Sample only the temporary Chrome instance identified by Playwright."""
import json
import sys
import threading

import psutil

browser = psutil.Process(int(sys.argv[1]))
if (browser.name().lower() not in ("chrome.exe", "chrome", "google-chrome") or
        "--remote-debugging-pipe" not in browser.cmdline() or
        not any(arg.startswith("--headless") for arg in browser.cmdline())):
    raise RuntimeError("Not a Chrome test instance")

# Restrict the dedicated temporary instance before any pages or workers are
# created. Never change affinity on the caller, the OS or other browser sessions.
if "limited" in sys.argv:
    core = browser.cpu_affinity()[0]
    browser.cpu_affinity([core])


def sample():
    rss = private = 0
    for p in [browser, *browser.children(recursive=True)]:
        try:
            stats = p.memory_info()
            rss += stats.rss
            private += getattr(stats, "private", 0)
        except psutil.NoSuchProcess:
            continue
    return rss, private


def answer(data):
    print(json.dumps(data), flush=True)


stop = threading.Event()
answer({"ready": True, "cores": len(browser.cpu_affinity()), "psutil": psutil.__version__})
for line in sys.stdin:
    if line.strip() != "start":
        raise RuntimeError("Expected start")
    first = sample()
    readings = [first]
    def collect():
        while not stop.wait(.02):
            readings.append(sample())
    thread = threading.Thread(target=collect)
    thread.start()
    answer({"started": True})
    if sys.stdin.readline().strip() != "end":
        stop.set()
        break
    stop.set()
    thread.join()
    stop.clear()
    readings.append(sample())
    answer(dict(samples=len(readings), rssBefore=first[0], privateBefore=first[1],
                rssPeak=max(r[0] for r in readings), privatePeak=max(r[1] for r in readings),
                rssEnd=readings[-1][0], privateEnd=readings[-1][1]))
