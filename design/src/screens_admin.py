"""Admin panel (web, 1440×900) — content, exams, missions."""
from kit import ic, tag, tg, progress, logo_mark, sym

S = []


def add(sid, title, note, html):
    S.append({"id": sid, "title": title, "note": note, "html": html, "kind": "admin"})


NAV = [("OVERVIEW", None, None, None),
       ("dashboard", "Dashboard", "grid", None),
       ("CONTENT", None, None, None),
       ("items", "Items", "book", "1,842"), ("categories", "Categories", "tag", "36"),
       ("questions", "Question bank", "layers", "6,120"), ("import", "Bulk import", "upload", None),
       ("ENGAGE", None, None, None),
       ("exams", "Exams", "clipboard", "48"), ("missions", "Missions", "flag", "12"), ("badges", "Badges", "award", "24"),
       ("PEOPLE", None, None, None),
       ("users", "Users", "users", "24.6k"), ("reports", "Reports", "chart", None)]


def side(active):
    out = [f'<div class="brandrow">{logo_mark(32)}<span>Phrase &amp; Idioms</span><span class="tag" style="margin-left:auto;font-size:10px;background:var(--brand-50);color:var(--brand-700)">ADMIN</span></div>']
    for key, label, icon, count in NAV:
        if label is None:
            out.append(f'<div class="sec">{key}</div>')
            continue
        c = f'<span class="count">{count}</span>' if count else ""
        out.append(f'<div class="nav{" on" if key == active else ""}">{ic(icon, 18)}<span>{label}</span>{c}</div>')
    out.append(f'''<div style="margin-top:auto;display:flex;align-items:center;gap:10px;padding:12px 8px;border-top:1px solid rgba(255,255,255,.08)">
<div class="avatar" style="width:34px;height:34px;font-size:13px">SA</div><div style="flex:1"><div style="color:var(--ink);font-size:13px;font-weight:700">Sumaiya A.</div><div style="font-size:11px;color:var(--ink-3)">Content editor</div></div>{ic("logout", 16)}</div>''')
    return f'<div class="side">{"".join(out)}</div>'


def page(active, crumb, title, actions, body):
    return f'''<div class="admin">{side(active)}<div class="main">
<div class="ahead"><div class="col" style="gap:2px"><div class="crumb">{crumb}</div><div class="t">{title}</div></div><div class="grow"></div>{actions}</div>
<div class="abody">{body}</div></div></div>'''


def btn(label, icon=None, cls=""):
    return f'<div class="btn {cls}">{ic(icon, 16) if icon else ""}{label}</div>'


def search(ph, w=320):
    return f'<div class="input" style="height:40px;width:{w}px;font-size:13.5px;border-radius:11px">{ic("search", 16)} {ph}</div>'


def status_tag(s):
    return {"Published": tg("ok", "Published"), "Draft": tg("gray", "Draft"), "Review": tg("warn", "In review")}[s]


# =====================================================================
# A1 Dashboard
# =====================================================================
def kpi(label, value, delta, up=True, icon="users"):
    col = "var(--ok)" if up else "var(--bad)"
    return f'''<div class="kpi"><div class="row between"><span class="cap" style="font-weight:700">{label}</span>
<span class="icotile" style="width:34px;height:34px;border-radius:10px;background:var(--brand-50)">{ic(icon, 17, "var(--brand)")}</span></div>
<b>{value}</b><span class="cap"><span style="color:{col};font-weight:800">{"▲" if up else "▼"} {delta}</span> vs last week</span></div>'''


dau = [3.1, 3.4, 3.2, 3.8, 4.1, 3.9, 4.4, 4.6, 4.3, 4.9, 5.2, 5.0, 5.6, 5.9, 5.7, 6.2, 6.6, 6.3, 6.9, 7.2, 7.0, 7.6, 7.9, 8.1, 7.8, 8.4, 8.8, 9.1, 8.9, 9.4]
W, H, PAD = 720, 230, 8
mx = 10


def pts(series, scale=1.0):
    return " ".join(f"{PAD + i * (W - 2 * PAD) / (len(series) - 1):.1f},{H - PAD - v * scale / mx * (H - 2 * PAD):.1f}" for i, v in enumerate(series))


line = pts(dau)
area = f"{PAD},{H - PAD} {line} {W - PAD},{H - PAD}"
line2 = pts([v * 0.42 for v in dau])
grid = "".join(f'<line x1="0" x2="{W}" y1="{y}" y2="{y}" stroke="#EEE9DF" stroke-dasharray="3 4"/>' for y in (40, 95, 150, 205))
chart = f'''<svg width="100%" viewBox="0 0 {W} {H}" preserveAspectRatio="none" style="height:{H}px;display:block">{grid}
<defs><linearGradient id="g" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#0E7C66" stop-opacity=".22"/><stop offset="1" stop-color="#0E7C66" stop-opacity="0"/></linearGradient></defs>
<polygon points="{area}" fill="url(#g)"/><polyline points="{line}" fill="none" stroke="#0E7C66" stroke-width="2.5" stroke-linejoin="round"/>
<polyline points="{line2}" fill="none" stroke="#F5A524" stroke-width="2.5" stroke-linejoin="round"/></svg>'''

track_split = [("English", 46, "var(--en)"), ("Mixed", 31, "var(--mix)"), ("বাংলা", 23, "var(--bn)")]
health = [("Items missing BN meaning", 14, "warn"), ("Items without audio", 212, "gray"), ("Questions pending review", 38, "warn"),
          ("Reported by users", 6, "bad")]
top_m = [(("book", "brand"), "১৫ দিনের বাগধারা চ্যালেঞ্জ", "8,214", 71), (("flag", "blue"), "7-Day English Starter", "6,930", 78),
         (("target", "orange"), "15-Day IELTS Idioms", "5,602", 54), (("swap", "purple"), "Idioms ⇄ বাগধারা Bridge", "3,118", 66)]

add("A1-dashboard", "Admin — dashboard", "KPIs, DAU, track split, content health, top missions",
    page("dashboard", "Overview", "Dashboard",
         f'<div class="seg" style="width:300px"><div>Today</div><div class="on">30 days</div><div>90 days</div></div>{btn("Export", "download", "sec")}',
         f'''<div class="row g16">{kpi("Daily active users", "9,412", "12.4%")}{kpi("New sign-ups", "1,286", "8.1%", icon="plus")}
{kpi("Exam attempts", "4,930", "21%", icon="clipboard")}{kpi("Mission completion", "68%", "2.3%", False, "flag")}</div>
<div class="row g16" style="align-items:stretch">
  <div class="panel" style="flex:1.6"><div class="row between"><div><div class="h3">Active users</div><div class="cap">Last 30 days · thousands</div></div>
    <div class="row g16 cap"><span class="row g6"><i style="width:10px;height:10px;border-radius:3px;background:var(--brand)"></i>Daily active</span><span class="row g6"><i style="width:10px;height:10px;border-radius:3px;background:var(--accent)"></i>Practised ≥ 10</span></div></div>
    {chart}<div class="row between cap" style="font-size:11px"><span>4 Nov</span><span>11 Nov</span><span>18 Nov</span><span>25 Nov</span><span>3 Dec</span></div></div>
  <div class="panel" style="flex:1"><div class="h3">Learners by track</div>
    <div class="row" style="height:14px;border-radius:7px;overflow:hidden">{"".join(f'<div style="width:{p}%;background:{c}"></div>' for _, p, c in track_split)}</div>
    {"".join(f'<div class="row between"><span class="row g8 body" style="color:var(--ink)"><i style="width:10px;height:10px;border-radius:3px;background:{c}"></i><span class="{"bn" if n == "বাংলা" else ""}">{n}</span></span><b>{p}%</b></div>' for n, p, c in track_split)}
    <div class="divider"></div><div class="h3">Content health</div>
    {"".join(f'<div class="row between"><span class="body" style="color:var(--ink-2)">{n}</span>{tg(c, str(v))}</div>' for n, v, c in health)}</div>
</div>
<div class="panel"><div class="row between"><div class="h3">Top missions</div><span class="cap brand-t" style="font-weight:700">View all</span></div>
<table class="tbl"><tr><th>Mission</th><th>Joined</th><th style="width:300px">Completion</th><th>Status</th></tr>
{"".join(f'<tr><td><span class="row g10">{sym(e[0], e[1], 26)}<b class="{"bn" if any(0x980 <= ord(ch) <= 0x9ff for ch in n) else ""}">{n}</b></span></td><td>{j}</td><td><div class="row g10"><div class="grow">{progress(c)}</div><b>{c}%</b></div></td><td>{tg("ok", "Live")}</td></tr>' for e, n, j, c in top_m[:3])}</table></div>'''))

# =====================================================================
# A2 Items
# =====================================================================
items = [("EN", "Over the moon", "IDIOM", "অত্যন্ত খুশি; আনন্দে আত্মহারা", "Emotions", "Beginner", "Published", "ok", 3),
         ("BN", "ডুমুরের ফুল", "BAGDHARA", "Something very rare", "Time", "Intermediate", "Published", "ok", 2),
         ("EN", "Bite the bullet", "IDIOM", "কষ্টকর কিছু সাহসের সাথে মেনে নেওয়া", "Courage", "Intermediate", "Published", "ok", 4),
         ("BN", "কূপমণ্ডূক", "BAGDHARA", "A person with narrow outlook", "Character", "Advanced", "Review", "warn", 1),
         ("EN", "Spill the beans", "IDIOM", "গোপন কথা ফাঁস করা", "Secrets", "Beginner", "Published", "ok", 3),
         ("BN", "ভিজে বিড়াল", "BAGDHARA", "A hypocrite; wolf in sheep’s clothing", "Character", "Intermediate", "Published", "ok", 2),
         ("EN", "Break the ice", "PHRASE", "জড়তা কাটানো", "Social", "Beginner", "Draft", "gray", 0),
         ("BN", "গোবর গণেশ", "BAGDHARA", "A good-for-nothing", "Character", "Beginner", "Published", "ok", 2),
         ("EN", "Under the weather", "IDIOM", "অসুস্থ বোধ করা", "Health", "Beginner", "Published", "ok", 3),
         ("BN", "আকাশ কুসুম", "BAGDHARA", "Daydream; castle in the air", "Dreams", "Intermediate", "Draft", "gray", 1)]


def isbn(t):
    return any(0x0980 <= ord(ch) <= 0x09FF for ch in t)


rows = "".join(f'''<tr><td><div class="check{" on" if i == 3 else ""}" style="width:18px;height:18px;border-radius:5px">{ic("check", 11, "#fff", 3) if i == 3 else ""}</div></td>
<td><b class="{"bn" if isbn(t) else ""}" style="font-size:14px">{t}</b></td><td>{tag(lng)}</td><td><span class="cap" style="font-weight:700;font-size:11px">{ty}</span></td>
<td class="{"bn" if isbn(m) else ""}" style="color:var(--ink-2);max-width:280px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{m}</td><td>{c}</td><td>{lv}</td>
<td>{"".join("●" for _ in range(q)) or "—"}<span class="cap"> {q}</span></td><td>{status_tag(st)}</td><td>{ic("more", 16, "var(--ink-3)")}</td></tr>'''
               for i, (lng, t, ty, m, c, lv, st, _, q) in enumerate(items))
rows = rows.replace("●", '<i style="display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--brand);margin-right:2px"></i>')
rows = rows.replace("<tr><td>", "<tr style=\"background:#F4FAF8\"><td>", 0)

add("A2-items", "Admin — items", "Search, filter by lang/type/status, bulk actions",
    page("items", "Content / Items", "Items",
         f'{btn("Import CSV", "upload", "sec")}{btn("New item", "plus")}',
         f'''<div class="row g10">{search("Search text, meaning, example…")}
<span class="chip on">All 1,842</span><span class="chip">English 1,020</span><span class="chip bn">বাংলা 822</span>
<span class="chip">{ic("filter", 13)} Type: All</span><span class="chip">Level: All</span><span class="chip">Status: All</span><div class="grow"></div>
<span class="cap">1 selected</span>{btn("Publish", "check", "sec sm")}</div>
<div class="panel" style="padding:0;overflow:hidden">
<table class="tbl"><tr><th style="width:36px"></th><th>Text</th><th>Lang</th><th>Type</th><th>Meaning (other language)</th><th>Category</th><th>Level</th><th>Questions</th><th>Status</th><th></th></tr>{rows}</table>
<div class="row between" style="padding:12px 16px"><span class="cap">Showing 1–10 of 1,842</span>
<div class="row g6">{"".join(f'<span class="chip{" on" if p == "1" else ""}" style="min-width:30px;justify-content:center">{p}</span>' for p in ["‹", "1", "2", "3", "…", "185", "›"])}</div></div></div>'''))

# =====================================================================
# A3 Item editor
# =====================================================================
add("A3-item-editor", "Admin — item editor", "Both meanings, examples, equivalents, audio, status",
    page("items", "Content / Items / Edit", 'Over the moon <span style="vertical-align:middle">' + tg("ok", "Published") + '</span>',
         f'{btn("Preview", "eye", "ghost")}{btn("Save draft", None, "sec")}{btn("Publish", "check")}',
         f'''<div class="row g20" style="align-items:flex-start">
<div class="col g16" style="flex:1.5">
  <div class="panel"><div class="h3">Basics</div>
    <div class="row g16"><div class="field grow"><label>Text</label><div class="input filled">Over the moon</div></div>
      <div class="field" style="width:170px"><label>Language</label><div class="seg"><div class="on">English</div><div class="bn">বাংলা</div></div></div>
      <div class="field" style="width:160px"><label>Type</label><div class="input">Idiom {ic("down", 14)}</div></div></div>
    <div class="row g16"><div class="field grow"><label>Meaning — বাংলা</label><div class="area bn">অত্যন্ত খুশি; আনন্দে আত্মহারা</div></div>
      <div class="field grow"><label>Meaning — English</label><div class="area">Extremely happy and delighted</div></div></div></div>
  <div class="panel"><div class="row between"><div class="h3">Examples</div><span class="cap brand-t row g4" style="font-weight:700">{ic("plus", 14)} Add example</span></div>
    {"".join(f'<div class="row g12" style="align-items:flex-start"><span class="handle" style="padding-top:12px">⋮⋮</span><div class="field grow"><div class="area" style="min-height:0">{e}</div><div class="area bn" style="min-height:0;color:var(--ink-2)">{b}</div></div><span style="padding-top:12px">{ic("trash", 16, "var(--ink-3)")}</span></div>' for e, b in [("She was <b>over the moon</b> when she passed the BCS exam.", "বিসিএস পাস করে সে আনন্দে আত্মহারা হয়েছিল।"), ("The kids were <b>over the moon</b> about the trip.", "ভ্রমণের খবরে বাচ্চারা খুশিতে আটখানা।")])}</div>
</div>
<div class="col g16" style="flex:1">
  <div class="panel"><div class="h3">Classification</div>
    <div class="field"><label>Category</label><div class="input">{ic("smile", 16, "var(--accent)")} Emotions {ic("down", 14)}</div></div>
    <div class="field"><label>Difficulty</label><div class="seg"><div class="on">Beginner</div><div>Intermediate</div><div>Advanced</div></div></div>
    <div class="field"><label>Tags</label><div class="row wrap g6"><span class="chip">happiness ✕</span><span class="chip">IELTS ✕</span><span class="chip">+ add</span></div></div></div>
  <div class="panel"><div class="h3">Cross-language equivalents</div>
    <div class="row g10 card flat" style="padding:10px 12px">{tag("BN")}<b class="bn grow">আহ্লাদে আটখানা</b>{tg("ok", "exact")}{ic("x", 14, "var(--ink-3)")}</div>
    <div class="row g10 card flat" style="padding:10px 12px">{tag("BN")}<b class="bn grow">খুশিতে ডগমগ</b>{tg("gray", "close")}{ic("x", 14, "var(--ink-3)")}</div>
    <div class="input" style="height:40px;font-size:13px">{ic("search", 15)} Link a বাংলা item…</div></div>
  <div class="panel"><div class="h3">Audio</div>
    <div class="row g12 card flat" style="padding:10px 12px"><div class="iconbtn" style="background:var(--brand);color:#fff;width:34px;height:34px">{ic("play", 14, fill="#fff")}</div>
      <div class="grow">{progress(35)}</div><span class="cap">0:02</span></div>
    <div class="row g8">{btn("Replace", "upload", "sec sm")}{btn("Generate TTS", "sparkles", "ghost sm")}</div></div>
</div></div>'''))

# =====================================================================
# A4 Bulk import
# =====================================================================
imp = [(2, "Over the moon", "EN", "অত্যন্ত খুশি", "Extremely happy", "Emotions", None),
       (3, "Bite the bullet", "EN", "কষ্ট সহ্য করা", "Face a hard thing bravely", "Courage", None),
       (4, "ডুমুরের ফুল", "BN", "দুর্লভ বস্তু", "", "Time", "meaning_en is required"),
       (5, "Spill the beans", "EN", "গোপন কথা ফাঁস", "Reveal a secret", "Secrets", None),
       (6, "কূপমণ্ডূক", "BN", "সংকীর্ণমনা", "Narrow-minded person", "Charactr", "Unknown category “Charactr”"),
       (7, "Piece of cake", "EN", "খুব সহজ কাজ", "Very easy", "Ease", "Duplicate of item #412"),
       (8, "গোবর গণেশ", "BN", "মূর্খ ও অপদার্থ", "A good-for-nothing", "Character", None)]
imp_rows = "".join(f'''<tr class="{"err" if e else ""}"><td class="cap">{n}</td><td>{ic("x", 15, "var(--bad)", 3) if e else ic("check", 15, "var(--ok)", 3)}</td>
<td><b class="{"bn" if isbn(t) else ""}">{t}</b></td><td>{tag(l)}</td><td class="bn">{mb}</td><td>{me or '<span style="color:var(--bad)">— empty —</span>'}</td><td>{c}</td>
<td style="color:var(--bad);font-weight:600;font-size:12.5px">{e or ""}</td></tr>''' for n, t, l, mb, me, c, e in imp)

add("A4-bulk-import", "Admin — bulk import", "CSV upload → validate → fix errors → import",
    page("import", "Content / Bulk import", "Bulk import",
         f'{btn("Download template", "download", "ghost")}',
         f'''<div class="panel row g20" style="padding:16px 22px"><div class="step done"><i>✓</i>Upload</div><span style="flex:1;height:2px;background:var(--ok)"></span>
<div class="step on"><i>2</i>Validate</div><span style="flex:1;height:2px;background:var(--line)"></span><div class="step"><i>3</i>Import</div></div>
<div class="drop"><div class="icotile" style="width:52px;height:52px;background:#fff">{ic("file", 26, "var(--brand)")}</div>
  <div class="grow"><div class="h3">idioms_batch_december.csv</div><div class="cap">120 rows · 48 KB · uploaded just now</div></div>
  <span class="cap brand-t" style="font-weight:700">Replace file</span></div>
<div class="row g16">
  <div class="kpi" style="flex:none;width:220px"><span class="cap" style="font-weight:700">Valid rows</span><b style="color:var(--ok)">114</b></div>
  <div class="kpi" style="flex:none;width:220px"><span class="cap" style="font-weight:700">Errors</span><b style="color:var(--bad)">6</b></div>
  <div class="kpi" style="flex:none;width:220px"><span class="cap" style="font-weight:700">New categories</span><b>0</b></div>
  <div class="grow"></div>
  <div class="col g8" style="justify-content:flex-end"><div class="row g8"><div class="check on" style="width:18px;height:18px;border-radius:5px">{ic("check", 11, "#fff", 3)}</div><span class="cap" style="color:var(--ink)">Import as draft</span></div>
  <div class="row g8">{btn("Download errors", "download", "sec")}{btn("Import 114 rows", "upload")}</div></div></div>
<div class="panel" style="padding:0;overflow:hidden"><div class="row g8" style="padding:12px 16px"><span class="chip">All 120</span><span class="chip on">Errors 6</span><span class="chip">Valid 114</span></div>
<table class="tbl"><tr><th>Row</th><th></th><th>text</th><th>lang</th><th>meaning_bn</th><th>meaning_en</th><th>category</th><th>Problem</th></tr>{imp_rows}</table></div>'''))

# =====================================================================
# A5 Question generator
# =====================================================================
def qcard(kind, track, q, opts, correct, state):
    o = "".join(f'<div class="row g8" style="padding:7px 10px;border-radius:9px;font-size:13px;{"background:var(--ok-50);font-weight:700;color:#1d5a35" if i == correct else "background:var(--surface-2)"}"><span style="width:16px;font-weight:800;color:var(--ink-3)">{"ABCD"[i]}</span><span class="{"bn" if isbn(t) else ""}">{t}</span></div>' for i, t in enumerate(opts))
    foot = {"pending": f'<div class="row g8">{btn("Reject", "x", "ghost sm")}{btn("Edit", "edit", "sec sm")}{btn("Approve", "check", "sm")}</div>',
            "ok": f'<div class="row g8">{tg("ok", "✓ Approved")}</div>',
            "bad": f'<div class="row g8">{tg("bad", "Rejected · distractor too obvious")}</div>'}[state]
    return f'''<div class="panel" style="gap:10px;{"opacity:.6" if state == "bad" else ""}"><div class="row between"><div class="row g6">{tag(track)}{tg("gray", kind)}</div>{ic("more", 16, "var(--ink-3)")}</div>
<div class="h3 {"bn" if isbn(q) else ""}" style="font-size:15px">{q}</div><div class="col g6">{o}</div><div class="row between"><span class="cap">auto · distractors from same category</span>{foot}</div></div>'''


add("A5-question-generator", "Admin — question generator", "Auto-generate MCQ/fill/match from items; editor approves",
    page("questions", "Content / Question bank", "Question generator",
         f'{btn("Approve all (12)", "check", "sec")}{btn("Generate 20 more", "sparkles")}',
         f'''<div class="panel row g16" style="padding:14px 18px;align-items:flex-end">
  <div class="field" style="width:210px"><label>Source</label><div class="input">Category · Character {ic("down", 14)}</div></div>
  <div class="field" style="width:190px"><label>Track</label><div class="seg"><div>EN</div><div class="bn">বাংলা</div><div class="on">Mix</div></div></div>
  <div class="field"><label>Question types</label><div class="row g6"><span class="chip on">MEANING_MCQ</span><span class="chip on">EQUIVALENT_MCQ</span><span class="chip on">FILL_BLANK</span><span class="chip">MATCH</span></div></div>
  <div class="grow"></div><span class="cap">20 generated · <b style="color:var(--ok)">6 approved</b> · <b style="color:var(--bad)">2 rejected</b> · 12 pending</span></div>
<div class="grid3" style="gap:16px">
{qcard("MEANING_MCQ", "BN", "“কূপমণ্ডূক” — এর অর্থ কী?", ["যে বাইরের জগৎ সম্পর্কে খোঁজ রাখে না", "যে খুব পরিশ্রমী", "যে কুয়ো খোঁড়ে", "অত্যন্ত ধূর্ত ব্যক্তি"], 0, "pending")}
{qcard("EQUIVALENT_MCQ", "MIX", "Pick the English equivalent of “ভিজে বিড়াল”", ["A wolf in sheep’s clothing", "A cat nap", "Let the cat out of the bag", "Raining cats and dogs"], 0, "ok")}
{qcard("FILL_BLANK", "EN", "He’s all talk — a real ____ who never does any work.", ["good-for-nothing", "early bird", "dark horse", "big cheese"], 0, "pending")}
{qcard("MEANING_MCQ", "EN", "What does “a dark horse” mean?", ["অপ্রত্যাশিত বিজয়ী; যার সম্ভাবনা কেউ জানত না", "কালো রঙের ঘোড়া", "রাতের যাত্রী", "দুষ্ট লোক"], 0, "pending")}
{qcard("EQUIVALENT_MCQ", "MIX", "Pick the বাংলা equivalent of “a good-for-nothing”", ["গোবর গণেশ", "চোখের বালি", "আকাশ কুসুম", "ডুমুরের ফুল"], 0, "ok")}
{qcard("MEANING_MCQ", "BN", "“গোবর গণেশ” — এর অর্থ কী?", ["মূর্খ ও অপদার্থ", "গোবর", "গণেশ ঠাকুর", "সাদা"], 0, "bad")}
</div>'''))

# =====================================================================
# A6 Exam builder
# =====================================================================
eq = [("BN", "কূপমণ্ডূক — অর্থ", "MEANING_MCQ", "Advanced"), ("EN", "Bite the bullet — meaning", "MEANING_MCQ", "Intermediate"),
      ("MIX", "ডুমুরের ফুল ⇄ English", "EQUIVALENT_MCQ", "Intermediate"), ("BN", "ভিজে বিড়াল — অর্থ", "MEANING_MCQ", "Intermediate"),
      ("EN", "A piece of ____ (fill)", "FILL_BLANK", "Beginner"), ("BN", "গোবর গণেশ — অর্থ", "MEANING_MCQ", "Beginner"),
      ("MIX", "Over the moon ⇄ বাংলা", "EQUIVALENT_MCQ", "Beginner")]
add("A6-exam-builder", "Admin — exam builder", "Settings + pick questions (manual or random by rule)",
    page("exams", "Engage / Exams / New", 'বাগধারা মডেল টেস্ট — ০৩ <span style="vertical-align:middle">' + tg("gray", "Draft") + '</span>',
         f'{btn("Preview", "eye", "ghost")}{btn("Save draft", None, "sec")}{btn("Publish exam", "check")}',
         f'''<div class="row g20" style="align-items:flex-start">
<div class="panel" style="width:400px;flex-shrink:0"><div class="h3">Settings</div>
  <div class="field"><label>Title</label><div class="input filled bn">বাগধারা মডেল টেস্ট — ০৩</div></div>
  <div class="field"><label>Track</label><div class="seg"><div>English</div><div class="on bn">বাংলা</div><div>Mixed</div></div></div>
  <div class="row g12"><div class="field grow"><label>Duration (min)</label><div class="input">15</div></div><div class="field grow"><label>Pass mark %</label><div class="input">60</div></div></div>
  <div class="row g12"><div class="field grow"><label>Level</label><div class="input">Intermediate {ic("down", 14)}</div></div><div class="field grow"><label>Attempts</label><div class="input">Unlimited {ic("down", 14)}</div></div></div>
  <div class="divider"></div>
  {"".join(f'<div class="row between"><span class="body" style="color:var(--ink)">{l}</span><div class="toggle{" on" if on else ""}"></div></div>' for l, on in [("Shuffle questions", True), ("Shuffle options", True), ("Show answers after submit", True), ("Weekly challenge (leaderboard)", False)])}
  <div class="field"><label>Visibility</label><div class="row g6">{tg("ok", "FREE · everyone")}</div></div></div>
<div class="panel grow"><div class="row between"><div><div class="h3">Questions · 30</div><div class="cap">Beginner 10 · Intermediate 12 · Advanced 8</div></div>
  <div class="row g8">{btn("Random by rule", "sparkles", "ghost sm")}{btn("Add from bank", "plus", "sec sm")}</div></div>
<table class="tbl"><tr><th style="width:40px"></th><th style="width:40px">#</th><th>Question</th><th>Track</th><th>Type</th><th>Level</th><th style="width:40px"></th></tr>
{"".join(f'<tr><td class="handle">⋮⋮</td><td class="cap">{i + 1}</td><td><b class="{"bn" if isbn(q) else ""}">{q}</b></td><td>{tag(t)}</td><td><span class="cap" style="font-size:11px;font-weight:700">{ty}</span></td><td>{lv}</td><td>{ic("trash", 15, "var(--ink-3)")}</td></tr>' for i, (t, q, ty, lv) in enumerate(eq))}
</table><div class="cap center">+ 23 more questions</div></div></div>'''))

# =====================================================================
# A7 Mission builder
# =====================================================================
days = [(1, "Basics · আবেগ", 3, True), (2, "Basics · অনুভূতি", 3, True), (3, "Basics · মন", 3, True), (4, "Body · শরীর", 3, True),
        (5, "Nature · প্রকৃতি", 3, False), (6, "Nature · আকাশ", 2, False), (7, "Review week 1", 2, False), (8, "Exam favourites I", 0, False)]
dl = "".join(f'''<div class="row g10" style="padding:10px 12px;border-radius:12px;{"background:var(--brand-50);box-shadow:inset 0 0 0 1.5px var(--brand)" if d == 4 else ""}">
<span class="daydot{" done" if ok else ""}" style="width:30px;height:30px;font-size:12px">{d}</span><div class="grow"><div class="bn" style="font-weight:700;font-size:13.5px">{t}</div>
<div class="cap" style="font-size:11.5px">{n} tasks</div></div>{"" if n else tg("warn", "empty")}</div>''' for d, t, n, ok in days)


def mtask(icon, kind, title, cfg):
    return f'''<div class="card flat row g12" style="padding:12px 14px"><span class="handle">⋮⋮</span><div class="icotile" style="width:38px;height:38px;background:var(--brand-50)">{ic(icon, 18, "var(--brand)")}</div>
<div class="grow"><div class="row g8"><b style="font-size:14px">{title}</b><span class="cap" style="font-size:11px;font-weight:700">{kind}</span></div><div class="cap">{cfg}</div></div>
{ic("edit", 16, "var(--ink-3)")}{ic("trash", 16, "var(--ink-3)")}</div>'''


add("A7-mission-builder", "Admin — mission builder", "Mission settings, day list, per-day tasks & items",
    page("missions", "Engage / Missions / Edit", '১৫ দিনের বাগধারা চ্যালেঞ্জ <span style="vertical-align:middle">' + tg("ok", "Live") + '</span>',
         f'{btn("Preview", "eye", "ghost")}{btn("Save changes", "check")}',
         f'''<div class="panel row g16" style="padding:14px 18px;align-items:flex-end">
  <div class="field" style="width:280px"><label>Title</label><div class="input filled bn">১৫ দিনের বাগধারা চ্যালেঞ্জ</div></div>
  <div class="field" style="width:170px"><label>Length</label><div class="seg"><div>7 days</div><div class="on">15 days</div></div></div>
  <div class="field" style="width:190px"><label>Track</label><div class="seg"><div>EN</div><div class="on bn">বাংলা</div><div>Mix</div></div></div>
  <div class="field" style="width:110px"><label>Grace days</label><div class="input">2</div></div>
  <div class="field" style="width:150px"><label>Reward badge</label><div class="input">{ic("award", 16, "var(--accent)")} বাগধারা… {ic("down", 14)}</div></div>
  <div class="field" style="width:110px"><label>Bonus XP</label><div class="input">300</div></div></div>
<div class="row g20" style="align-items:flex-start">
  <div class="panel" style="width:300px;flex-shrink:0;gap:4px;padding:14px"><div class="row between" style="padding:4px 8px 8px"><div class="h3">Days</div><span class="cap">15</span></div>{dl}
    <div class="cap center" style="padding-top:6px">+ 7 more days</div></div>
  <div class="panel grow"><div class="row between"><div><div class="over">Day 4</div><div class="h2 bn">Body · শরীর</div></div>
    <div class="row g8">{btn("Copy from day 3", None, "ghost sm")}{btn("Add task", "plus", "sec sm")}</div></div>
    <div class="field"><label>Intro shown to learner</label><div class="area bn" style="min-height:0">আজ শরীর নিয়ে ১০টি বাগধারা — নাক, কান, চোখ, হাত।</div></div>
    {mtask("book", "LEARN_ITEMS", "Learn 10 new items", "Items: 10 selected manually")}
    {mtask("rotate", "REVIEW_DUE", "Review due items", "Min 8 · uses SRS due queue")}
    {mtask("zap", "QUIZ", "Quiz · 10 questions", "Pass score 7 / 10 · types: MCQ, fill")}
    <div class="field"><label>Items for this day · 10</label><div class="row wrap g6">{"".join(f'<span class="chip bn">{t} ✕</span>' for t in ["নাক উঁচু", "কানে তুলো", "চোখের বালি", "হাতটান", "গায়ে পড়া", "মাথা গরম", "পায়া ভারী", "চোখ টাটানো", "নাকানি চোবানি", "হাত পাকানো"])}<span class="chip">+ add</span></div></div>
  </div></div>'''))
