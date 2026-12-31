"""Make pictures with the local picture AI (FLUX.2 klein 4B, Apache 2.0) through ComfyUI on 127.0.0.1:8188.

Nothing leaves this PC. Start the server first (see art/README.md).

  python flux.py jobs.json [--only name,name] [--force]

jobs.json = {"style": {"key": "text"}, "jobs": [{"name": "mug", "prompt": "... {key} ...", "seed": 1,
             "size": "1024x1024", "refs": ["other.png"], "cut": true}]}
Pictures go to art/raw/<name>.png. With "cut" the background remover (BiRefNet, MIT) also writes <name>.mask.png.
Finished pictures are skipped, so the run can be stopped and started again at any time. When the picture AI is away for a
moment (start_ai.py restarts it when memory runs low), this waits and tries the same picture again.
"""
import argparse, hashlib, json, os, shutil, sys, time, urllib.error, urllib.request

URL = "http://127.0.0.1:8188"
COMFY = os.environ.get("COMFY_HOME", os.path.expanduser(r"~\tools\ComfyUI_windows_portable\ComfyUI"))
HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(os.path.dirname(HERE), "raw")


def call(path, data=None):
    body = json.dumps(data).encode() if data is not None else None
    req = urllib.request.Request(URL + path, data=body, headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            return json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as e:
        raise RuntimeError("ComfyUI refused: " + e.read().decode()[:2000])


def awake(minutes=6):
    """Waits until the picture AI answers."""
    t = time.time()
    while time.time() - t < minutes * 60:
        try:
            return call("/system_stats")
        except OSError:
            time.sleep(1.5)
    raise RuntimeError("the picture AI does not answer")


def put(path):
    raw = open(path, "rb").read()
    name = "om_%s%s" % (hashlib.md5(raw).hexdigest()[:12], os.path.splitext(path)[1])
    os.makedirs(os.path.join(COMFY, "input"), exist_ok=True)
    shutil.copy2(path, os.path.join(COMFY, "input", name))
    return name


def node(kind, **inputs):
    return {"class_type": kind, "inputs": inputs}


def graph(prompt, refs, seed, w, h, cut, steps=4):
    g = {"unet": node("UNETLoader", unet_name="flux-2-klein-4b.safetensors", weight_dtype="default"),
         "clip": node("CLIPLoader", clip_name="qwen_3_4b_fp4_flux2.safetensors", type="flux2", device="default"),
         "vae": node("VAELoader", vae_name="flux2-vae.safetensors"),
         "pos": node("CLIPTextEncode", clip=["clip", 0], text=prompt),
         "neg": node("ConditioningZeroOut", conditioning=["pos", 0]),
         "noise": node("RandomNoise", noise_seed=seed),
         "samp": node("KSamplerSelect", sampler_name="euler"),
         "sig": node("Flux2Scheduler", steps=steps, width=w, height=h),
         "lat": node("EmptyFlux2LatentImage", width=w, height=h, batch_size=1)}
    pos, neg = ["pos", 0], ["neg", 0]
    for i, r in enumerate(refs):
        g[f"img{i}"] = node("LoadImage", image=put(r))
        g[f"fit{i}"] = node("ImageScaleToTotalPixels", image=[f"img{i}", 0], upscale_method="lanczos", megapixels=1.0, resolution_steps=1)
        g[f"enc{i}"] = node("VAEEncode", pixels=[f"fit{i}", 0], vae=["vae", 0])
        g[f"p{i}"] = node("ReferenceLatent", conditioning=pos, latent=[f"enc{i}", 0])
        g[f"n{i}"] = node("ReferenceLatent", conditioning=neg, latent=[f"enc{i}", 0])
        pos, neg = [f"p{i}", 0], [f"n{i}", 0]
    g["guide"] = node("CFGGuider", model=["unet", 0], positive=pos, negative=neg, cfg=1.0)
    g["go"] = node("SamplerCustomAdvanced", noise=["noise", 0], guider=["guide", 0], sampler=["samp", 0], sigmas=["sig", 0], latent_image=["lat", 0])
    g["dec"] = node("VAEDecode", samples=["go", 0], vae=["vae", 0])
    g["save"] = node("SaveImage", images=["dec", 0], filename_prefix="om/p")
    if cut:
        g["bgm"] = node("LoadBackgroundRemovalModel", bg_removal_name="birefnet.safetensors")
        g["mask"] = node("RemoveBackground", bg_removal_model=["bgm", 0], image=["dec", 0])
        g["mimg"] = node("MaskToImage", mask=["mask", 0])
        g["msave"] = node("SaveImage", images=["mimg", 0], filename_prefix="om/m")
    return g


def wait(pid):
    while True:
        h = call("/history/" + pid)
        if pid in h:
            st = h[pid]["status"]
            if st.get("status_str") == "error":
                for kind, m in st["messages"]:
                    if kind == "execution_error":
                        raise RuntimeError("%s: %s" % (m["node_type"], m["exception_message"]))
                raise RuntimeError(json.dumps(st)[:1500])
            return h[pid]["outputs"]
        time.sleep(0.5)


def fetch(entry, dst):
    im = entry["images"][0]
    shutil.move(os.path.join(COMFY, "output", im["subfolder"], im["filename"]), dst)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("jobs")
    ap.add_argument("--only", default="")
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--out", default=RAW)
    a = ap.parse_args()
    spec = json.load(open(a.jobs, encoding="utf-8"))
    os.makedirs(a.out, exist_ok=True)
    only = set(x for x in a.only.split(",") if x)
    todo = [j for j in spec["jobs"] if not only or j["name"] in only]
    done = 0
    t_all = time.time()
    for j in todo:
        dst = os.path.join(a.out, j["name"] + ".png")
        if os.path.exists(dst) and not a.force:
            continue
        text = j["prompt"]
        for _ in range(2):
            for k, v in spec.get("style", {}).items():
                text = text.replace("{%s}" % k, v)
        w, h = map(int, j.get("size", spec.get("size", "1024x1024")).split("x"))
        refs = [r if os.path.isabs(r) else os.path.join(a.out, r) for r in j.get("refs", [])]
        cut = j.get("cut", spec.get("cut", False))
        t = time.time()
        try:
            for attempt in range(4):
                try:
                    awake()
                    res = wait(call("/prompt", {"prompt": graph(text, refs, j.get("seed", 1), w, h, cut)})["prompt_id"])
                    break
                except OSError:                      # it was stopped in the middle of this picture
                    if attempt == 3:
                        raise
            if cut:
                fetch(res["msave"], dst.replace(".png", ".mask.png"))
            fetch(res["save"], dst)
            done += 1
            print("%s  %.0f s" % (j["name"], time.time() - t), flush=True)
        except Exception as e:                       # one bad picture must not stop the whole run
            print("FAILED %s: %s" % (j["name"], str(e)[:400]), flush=True)
    print("made %d of %d in %.0f s" % (done, len(todo), time.time() - t_all), flush=True)


if __name__ == "__main__":
    main()
