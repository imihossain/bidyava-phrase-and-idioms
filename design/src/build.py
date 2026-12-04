#!/usr/bin/env python3
"""
Build the UI mock-ups:

    python3 design/src/build.py            # html + screenshots + draw.io
    python3 design/src/build.py --no-render  # html + draw.io from existing screenshots

1. writes every screen as HTML        → design/html/<id>.html
2. screenshots them with local Chrome → design/screenshots/<flow>/<id>.png  (@2x)
3. places them step by step in draw.io → docs/diagrams/app-screens.drawio
"""
import base64
import os
import shutil
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, "..", ".."))
DESIGN = os.path.join(ROOT, "design")
HTML_DIR = os.path.join(DESIGN, "html")
SHOT_DIR = os.path.join(DESIGN, "screenshots")
DRAWIO = os.path.join(ROOT, "docs", "diagrams", "app-screens.drawio")
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(ROOT, "docs", "diagrams"))
from generate import Page, save, esc  # noqa: E402
from bn import localize, SCREEN_VOICE, voice_note  # noqa: E402

SCREENS = []
for mod in ("screens_a", "screens_auth", "screens_b", "screens_c", "screens_admin", "screens_cert", "system", "voice_sheet"):
    try:
        SCREENS += __import__(mod).S
    except ModuleNotFoundError as e:
        if e.name != mod:
            raise
BY_ID = {s["id"]: s for s in SCREENS}
SIZES = {"mobile": (390, 844), "admin": (1440, 900), "web": (1440, 1000), "og": (1200, 630), "system": (1440, 3330)}


def size_of(s):
    return s.get("size") or SIZES[s["kind"]]

# ---------------------------------------------------------------------------
# Flows: one draw.io page + one screenshot folder each.
# grid = rows of screen ids (None = empty cell); edges = (from, to, action label)
# ---------------------------------------------------------------------------
FLOWS = [
    {"page": "0. Design System", "folder": "00-design-system", "grid": [["00-design-system"]], "edges": []},
    {"page": "0b. Voice & Tone", "folder": "00-design-system", "grid": [["00b-voice-tone"]], "edges": []},
    {"page": "1. Onboarding & Auth", "folder": "01-onboarding-auth",
     "grid": [["01-splash", "02-onboarding-1", "03-onboarding-2", "04-onboarding-3"],
              ["05-choose-track", "06-level-goal", "07-sign-up", "08-welcome"],
              [None, "07d-forgot-password", "07b-log-in", "07c-login-error"],
              [None, "07e-reset-sent", "07f-new-password", None]],
     "edges": [("01-splash", "02-onboarding-1", "first launch"), ("02-onboarding-1", "03-onboarding-2", "Next"),
               ("03-onboarding-2", "04-onboarding-3", "Next"), ("04-onboarding-3", "05-choose-track", "Get started"),
               ("05-choose-track", "06-level-goal", "Continue"), ("06-level-goal", "07-sign-up", "Continue"),
               ("07-sign-up", "08-welcome", "Create account"), ("07-sign-up", "07b-log-in", "Log in"),
               ("07b-log-in", "07c-login-error", "wrong password"), ("07b-log-in", "07d-forgot-password", "Forgot password?"),
               ("07d-forgot-password", "07e-reset-sent", "Send link"), ("07e-reset-sent", "07f-new-password", "tap email link")],
     "exit": ("08-welcome", "Start → Home (page 2)")},
    {"page": "2. Home & Learn", "folder": "02-home-learn",
     "grid": [["09-home", "10-library", "11-item-list", "12-item-detail"]],
     "edges": [("09-home", "10-library", "Tab: Learn"), ("10-library", "11-item-list", "Tap category"),
               ("11-item-list", "12-item-detail", "Tap item")],
     "exit": ("12-item-detail", "Practice → page 3")},
    {"page": "3. Practice", "folder": "03-practice",
     "grid": [["13-practice-setup", "13b-choose-level", "15-quiz-mcq", "16-answer-correct", "18-fill-blank", "19-match-pairs", "20-practice-summary"],
              [None, "14-flashcard", None, "17-answer-wrong", "37-offline"]],
     "edges": [("13-practice-setup", "13b-choose-level", "Flashcards / Quiz"),
               ("13b-choose-level", "15-quiz-mcq", "Start · Quiz"), ("13b-choose-level", "14-flashcard", "Start · Flashcards"),
               ("15-quiz-mcq", "16-answer-correct", "Check ✓"), ("15-quiz-mcq", "17-answer-wrong", "Check ✗"),
               ("16-answer-correct", "18-fill-blank", "Continue"), ("17-answer-wrong", "18-fill-blank", "Got it"),
               ("18-fill-blank", "19-match-pairs", "next question"), ("19-match-pairs", "20-practice-summary", "last question"),
               ("18-fill-blank", "37-offline", "no internet")]},
    {"page": "4. Exams", "folder": "04-exams",
     "grid": [["21-exam-list", "22-exam-detail", "23-exam-question", "24-exam-submit", "25-exam-result"],
              [None, None, None, "26-answer-review", "27-leaderboard"]],
     "edges": [("21-exam-list", "22-exam-detail", "Tap exam"), ("22-exam-detail", "23-exam-question", "Start exam"),
               ("23-exam-question", "24-exam-submit", "Submit"), ("24-exam-submit", "25-exam-result", "Submit now"),
               ("25-exam-result", "26-answer-review", "Review answers"), ("25-exam-result", "27-leaderboard", "Leaderboard")]},
    {"page": "5. Missions (7 / 15 day)", "folder": "05-missions",
     "grid": [["28-mission-list", "29-mission-detail", "30-mission-today", "31-day-complete", "32-mission-complete"]],
     "edges": [("28-mission-list", "29-mission-detail", "Tap mission"), ("29-mission-detail", "30-mission-today", "Join (free)"),
               ("30-mission-today", "31-day-complete", "All tasks done"), ("31-day-complete", "32-mission-complete", "…last day done")]},
    {"page": "6. Profile & Settings", "folder": "06-profile",
     "grid": [["33-profile", "34-badges", "36-settings", "36b-voice-setting"]],
     "edges": [("33-profile", "34-badges", "See all badges"), ("33-profile", "36-settings", "Settings"),
               ("36-settings", "36b-voice-setting", "Message style")],
     "exit": ("36b-voice-setting", "Profile → Certificates (page 8)")},
    {"page": "8. Certificate & Sharing", "folder": "08-certificate",
     "grid": [["32-mission-complete", "35-certificate", "35b-share-sheet", "35c-shared"],
              [None, None, None, "35d-facebook-paste"]],
     "edges": [("32-mission-complete", "35-certificate", "View certificate"), ("35-certificate", "35b-share-sheet", "Share"),
               ("35b-share-sheet", "35c-shared", "LinkedIn → posted"), ("35b-share-sheet", "35d-facebook-paste", "Facebook")],
     "exit": ("35c-shared", "Link opens → public page (page 9)")},
    {"page": "9. Public verify (web) & link preview", "folder": "09-verify-web",
     "grid": [["S1-og-image", "W2-verify-mobile", "W3-verify-invalid"], ["W1-verify", None, None]],
     "edges": [("S1-og-image", "W2-verify-mobile", "tap post"), ("W2-verify-mobile", "W3-verify-invalid", "wrong ID")]},
    {"page": "7. Admin Panel (web)", "folder": "07-admin",
     "grid": [["A1-dashboard", "A2-items", "A3-item-editor"], ["A4-bulk-import", "A5-question-generator", None],
              ["A6-exam-builder", "A7-mission-builder", None]],
     "edges": [("A1-dashboard", "A2-items", "Items"), ("A2-items", "A3-item-editor", "Edit item"),
               ("A2-items", "A4-bulk-import", "Import CSV"), ("A3-item-editor", "A5-question-generator", "Generate questions"),
               ("A1-dashboard", "A6-exam-builder", "Exams"), ("A6-exam-builder", "A7-mission-builder", "Missions")]},
]

FLOWS.sort(key=lambda f: f["page"])  # draw.io page order


def folder_of(sid):
    for f in FLOWS:
        if any(sid in row for row in f["grid"]):
            return f["folder"]
    return "99-other"


def write_html():
    os.makedirs(HTML_DIR, exist_ok=True)
    missing = {}
    for s in SCREENS:
        w, h = size_of(s)
        body, lang = s["html"], "en"
        if s["kind"] == "mobile" and not s.get("en"):  # the app ships in Bangla; mock-ups are written in English and localized here
            miss = set()
            body, lang = localize(body, SCREEN_VOICE.get(s["id"], "shuddho"), miss), "bn"
            if miss:
                missing[s["id"]] = sorted(miss)
        doc = (f'<!doctype html><html lang="{lang}"><head><meta charset="utf-8"><title>{s["title"]}</title>'
               f'<script>if(location.search.indexOf("still")>-1)document.documentElement.classList.add("still")</script><link rel="stylesheet" href="../src/app.css"><style>html,body{{width:{w}px;height:{h}px;overflow:hidden}}</style>'
               f'</head><body>{body}</body></html>')
        with open(os.path.join(HTML_DIR, f'{s["id"]}.html'), "w", encoding="utf-8") as fh:
            fh.write(doc)
    write_gallery()
    print(f"html: {len(SCREENS)} screens → {os.path.relpath(HTML_DIR, ROOT)} (+ index.html gallery, live animations)")
    for sid, words in missing.items():
        print(f"  untranslated in {sid}: {words}")


def _gallery_cell(i):
    s = BY_ID[i]
    if s["kind"] == "mobile":
        return (f'<figure><iframe src="{i}.html" width="390" height="844" loading="lazy" title="{i}"></iframe>'
                f'<figcaption><b>{i}</b> {s["title"]}</figcaption></figure>')
    w, h = size_of(s)
    k = 640 / w
    return (f'<figure style="width:640px"><iframe src="{i}.html" loading="lazy" title="{i}" style="width:{w}px;height:{h}px;'
            f'transform:scale({k:.4f});margin:0 {640 - w}px {h * k - h:.0f}px 0;border-radius:{12 / k:.0f}px"></iframe>'
            f'<figcaption><b>{i}</b> {s["title"]}</figcaption></figure>')


def write_gallery():
    """design/html/index.html — every mobile screen live (animations on), grouped by flow. Screenshots use ?still."""
    sec = []
    for f in FLOWS:
        ids = [i for row in f["grid"] for i in row if i and BY_ID.get(i, {}).get("kind") in ("mobile", "web", "og")]
        if not ids:
            continue
        cells = "".join(_gallery_cell(i) for i in ids)
        sec.append(f'<h2>{f["page"]}</h2><div class="grid">{cells}</div>')
    css = ("body{margin:0;padding:32px 24px 64px;background:#F2F2F7;font:15px/1.4 -apple-system,system-ui,sans-serif;color:#1C1C1E}"
           "h1{font-size:34px;margin:0 0 4px}p{color:#5E5E63;margin:0 0 24px}h2{font-size:22px;margin:40px 0 14px}"
           ".grid{display:flex;flex-wrap:wrap;gap:28px}figure{margin:0;width:312px}"
           "iframe{border:0;width:390px;height:844px;transform:scale(.8);transform-origin:0 0;margin:0 0 -169px;border-radius:44px;"
           "box-shadow:0 20px 50px rgba(0,0,0,.14);background:#fff}figcaption{font-size:13px;color:#5E5E63;margin-top:10px}"
           "@media (prefers-color-scheme:dark){body{background:#000;color:#F2F2F7}p,figcaption{color:#8E8E93}}")
    doc = (f'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
           f'<title>Phrase & Idioms — Live Screens</title><style>{css}</style></head><body><h1>Live screens</h1>'
           f'<p>Animations play here. Each screen file opened with <code>?still</code> shows the resting frame used in the screenshots.</p>'
           f'{"".join(sec)}</body></html>')
    with open(os.path.join(HTML_DIR, "index.html"), "w", encoding="utf-8") as fh:
        fh.write(doc)


def _shot(s):
    w, h = size_of(s)
    out_dir = os.path.join(SHOT_DIR, folder_of(s["id"]))
    os.makedirs(out_dir, exist_ok=True)
    out = os.path.join(out_dir, f'{s["id"]}.png')
    profile = tempfile.mkdtemp(prefix="pi-chrome-")  # one profile per Chrome so they can run side by side
    try:
        subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--no-first-run",
                        "--no-default-browser-check", "--allow-file-access-from-files", "--force-prefers-reduced-motion",
                        f"--user-data-dir={profile}", "--force-device-scale-factor=2",
                        f"--window-size={w},{h}", f"--screenshot={out}",
                        "file://" + os.path.join(HTML_DIR, f'{s["id"]}.html') + "?still"],
                       check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=90)
    finally:
        shutil.rmtree(profile, ignore_errors=True)
    print("  shot", os.path.relpath(out, ROOT), flush=True)


def render(only=None, workers=4):
    todo = [s for s in SCREENS if not only or s["id"] in only]
    with ThreadPoolExecutor(workers) as pool:
        list(pool.map(_shot, todo))


def thumb_b64(sid):
    """1× JPEG of the screenshot, base64 — embedded in draw.io so the file is self-contained."""
    src = os.path.join(SHOT_DIR, folder_of(sid), f"{sid}.png")
    w, h = size_of(BY_ID[sid])
    cache = os.path.join(ROOT, "design", ".cache")
    os.makedirs(cache, exist_ok=True)
    dst = os.path.join(cache, f"{sid}.jpg")
    r = subprocess.run(["sips", "-s", "format", "jpeg", "-s", "formatOptions", "82", "-Z", str(max(w, h)), src,
                        "--out", dst], capture_output=True, text=True)
    if r.returncode or not os.path.exists(dst):
        raise RuntimeError(f"sips failed for {sid}: {r.stderr or r.stdout}")
    with open(dst, "rb") as fh:
        return base64.b64encode(fh.read()).decode()


# display sizes on the draw.io canvas
DISPLAY_W = {"mobile": 300, "admin": 760, "web": 760, "og": 640, "system": 1100}
GAP_X = {"mobile": 150, "admin": 160, "web": 160, "og": 150, "system": 0}
GAP_Y = 190


def build_drawio():
    pages = []
    for fi, flow in enumerate(FLOWS):
        ids_in = [sid for row in flow["grid"] for sid in row if sid]
        if not all(sid in BY_ID for sid in ids_in):
            continue
        p = Page(f"scr{fi}", flow["page"])
        kind = BY_ID[ids_in[0]]["kind"]

        def disp(sid):
            k = BY_ID[sid]["kind"]
            sw_, sh_ = size_of(BY_ID[sid])
            return DISPLAY_W[k], round(DISPLAY_W[k] * sh_ / sw_)

        pad = 10 if kind != "system" else 0
        gx = GAP_X[kind]
        ncols = max(len(row) for row in flow["grid"])
        col_w = [max([disp(row[c])[0] for row in flow["grid"] if c < len(row) and row[c]] or [DISPLAY_W[kind]]) + 2 * pad + gx
                 for c in range(ncols)]
        row_h = [max([disp(sid)[1] for sid in row if sid] or [0]) + 2 * pad + GAP_Y for row in flow["grid"]]
        col_x = [40 + sum(col_w[:c]) for c in range(ncols + 1)]
        row_y = [150 + sum(row_h[:r]) for r in range(len(row_h))]
        p.vertex(f'<b><span style="font-size:24px">{esc(flow["page"])}</span></b><br>'
                 f'<span style="font-size:13px;color:#666">Phrase &amp; Idioms · UI design · screenshots in '
                 f'design/screenshots/{flow["folder"]}/</span>',
                 40, 20, 1100, 64, "text;html=1;align=left;verticalAlign=top;whiteSpace=wrap;")
        cell = {}
        step = 0
        for r, row in enumerate(flow["grid"]):
            for c, sid in enumerate(row):
                if not sid:
                    continue
                step += 1
                s = BY_ID[sid]
                dw, dh = disp(sid)
                x, y = col_x[c], row_y[r]
                # step badge + title above the frame
                if kind != "system":
                    p.vertex(str(step), x, y - 46, 34, 34,
                             "ellipse;html=1;fillColor=#0E7C66;strokeColor=none;fontColor=#ffffff;fontStyle=1;fontSize=15;")
                    p.vertex(f"<b>{esc(s['title'])}</b>", x + 42, y - 50, dw + 2 * pad - 42, 42,
                             "text;html=1;align=left;verticalAlign=middle;whiteSpace=wrap;fontSize=15;")
                # device frame
                frame_style = ("rounded=1;arcSize=9;html=1;fillColor=#1B1A2E;strokeColor=none;shadow=1;"
                               if s["kind"] == "mobile" else
                               "rounded=1;arcSize=2;html=1;fillColor=#E8E2D6;strokeColor=none;shadow=1;")
                if kind != "system":
                    cell[sid] = p.vertex("", x, y, dw + 2 * pad, dh + 2 * pad, frame_style)
                img = p.vertex("", x + pad, y + pad, dw, dh,
                               "shape=image;html=1;imageAspect=0;aspect=fixed;verticalLabelPosition=bottom;"
                               f"image=data:image/jpeg,{thumb_b64(sid)};")
                cell.setdefault(sid, img)
                if kind != "system":
                    p.vertex(esc(s["note"] + voice_note(sid)), x, y + dh + 2 * pad + 8, dw + 2 * pad, 40,
                             "text;html=1;align=center;verticalAlign=top;whiteSpace=wrap;fontSize=12;fontColor=#555555;")
        for a, b, label in flow["edges"]:
            p.edge(cell[a], cell[b],
                   "edgeStyle=orthogonalEdgeStyle;rounded=1;html=1;endArrow=block;endFill=1;strokeColor=#0E7C66;"
                   "strokeWidth=2.5;fontSize=13;fontStyle=1;fontColor=#0E7C66;labelBackgroundColor=#ffffff;",
                   esc(label))
        if flow.get("exit"):
            sid, label = flow["exit"]
            r = next(i for i, row in enumerate(flow["grid"]) if sid in row)
            c = flow["grid"][r].index(sid)
            dw, dh = disp(sid)
            x, y = col_x[c] + dw + 2 * pad + 40, row_y[r] + dh / 2
            ex = p.vertex(f"<b>{esc(label)}</b>", x, y - 28, 220, 56,
                          "shape=hexagon;perimeter=hexagonPerimeter2;size=0.08;html=1;whiteSpace=wrap;"
                          "fillColor=#E4F3EE;strokeColor=#0E7C66;fontColor=#095C4C;fontSize=13;")
            p.edge(cell[sid], ex, "edgeStyle=orthogonalEdgeStyle;html=1;endArrow=block;endFill=1;strokeColor=#0E7C66;"
                                  "strokeWidth=2.5;dashed=1;")
        pages.append(p)
    save(DRAWIO, pages)


if __name__ == "__main__":
    write_html()
    if "--no-render" not in sys.argv:
        only = [a for a in sys.argv[1:] if not a.startswith("--")]
        render(only or None)
    build_drawio()
