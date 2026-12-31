"""Starts the local picture AI (ComfyUI, only this PC can reach it) and watches the memory of the PC while it draws.

  python art/tools/start_ai.py [GB that must stay free]          stop it with Ctrl-C, or with a file art/raw/ai.stop

The picture AI needs more memory with every picture. When less than that is left for all other programs it is stopped at
once, and started again as soon as there is room. flux.py waits for it and goes on where it stopped.
"""
import ctypes, os, subprocess, sys, time

HOME = os.path.expanduser(r"~\tools")
RAW = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "raw")
STOP = os.path.join(RAW, "ai.stop")
keep = float(sys.argv[1]) if len(sys.argv) > 1 else 2.0


class Memory(ctypes.Structure):
    _fields_ = [("size", ctypes.c_ulong), ("load", ctypes.c_ulong)] + [(n, ctypes.c_ulonglong) for n in ("ram", "ram_free", "page", "page_free", "virt", "virt_free", "ext")]


def free():
    m = Memory(size=ctypes.sizeof(Memory))
    ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(m))
    return m.page_free / 2 ** 30


def run():
    """True when it was stopped because memory ran low."""
    root = os.path.join(HOME, "ComfyUI_windows_portable")
    flags = ["--windows-standalone-build", "--listen", "127.0.0.1", "--port", "8188", "--disable-auto-launch", "--disable-api-nodes", "--disable-pinned-memory",
             "--cache-none", "--vram-headroom", os.environ.get("HEADROOM", "2.6"), "--extra-model-paths-config", os.path.join(HOME, "ai-models", "extra_model_paths.yaml")]
    with open(os.path.join(RAW, "ai.log"), "w", encoding="utf-8", errors="replace") as log:
        ai = subprocess.Popen([os.path.join(root, "python_embeded", "python.exe"), "-s", os.path.join("ComfyUI", "main.py")] + flags, cwd=root, stdout=log, stderr=log)
        print("%s picture AI started, %.1f GB free" % (time.strftime("%H:%M:%S"), free()), flush=True)
        low = 99.0
        try:
            while ai.poll() is None and not os.path.exists(STOP):
                now = free()
                low = min(low, now)
                if now < keep:
                    return True
                time.sleep(0.3)
            return False
        finally:
            if ai.poll() is None:
                ai.kill()
                ai.wait()
            print("%s picture AI stopped, lowest free memory %.1f GB" % (time.strftime("%H:%M:%S"), low), flush=True)


if __name__ == "__main__":
    if os.path.exists(STOP):
        os.remove(STOP)
    while run() and not os.path.exists(STOP):
        t = time.time()
        while free() < keep + 6 and time.time() - t < 600 and not os.path.exists(STOP):
            time.sleep(1)
