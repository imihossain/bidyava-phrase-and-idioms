"""Voice & tone sheet (1440 wide) — every voice side by side, straight from messages.json."""
from kit import ic, logo_mark
from copy_deck import say, is_critical, DECK, LABEL

S = []
W = DECK["mixWeights"]

VOICES = [
    ("shuddho", "অ", "Standard চলিত", "Everyone · default for instructions", "var(--brand)"),
    ("dhakaiya", "ঢা", "Dhaka", "Everyday Dhaka speech — হইছে, করতাছো", "var(--en)"),
    ("chatgaiya", "চা", "Chittagong", "চাটগাঁইয়া — অইয়ে, তুঁই, ন", "var(--accent-700)"),
    ("sylheti", "সি", "Sylhet", "সিলেটি — বাক্কা, গেছেগি, খিতা", "var(--mix)"),
]

ROWS = [  # (key, vars, also show body)
    ("auth.signup_pitch", {}, False),
    ("auth.welcome_new", {"name": "Rahim"}, False),
    ("auth.login_failed", {"left": 2}, True),
    ("home.greet", {}, False),
    ("home.goal_left", {"n": 3, "streak": 12}, False),
    ("answer.correct", {}, False),
    ("answer.wrong", {}, False),
    ("answer.combo", {"n": 5}, False),
    ("streak.at_risk", {"n": 12}, False),
    ("streak.lost", {}, False),
    ("mission.day_done", {"day": 4, "next": 5}, False),
    ("mission.grace_used", {"left": 1}, True),
    ("exam.passed", {"score": 85}, False),
    ("exam.failed", {"score": 52, "pass": 60}, True),
    ("error.offline", {}, True),
    ("error.server", {}, True),
    ("error.session_expired", {}, True),
    ("empty.saved", {}, False),
]

D = [v[0] for v in VOICES]


def card(d, mono, region, desc, color):
    samples = "".join(f'<div class="bubble">{say(k, d, **vs)}</div>'
                      for k, vs in [("answer.correct", {}), ("answer.wrong", {}), ("error.offline", {})])
    return f'''<div class="card col g12" style="flex:1;padding:20px;min-width:0">
<div class="row g12"><div class="icotile" style="width:52px;height:52px;border-radius:16px;background:var(--surface-2);color:{color};font-size:20px;font-weight:800">{mono}</div>
<div class="grow"><div class="h3">{LABEL[d]} <span class="cap">· {region}</span></div><div class="cap">{desc}</div></div>
<div class="col" style="align-items:flex-end"><b style="font-size:22px;color:{color}">{W[d]:g}%</b><span class="cap" style="font-size:11px">of MIXED</span></div></div>
<div class="col g6">{samples}</div></div>'''


def cell(t, d=None):
    style = ' style="color:var(--ink-3)"' if d == "en" else ""
    return f"<td{style}>{t}</td>"


def matrix():
    head = "<tr><th>Message key</th><th>English</th>" + "".join(f"<th>{LABEL[d]}</th>" for d in D) + "</tr>"
    rows = []
    for key, vs, body in ROWS:
        crit = '<span class="crit">critical</span>' if is_critical(key) else ""
        rows.append(f'<tr><td class="key">{key}{crit}</td>' + cell(say(key, "en", **vs), "en")
                    + "".join(cell(say(key, d, **vs)) for d in D) + "</tr>")
        if body:
            rows.append(f'<tr class="sub"><td class="key">↳ body</td>{cell(say(key, "en", "body", **vs), "en")}'
                        f'<td colspan="4"><span class="lock">{ic("lock", 13, "var(--brand)", 2.4)} always শুদ্ধ</span> '
                        f'{say(key, "shuddho", "body", **vs)}</td></tr>')
    return f'<table class="vm">{head}{"".join(rows)}</table>'


RULES = [
    ("Talk like a friend", "তুমি everywhere (চাটগাঁইয়া তুঁই). No তুই, no insults, no ভাই/আপা — we don't know who's reading."),
    ("Never blame", "“পাসওয়ার্ড মিলল না”, not “তুমি ভুল পাসওয়ার্ড দিয়েছো”. Server trouble is our fault — say so."),
    ("Wrong = hope + next", "Every wrong answer says it will come back and shows the right one."),
    ("Every error has a way out", "Try again · check Wi-Fi · wait N minutes · reset the password by email."),
    ("Critical body = শুদ্ধ", "Wait times, tries left, anything that can't be undone: title in voice, body in শুদ্ধ."),
    ("Content never in dialect", "Idioms, বাগধারা, meanings, examples and certificates stay standard."),
]

rules = "".join(f'<div class="card col g6" style="padding:16px 18px"><div class="h3">{t}</div><div class="cap">{b}</div></div>' for t, b in RULES)

css = '''<style>
.bubble{display:inline-block;align-self:flex-start;padding:7px 12px;border-radius:14px 14px 14px 4px;background:var(--surface-2);font-size:14px;font-weight:600}
.vm{width:100%;border-collapse:separate;border-spacing:0;background:var(--surface);border-radius:18px;overflow:hidden;box-shadow:var(--shadow);font-size:14px;line-height:1.45}
.vm th{background:var(--ink);color:#fff;text-align:left;padding:12px 14px;font-size:13px;font-weight:700}
.vm td{padding:10px 14px;border-top:1px solid var(--line);vertical-align:top}
.vm td.key{font-family:ui-monospace,monospace;font-size:12px;color:var(--ink-2);white-space:nowrap;width:190px}
.vm tr.sub td{background:var(--brand-50);font-size:13px;border-top:1px dashed #BFE0D5}
.crit{display:block;margin-top:4px;width:max-content;font-family:var(--font);font-size:10.5px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:var(--bad);background:var(--bad-50);border-radius:6px;padding:1px 6px}
.lock{display:inline-flex;align-items:center;gap:3px;font-weight:800;color:var(--brand);font-size:12px;margin-right:6px}
</style>'''

html = f'''{css}<div class="sheetdoc" style="gap:34px">
<div class="row between"><div class="row g20">{logo_mark(72)}<div><div style="font-size:40px;font-weight:800;letter-spacing:-.03em">Voice &amp; tone</div>
<div class="body" style="font-size:18px">How the app talks in the Bangla UI · source: <b>packages/shared/copy/messages.json</b> · <span class="bn">বন্ধুর মতো, নিজের ভাষায়</span></div></div></div>
<div class="card row g12" style="padding:14px 18px;background:var(--mix-50);box-shadow:none"><div class="icotile" style="background:var(--mix);width:44px;height:44px">{ic("swap", 22, "#fff", 2.4)}</div>
<div><div class="h3">MIXED (default)</div><div class="cap">Same line all day per user · seed = userId + day + key</div></div></div></div>
<section><h2>Four voices</h2><div class="row g16" style="align-items:stretch">{"".join(card(*v) for v in VOICES)}</div></section>
<section><h2>Rules</h2><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px">{rules}</div></section>
<section><h2>Message matrix · same key, every voice</h2>{matrix()}</section>
<div class="card row g12" style="padding:16px 20px;background:var(--accent-50);box-shadow:none;align-items:flex-start">{ic("help", 22, "var(--accent-700)", 2.4)}
<div class="body" style="color:#6b4a12"><b>Before launch:</b> চাটগাঁইয়া and সিলেটি lines were drafted without a native speaker — each needs a review by someone from that region. Spelling isn't standardised; follow common social-media usage. If a line feels like a caricature, rewrite it.</div></div>
</div>'''

S.append({"id": "00b-voice-tone", "title": "Voice & tone", "note": "Shuddho · Dhakaiya · Chatgaiya · Sylheti · Mixed",
          "html": html, "kind": "system", "size": (1440, 2240)})
