"""Exams · Missions · Profile & settings."""
from kit import ic, topbar, tabbar, tag, tg, progress, ring, logo_mark, phone, sym
from anim import flame, bell, trophy, sparkle_burst, confetti
from cert import certificate


def medal(icon, grad, size=56, locked=False):
    """SVG badge: gradient disc, white glyph, inner highlight ring (replaces emoji badges)."""
    bg = "var(--surface-2)" if locked else f"var(--g-{grad})"
    col = "var(--ink-3)" if locked else "#fff"
    return (f'<div class="badge" style="width:{size}px;height:{size}px;margin:0 auto;background:{bg};'
            f'box-shadow:inset 0 0 0 {max(3, size // 16)}px rgba(255,255,255,.35){"" if locked else ",0 6px 14px rgba(0,0,0,.12)"}">'
            f'{ic(icon, round(size * .46), col, 2.2)}</div>')

S = []


def isbn(t):
    return any(0x0980 <= ord(ch) <= 0x09FF for ch in t)


def add(sid, title, note, html):
    S.append({"id": sid, "title": title, "note": note, "html": html, "kind": "mobile"})


def stat(v, label, color="var(--ink)"):
    return f'<div class="card grow col g4 center" style="padding:12px 8px"><div class="h2" style="color:{color}">{v}</div><div class="cap">{label}</div></div>'


def kv(icon, label, value):
    return (f'<div class="card flat col g4" style="padding:12px 14px"><div class="row g6 cap">{ic(icon, 14)} {label}</div>'
            f'<div class="h3">{value}</div></div>')


# =====================================================================
# Exams
# =====================================================================
def exam_card(track, title, meta, free=True, best=None, hot=False):
    b = f'<span class="cap">Best <b style="color:var(--ok)">{best}</b></span>' if best else '<span class="cap">Not attempted</span>'
    h = f'<span class="tag warn">{flame(13)} Popular</span>' if hot else ""
    return f'''<div class="card col g10"><div class="row between"><div class="row g6">{tag(track)}{h}</div>{tg("ok", "FREE") if free else ""}</div>
<div class="h3{' bn' if isbn(title) else ''}" style="font-size:17px">{title}</div>
<div class="row g12 cap" style="white-space:nowrap">{meta}</div>
<div class="row between">{b}<span class="btn sm sec" style="width:auto">Start {ic("right", 14)}</span></div></div>'''


add("21-exam-list", "Exams — list", "All exams free; filter by track & level; weekly challenge",
    phone(f'''
{topbar("Exams", back=False, big=True, right=f'<div class="iconbtn">{ic("trophy", 20)}</div>')}
<div class="content">
  <div class="chips"><span class="chip on">All</span><span class="chip">English</span><span class="chip bn">বাংলা</span><span class="chip">Mixed</span><span class="chip">Model tests</span></div>
  <div class="hero purple"><div class="deco"></div>
    <div class="row between"><span class="tag glass">WEEKLY CHALLENGE</span><span class="row g4" style="font-size:12px;opacity:.85;white-space:nowrap">{ic("clock", 13)} ends in 2d 6h</span></div>
    <div class="h2" style="margin:10px 0 4px">Idiom Sprint #48</div>
    <div style="font-size:13px;opacity:.85">20 mixed questions · 10 min · 1,284 joined</div>
    <div class="row between" style="margin-top:14px"><div class="row" style="gap:0">{"".join(f'<div class="avatar" style="width:28px;height:28px;font-size:11px;margin-right:-8px;border:2px solid #5A3FC9;background:{c}">{n}</div>' for n, c in [("N", "#F5A524"), ("T", "#2F5BEA"), ("F", "#16A34A")])}<span style="font-size:12px;margin-left:16px;opacity:.85">+1,281</span></div>
    <span class="btn sm white" style="width:auto;color:#5A3FC9">Join free</span></div></div>
  <div class="row between"><span class="over">Practice exams</span><span class="cap row g4" style="white-space:nowrap">Sort: Popular {ic("down", 12)}</span></div>
  {exam_card("EN", "Common English Idioms — Set 1", f'<span>{ic("file", 13)} 30 Qs</span> <span>{ic("clock", 13)} 15 min</span> <span>Beginner</span>', best="26/30", hot=True)}
  {exam_card("BN", "বাগধারা মডেল টেস্ট — ০৩", f'<span>{ic("file", 13)} 30 Qs</span> <span>{ic("clock", 13)} 15 min</span> <span>BCS / Admission</span>')}
</div>{tabbar("exams")}'''))

add("22-exam-detail", "Exam detail", "Info, rules (server-timed), past attempts, start",
    phone(f'''
{topbar("", right=f'<div class="iconbtn">{ic("share", 18)}</div>')}
<div class="content">
  <div class="col g8"><div class="row g6">{tag("BN")}{tg("ok", "FREE")}{tg("gray", "Intermediate")}</div>
    <div class="h1 bn">বাগধারা মডেল টেস্ট — ০৩</div>
    <div class="body">Frequently asked বাগধারা from BCS, bank and admission exams.</div></div>
  <div class="grid2" style="gap:10px">{kv("file", "Questions", "30 MCQ")}{kv("clock", "Time limit", "15 minutes")}{kv("target", "Pass mark", "60%")}{kv("users", "Attempts", "3,912")}</div>
  <div class="card col g10"><div class="over">Rules</div>
    <div class="row g10 body" style="color:var(--ink)">{ic("clock", 18, "var(--brand)")} Timer keeps running if you leave the app</div>
    <div class="row g10 body" style="color:var(--ink)">{ic("rotate", 18, "var(--brand)")} Answers autosave — resume anytime before time ends</div>
    <div class="row g10 body" style="color:var(--ink)">{ic("x", 18, "var(--bad)")} No negative marking</div></div>
  <div class="list">
    <div class="li"><div class="grow"><div class="h3">Attempt 2</div><div class="cap">28 Nov · 13:40 min</div></div><b style="color:var(--ok)">22/30</b>{ic("right", 16, "var(--ink-3)")}</div>
    <div class="li"><div class="grow"><div class="h3">Attempt 1</div><div class="cap">21 Nov · 15:00 min</div></div><b style="color:var(--bad)">16/30</b>{ic("right", 16, "var(--ink-3)")}</div></div>
</div>
<div class="bottom"><div class="btn">{ic("play", 18, fill="#fff")} Start exam</div></div>'''))

exam_opts = ["যে বাইরের জগৎ সম্পর্কে খোঁজ রাখে না", "যে খুব পরিশ্রমী", "যে কুয়ো খোঁড়ে", "অত্যন্ত ধূর্ত ব্যক্তি"]
pal = "".join(
    f'<div style="width:30px;height:30px;border-radius:9px;display:grid;place-items:center;font-size:12px;font-weight:800;'
    + ("background:var(--brand);color:#fff" if i < 11 and i not in (6,) else
       "background:var(--accent-50);color:var(--accent-700);box-shadow:inset 0 0 0 1.5px var(--accent)" if i == 6 else
       "background:#fff;color:var(--brand);box-shadow:0 0 0 2px var(--brand)" if i == 11 else
       "background:var(--surface-2);color:var(--ink-3)")
    + f'">{i + 1}</div>' for i in range(30))
add("23-exam-question", "Exam — question", "Server timer (expiresAt), autosave, flag, palette",
    phone(f'''
<div class="topbar"><div class="iconbtn flat">{ic("x", 24)}</div><div class="grow col" style="gap:2px"><span class="h3" style="font-size:15px">Q 12 <span class="muted">/ 30</span></span>{progress(40)}</div>
<span class="pill timer">{ic("clock", 16, "#fff")} 14:32</span></div>
<div class="content" style="gap:16px">
  <div class="row between"><div class="row g8">{tag("BN")}<span class="over">সঠিক অর্থ বেছে নাও</span></div><span class="row g6 cap" style="color:var(--accent-700);font-weight:700">{ic("flag", 15)} Flag</span></div>
  <div class="card" style="padding:22px 20px"><div class="h1 bn" style="font-size:28px">কূপমণ্ডূক</div><div class="cap" style="margin-top:6px">বাগধারাটির সঠিক অর্থ কোনটি?</div></div>
  <div class="col g10">{"".join(f'<div class="opt bn{" sel" if i == 0 else ""}"><span class="key">{"কখগঘ"[i]}</span><span class="grow">{t}</span></div>' for i, t in enumerate(exam_opts))}</div>
  <div class="row g6 cap">{ic("check", 14, "var(--ok)", 3)} Saved · 11 answered · 1 flagged</div>
  <div class="row wrap" style="gap:7px">{pal}</div>
</div>
<div class="bottom" style="flex-direction:row"><div class="btn sec">{ic("left", 18)} Prev</div><div class="btn">Next {ic("right", 18)}</div></div>'''))

add("24-exam-submit", "Submit confirmation", "Bottom sheet; unanswered count; server grades on submit",
    phone(f'''
<div class="topbar"><div class="iconbtn flat">{ic("x", 24)}</div><div class="grow col" style="gap:2px"><span class="h3" style="font-size:15px">Q 30 <span class="muted">/ 30</span></span>{progress(100)}</div>
<span class="pill timer">{ic("clock", 16, "#fff")} 02:08</span></div>
<div class="content" style="gap:16px">
  <div class="row g8">{tag("BN")}<span class="over">সঠিক অর্থ বেছে নাও</span></div>
  <div class="card" style="padding:22px 20px"><div class="h1 bn" style="font-size:28px">গোবর গণেশ</div></div>
  <div class="col g10">{"".join(f'<div class="opt bn"><span class="key">{"কখগঘ"[i]}</span><span class="grow">{t}</span></div>' for i, t in enumerate(["মূর্খ ও অপদার্থ", "ধনী ব্যক্তি", "দেবতার মূর্তি", "কৃষক"]))}</div>
</div>
<div class="scrim"></div>
<div class="sheet"><div class="grabber"></div>
  <div class="col g8 center" style="align-items:center">{sym("clipboard", "orange", 64)}
    <div class="h2">Submit exam?</div><div class="body">You answered <b style="color:var(--ink)">28 of 30</b> questions. Unanswered questions count as wrong.</div></div>
  <div class="row g8">
    <div class="card flat grow col g4 center" style="padding:12px"><div class="h2" style="color:var(--ok)">28</div><div class="cap">Answered</div></div>
    <div class="card flat grow col g4 center" style="padding:12px"><div class="h2" style="color:var(--bad)">2</div><div class="cap">Skipped</div></div>
    <div class="card flat grow col g4 center" style="padding:12px"><div class="h2" style="color:var(--accent-700)">1</div><div class="cap">Flagged</div></div></div>
  <div class="btn">Submit now</div><div class="btn ghost">Review skipped (2)</div>
</div>'''))

add("25-exam-result", "Exam result", "Score, pass/fail, rank, XP; links to review & leaderboard",
    phone(f'''
<div class="topbar"><div class="iconbtn flat">{ic("x", 24)}</div><div class="title">Result</div><div class="iconbtn">{ic("share", 18)}</div></div>
<div class="content" style="gap:16px">
  <div class="hero" style="text-align:center;padding:24px 18px"><div class="deco"></div>
    <div class="col g10" style="align-items:center">
      {ring(80, '<div style="color:var(--ink)"><div style="font-size:26px">24<span style="font-size:15px;color:var(--ink-3)">/30</span></div></div>', 120, "var(--accent)").replace("var(--surface-2)", "rgba(255,255,255,.2)").replace('<div style="color', '<div style="background:#fff;width:96px;height:96px;border-radius:50%;display:grid;place-items:center;color', 1)}
      <span class="tag glass">✓ PASSED · 80%</span>
      <div class="h2 bn">বাগধারা মডেল টেস্ট — ০৩</div><div style="font-size:13px;opacity:.85">Completed in 12:41 · Attempt 3</div></div></div>
  <div class="row g8">{stat("#37", "of 1,284", "var(--mix)")}{stat("+28", "XP", "var(--accent-700)")}{stat("Top 3%", "percentile", "var(--ok)")}</div>
  <div class="card col g10"><div class="over">By difficulty</div>
    <div class="row g10"><span class="cap" style="width:92px">Beginner</span><div class="grow">{progress(100)}</div><b class="cap" style="color:var(--ink)">10/10</b></div>
    <div class="row g10"><span class="cap" style="width:92px">Intermediate</span><div class="grow">{progress(80)}</div><b class="cap" style="color:var(--ink)">10/12</b></div>
    <div class="row g10"><span class="cap" style="width:92px">Advanced</span><div class="grow">{progress(50, "accent")}</div><b class="cap" style="color:var(--ink)">4/8</b></div></div>
</div>
<div class="bottom" style="flex-direction:row"><div class="btn sec">Review answers</div><div class="btn">{ic("trophy", 18)} Leaderboard</div></div>'''))


def review(n, q, yours, right, expl):
    return f'''<div class="card col g10"><div class="row between"><span class="over">Question {n}</span>{tg("bad", "Wrong")}</div>
<div class="h2 bn">{q}</div>
<div class="opt bad bn" style="min-height:48px;padding:10px 14px">{ic("x", 18, "var(--bad)", 3)}<span class="grow">{yours}</span><span class="cap">Your answer</span></div>
<div class="opt ok bn" style="min-height:48px;padding:10px 14px">{ic("check", 18, "var(--ok)", 3)}<span class="grow">{right}</span><span class="cap">Correct</span></div>
<div class="row g8 cap" style="align-items:flex-start">{ic("bulb", 16, "var(--accent-700)")}<span class="bn grow" style="color:var(--ink-2)">{expl}</span></div></div>'''


add("26-answer-review", "Answer review", "Filter wrong/flagged; explanation per question; add to practice",
    phone(f'''
{topbar("Review answers")}
<div class="content">
  <div class="seg"><div>All 30</div><div class="on">Wrong 6</div><div>Flagged 1</div></div>
  {review(7, "ভিজে বিড়াল", "ভীতু মানুষ", "কপট বা ভণ্ড ব্যক্তি", "বাইরে নিরীহ, ভেতরে ধূর্ত — যেমন: সে আসলে একটা ভিজে বিড়াল।")}
  {review(19, "গোবর গণেশ", "দেবতার মূর্তি", "মূর্খ ও অপদার্থ", "English: <i>a good-for-nothing</i>.")}
</div>
<div class="bottom"><div class="btn sec">{ic("plus", 18)} Add 6 wrong items to practice</div></div>'''))


def podium(name, init, pts, place, h, color):
    grad = {1: "linear-gradient(140deg,#FFE066,#FFAA00)", 2: "linear-gradient(140deg,#E9E9EE,#AEAEB2)", 3: "linear-gradient(140deg,#F2B27A,#C8762F)"}[place]
    medal = (f'<div style="width:32px;height:32px;border-radius:50%;background:{grad};display:grid;place-items:center;'
             f'box-shadow:inset 0 0 0 2.5px rgba(255,255,255,.5),0 3px 8px rgba(0,0,0,.15);font-size:15px;font-weight:800;color:#fff">{place}</div>')
    return f'''<div class="col g6 grow" style="align-items:center"><div class="avatar" style="width:{58 if place == 1 else 50}px;height:{58 if place == 1 else 50}px;background:{color};font-size:18px;box-shadow:0 0 0 3px #fff">{init}</div>
<div class="h3" style="font-size:14px">{name}</div><div class="cap">{pts} XP</div>
<div style="width:100%;height:{h}px;border-radius:16px 16px 0 0;background:{"var(--g-brand)" if place == 1 else "var(--c-mint)"};display:grid;place-items:start center;padding-top:10px">{medal}</div></div>'''


lb_rows = [(4, "Sadia Islam", "S", "#E5484D", "1,980"), (5, "Arif Hasan", "A", "#2F5BEA", "1,945"), (6, "Mim Akter", "M", "#7A4CE0", "1,910")]
add("27-leaderboard", "Leaderboard", "Weekly / all-time / per exam — Redis sorted sets",
    phone(f'''
{topbar("Leaderboard")}
<div class="content">
  <div class="seg"><div class="on">This week</div><div>All time</div><div>This exam</div></div>
  <div class="row" style="align-items:flex-end;gap:10px;margin-top:6px">{podium("Tanvir", "T", "2,310", 2, 76, "#2F5BEA")}{podium("Nusrat", "N", "2,640", 1, 104, "#F5A524")}{podium("Farhan", "F", "2,050", 3, 58, "#16A34A")}</div>
  <div class="list" style="margin-top:-14px">{"".join(f'<div class="li"><b class="muted" style="width:22px">{r}</b><div class="avatar" style="width:36px;height:36px;font-size:14px;background:{c}">{i}</div><div class="h3 grow">{n}</div><b>{p}</b></div>' for r, n, i, c, p in lb_rows)}</div>
  <div class="card row g12" style="background:var(--g-brand);color:#fff;box-shadow:0 10px 24px rgba(11,138,111,.3)"><b style="width:30px">#37</b><div class="avatar" style="width:36px;height:36px;font-size:14px">R</div>
    <div class="grow"><div class="h3">You · Rahim</div><div style="font-size:12px;opacity:.8">↑ 12 places this week</div></div><b>1,120</b></div>
</div>{tabbar("exams")}'''))

# =====================================================================
# Missions
# =====================================================================
def mission_card(track, title, days, sub, joined, color, icon):
    pastel, grad = {"BN": ("mint", "brand"), "MIX": ("lav", "purple"), "EN": ("sky", "blue")}[track]
    return f'''<div class="card {pastel} row g12">{sym(icon, grad, 56)}
<div class="grow col g4"><div class="row g6">{tag(track)}<span class="tag" style="background:#fff;color:var(--ink-2)">{days} days</span></div><div class="h3{' bn' if isbn(title) else ''}">{title}</div>
<div class="cap">{sub} · {joined} joined</div></div>{ic("right", 18, "var(--ink-3)")}</div>'''


add("28-mission-list", "Missions — list", "Active mission on top; browse 7 / 15-day missions",
    phone(f'''
{topbar("Missions", back=False, big=True, right=f'<div class="iconbtn">{ic("award", 20)}</div>')}
<div class="content">
  <div class="hero"><div class="deco"></div>
    <div class="row between"><span class="tag glass">ACTIVE · DAY 4 / 7</span><span style="font-size:12px;opacity:.85">57%</span></div>
    <div class="h2" style="margin:10px 0 10px">7-Day English Starter</div>
    {progress(57, "glass")}
    <div class="row between" style="margin-top:14px"><span style="font-size:13px;opacity:.85">Today: 2 of 3 tasks</span><span class="btn sm white" style="width:auto">Continue</span></div></div>
  <div class="seg"><div class="on">All</div><div>7 days</div><div>15 days</div></div>
  {mission_card("BN", "১৫ দিনের বাগধারা চ্যালেঞ্জ", 15, "150 বাগধারা", "8.2k", None, "book")}
  {mission_card("MIX", "Idioms ⇄ বাগধারা Bridge", 7, "70 pairs", "3.1k", None, "swap")}
  {mission_card("EN", "15-Day IELTS Idioms", 15, "120 idioms", "5.6k", None, "target")}
</div>{tabbar("missions")}'''))

plan = [("1–3", "Basics · আবেগ ও অনুভূতি", "10 items/day"), ("4–7", "Body &amp; nature · শরীর ও প্রকৃতি", "10 items/day"),
        ("8–14", "Exam favourites · পরীক্ষায় আসে", "12 items/day"), ("15", "Final test", "40 Qs")]
add("29-mission-detail", "Mission detail", "Rewards, day plan, grace-day rule, join",
    phone(f'''
{topbar("", right=f'<div class="iconbtn">{ic("share", 18)}</div>')}
<div class="content">
  <div class="hero" style="padding:20px"><div class="deco"></div><div class="sym xl" style="background:rgba(255,255,255,.2);box-shadow:inset 0 0 0 1px rgba(255,255,255,.25)">{ic("book", 32, "#fff", 2.2)}</div>
    <div class="h1 bn" style="margin:6px 0 4px">১৫ দিনের বাগধারা চ্যালেঞ্জ</div>
    <div style="font-size:13px;opacity:.85">15-Day বাগধারা Challenge · 8.2k joined · 71% finish</div></div>
  <div class="grid3">{kv("calendar", "Length", "15 days")}{kv("clock", "Per day", "~12 min")}{kv("layers", "Items", "150")}</div>
  <div class="card col g10"><div class="over">Rewards</div>
    <div class="row g10">{sym("award", "orange")}<span class="body grow" style="color:var(--ink)">“বাগধারা বিশারদ” badge</span></div>
    <div class="row g10">{sym("file", "blue")}<span class="body grow" style="color:var(--ink)">Shareable certificate</span>{tg("warn", "+300 XP")}</div></div>
  <div class="list">{"".join(f'<div class="li"><span class="tag gray" style="width:46px;justify-content:center">D{d}</span><div class="grow"><div class="h3 bn" style="font-size:14px">{t}</div><div class="cap">{s}</div></div></div>' for d, t, s in plan)}</div>
  <div class="row g8 cap" style="align-items:flex-start">{ic("help", 16)}<span>Miss a day? You get <b style="color:var(--ink)">2 grace days</b>. After that the mission resets.</span></div>
</div>
<div class="bottom"><div class="btn">Join mission — free</div></div>'''))

strip = "".join(
    f'<div class="col g4" style="align-items:center"><span class="cap" style="font-size:11px">{d}</span><div class="daydot {"done" if i < 3 else ("now" if i == 3 else "")}">{ic("check", 16, "#fff", 3) if i < 3 else (ic("lock", 14) if i > 3 else i + 1)}</div></div>'
    for i, d in enumerate(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]))


def task(done, icon, title, sub, right=""):
    mark = (f'<div class="check on" style="width:26px;height:26px;border-radius:50%">{ic("check", 14, "#fff", 3)}</div>' if done
            else '<div class="radio" style="width:26px;height:26px"></div>')
    return f'''<div class="li">{mark}{sym(icon, "gray" if done else {"book": "blue", "rotate": "orange", "zap": "brand"}.get(icon, "brand"), 36)}
<div class="grow"><div class="h3" style="font-size:15px;{"text-decoration:line-through;color:var(--ink-3)" if done else ""}">{title}</div><div class="cap">{sub}</div></div>{right}</div>'''


add("30-mission-today", "Mission — today", "Day strip, today’s tasks, items; next day unlocks at midnight",
    phone(f'''
{topbar("7-Day English Starter", right=f'<div class="iconbtn">{ic("more", 18)}</div>')}
<div class="content">
  <div class="card row between" style="padding:14px 12px">{strip}</div>
  <div class="row between"><div><div class="over">Day 4 · Thursday</div><div class="h2">Feelings &amp; moods</div></div>{ring(66, '<div style="font-size:14px">2/3</div>', 58)}</div>
  <div class="list">
    {task(True, "book", "Learn 10 new idioms", "10 / 10 done")}
    {task(True, "rotate", "Review 8 due items", "8 / 8 done")}
    {task(False, "zap", "Quiz · 10 questions", "Score 7+ to complete", '<span class="btn sm" style="width:auto">Start</span>')}</div>
  <div class="over">Today’s idioms</div>
  <div class="row wrap g8">{"".join(f'<span class="chip">{t}</span>' for t in ["Over the moon", "Down in the dumps", "On cloud nine", "Fed up", "Green with envy", "+5"])}</div>
  <div class="card lav row g10">{sym("lock", "purple")}<span class="cap" style="color:#5B2C83">Day 5 unlocks tomorrow at 12:00 AM</span></div>
</div>'''))

add("31-day-complete", "Day complete", "+XP, streak, preview tomorrow, reminder",
    phone(f'''
<div class="topbar"><div class="iconbtn flat">{ic("x", 24)}</div></div>
<div class="content" style="gap:18px">
  <div class="col g10" style="align-items:center;text-align:center;margin-top:8px">
    <div style="width:128px;height:128px;border-radius:50%;background:var(--c-peach);display:grid;place-items:center;box-shadow:0 0 0 12px #FFF6EE">{flame(84)}</div>
    <div class="h1">Day 4 complete!</div><div class="body">3 days left in <b style="color:var(--ink)">7-Day English Starter</b></div></div>
  <div class="row g8">{stat("+20", "XP", "var(--accent-700)")}{stat("13", "day streak", "var(--bad)")}{stat("40", "items learned", "var(--ok)")}</div>
  <div class="card col g10"><div class="row between"><span class="over">Tomorrow · Day 5</span>{tg("gray", "unlocks 12:00 AM")}</div>
    <div class="h3">Work &amp; money idioms</div><div class="cap">Learn 10 · Review 9 · Match pairs</div></div>
  <div class="card row g12"><div class="sym" style="background:var(--c-peach)">{bell(20)}</div><div class="grow"><div class="h3" style="font-size:15px">Daily reminder</div><div class="cap">8:00 PM every day</div></div><div class="toggle on"></div></div>
</div>
<div class="bottom"><div class="btn">Back to mission</div></div>'''))

add("32-mission-complete", "Mission complete", "Certificate issued (code + snapshot) · View → 35 · Share → 35b",
    phone(f'''
<div class="topbar"><div class="iconbtn flat">{ic("x", 24, "#fff")}</div></div>
<div class="content" style="gap:16px;color:#fff">
  <div class="col g8" style="align-items:center;text-align:center">
    <div style="position:relative;width:100%;height:130px;display:grid;place-items:center">{confetti()}<div style="width:126px;height:126px;border-radius:50%;background:rgba(255,255,255,.14);display:grid;place-items:center">{trophy(112)}</div></div>
    <div class="h1" style="margin-top:8px;font-size:25px">Mission complete!</div><div style="font-size:15px;opacity:.85">7-Day English Starter · 7/7 days</div></div>
  <div class="row g8">{"".join(f'<div class="grow col g4 center" style="padding:12px 6px;border-radius:16px;background:rgba(255,255,255,.12)"><div class="h2">{v}</div><div style="font-size:12px;opacity:.8">{l}</div></div>' for v, l in [("70", "idioms"), ("92%", "accuracy"), ("+300", "XP")])}</div>
  <div class="a-rise" style="border-radius:14px;box-shadow:0 0 0 6px rgba(255,255,255,.18),0 18px 40px rgba(0,0,0,.25)">{certificate(358 / 1123, 12, False)}</div>
</div>
<div class="bottom" style="flex-direction:row"><div class="btn white" style="color:var(--brand)">{ic("award", 18)} View certificate</div><div class="btn accent">{ic("share", 18)} Share</div></div>''',
          dark_status=True, bg="linear-gradient(170deg,#19B38F 0%,#0B8A6F 45%,#086E66 100%)"))

# =====================================================================
# Profile & settings
# =====================================================================
import random
random.seed(7)
heat = "".join(f'<i class="l{random.choice([0, 1, 1, 2, 2, 3, 3, 4])}"></i>' if i < 98 else "<i></i>" for i in range(105))
badges_prev = [("flame", "orange", "7-day streak"), ("book", "brand", "বাগধারা ১০০"), ("target", "blue", "Perfect exam"), ("swap", "purple", "Bridge builder")]
add("33-profile", "Profile", "Level, stats, activity heatmap, badges; opened from Home avatar",
    phone(f'''
{topbar("Profile", right=f'<div class="iconbtn">{ic("settings", 20)}</div>')}
<div class="content">
  <div class="row g14"><div class="avatar" style="width:68px;height:68px;font-size:26px">R</div>
    <div class="grow col g4"><div class="h2">Rahim Uddin</div><div class="row g6">{tag("MIX")}<span class="cap">Joined Oct 2026</span></div></div></div>
  <div class="card col g8"><div class="row between"><span class="h3">Level 7 · Idiom Explorer</span><span class="cap">1,120 / 1,500 XP</span></div>{progress(75, "accent")}</div>
  <div class="grid3" style="gap:8px">{stat(f'<span class="row g4" style="justify-content:center">{flame(20)}13</span>', "Day streak")}{stat("214", "Items mastered", "var(--ok)")}{stat("9", "Exams taken")}</div>
  <div class="card col g10"><div class="row between"><span class="over">Activity · last 15 weeks</span><span class="cap">68 active days</span></div>
    <div class="heat">{heat}</div></div>
  <div class="card col g10"><div class="row between"><span class="over">Badges · 8 / 24</span><span class="cap brand-t" style="font-weight:700">See all</span></div>
    <div class="row between">{"".join(f'<div class="col g4" style="align-items:center;width:70px">{medal(e, bg, 54)}<span class="cap{" bn" if isbn(n) else ""}" style="font-size:11px;text-align:center">{n}</span></div>' for e, bg, n in badges_prev)}</div></div>
</div>'''))

all_badges = [("flame", "orange", "7-day streak", 1), ("book", "brand", "বাগধারা ১০০", 1), ("target", "blue", "Perfect exam", 1),
              ("swap", "purple", "Bridge builder", 1), ("flag", "pink", "First mission", 1), ("zap", "orange", "Speedster", 1),
              ("bulb", "teal", "Memory master", 1), ("moon", "indigo", "Night owl", 1), ("trophy", "orange", "15-day hero", 0),
              ("check", "brand", "100% week", 0), ("star", "purple", "Top 10", 0), ("layers", "brand", "500 items", 0),
              ("flame", "red", "30-day streak", 0), ("cap", "blue", "Exam pro", 0), ("chat", "teal", "Polyglot", 0)]
add("34-badges", "Badges", "Earned vs locked; tap for criteria",
    phone(f'''
{topbar("Badges")}
<div class="content">
  <div class="card peach row g14"><div style="margin:0">{medal("award", "orange", 58)}</div>
    <div class="grow col g6"><div class="h3">8 of 24 earned</div>{progress(33, "accent")}<div class="cap">Next: <b style="color:var(--ink)">15-day hero</b> — finish a 15-day mission</div></div></div>
  <div class="seg"><div class="on">All</div><div>Earned</div><div>Locked</div></div>
  <div class="grid3" style="gap:10px">{"".join(f'<div class="card col g6" style="padding:14px 6px;align-items:center;{"" if got else "box-shadow:none;background:var(--surface-2)"}">{medal(e, bg, 54, not got)}<span class="cap{" bn" if isbn(n) else ""}" style="font-size:12px;text-align:center;font-weight:700;color:{"var(--ink)" if got else "var(--ink-3)"}">{n}</span>{"" if got else ic("lock", 12, "var(--ink-3)")}</div>' for e, bg, n, got in all_badges[:12])}</div>
</div>'''))

def srow(icon, label, right, color="gray"):
    return f'<div class="li">{sym(icon, color)}<span class="grow" style="font-size:16px">{label}</span>{right}</div>'


val = lambda t: f'<span class="cap" style="font-size:15px">{t}</span><span class="chev">{ic("right", 16)}</span>'
add("36-settings", "Settings", "Track, level, goal, notifications, language, theme, account",
    phone(f'''
{topbar("Settings")}
<div class="content" style="gap:12px">
  <div class="ghead">Learning</div>
  <div class="list icons">{srow("globe", "Learning track", val("Mixed"), "purple")}{srow("target", "Level", val("Intermediate"), "blue")}{srow("gauge", "Practice level", val("Medium"), "orange")}{srow("zap", "Daily goal", val("10 items"), "brand")}</div>
  <div class="ghead">Notifications</div>
  <div class="list icons">{srow("bell", "Daily reminder · 8:00 PM", '<div class="toggle on"></div>', "red")}{srow("flag", "Mission alerts", '<div class="toggle on"></div>', "pink")}</div>
  <div class="ghead">App</div>
  <div class="list icons">{srow("globe", "App language", val('Bangla'), "blue")}{srow("chat", "Message style", val("Mixed"), "teal")}{srow("moon", "Dark mode", '<div class="toggle"></div>', "indigo")}{srow("key", "Account · rahim@gmail.com", f'<span class="chev">{ic("right", 16)}</span>', "gray")}</div>
  <div class="list"><div class="li" style="justify-content:center"><span style="color:var(--bad);font-size:16px">Log out</span></div></div>
</div>'''))
