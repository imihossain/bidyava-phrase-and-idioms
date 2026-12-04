"""Onboarding & auth · Home & learn · Practice."""
from kit import ic, topbar, tabbar, tag, tg, progress, ring, logo_mark, phone, sym, lvlchip
from anim import flame, bell, check_badge, x_badge, trophy, sparkle_burst, level_art, gauge, CAT_TILE
from copy_deck import say

S = []


def isbn(t):
    return any(0x0980 <= ord(ch) <= 0x09FF for ch in t)


def add(sid, title, note, html):
    S.append({"id": sid, "title": title, "note": note, "html": html, "kind": "mobile"})


# =====================================================================
# Onboarding & auth
# =====================================================================
add("01-splash", "Splash", "Brand moment while the session is checked",
    phone(f'''
<div class="content" style="align-items:center;justify-content:center;gap:22px;color:#fff;text-align:center">
  <div style="box-shadow:0 20px 50px rgba(0,0,0,.25);border-radius:30px">{logo_mark(104, "#fff", "var(--brand)")}</div>
  <div class="col g8" style="align-items:center">
    <div class="h1" style="font-size:34px">Phrase &amp; Idioms</div>
    <div class="bn" style="font-size:17px;opacity:.85">ইডিয়ম ও বাগধারা — প্রতিদিন একটু করে</div>
  </div>
</div>
<div class="bottom" style="align-items:center;color:rgba(255,255,255,.7);font-size:13px;font-weight:600;padding-bottom:48px">
  English · <span class="bn">বাংলা</span> · Mixed
</div>''', dark_status=True, bg="linear-gradient(160deg,#0E7C66 0%,#0A5F59 55%,#12485E 100%)"))


STAGE = ["var(--c-mint)", "var(--c-sky)", "var(--c-peach)"]


def onboarding(n, illus, title, body, cta):
    dots = "".join(f'<i class="{"on" if i == n else ""}"></i>' for i in range(3))
    skip = '<div class="topbar" style="justify-content:flex-end"><span class="h3 muted">Skip</span></div>' if n < 2 else '<div class="topbar"></div>'
    return phone(f'''{skip}
<div class="content" style="gap:26px">
  <div style="height:360px;border-radius:34px;background:{STAGE[n]};position:relative;overflow:hidden;flex-shrink:0">{illus}</div>
  <div class="dots">{dots}</div>
  <div class="col g10 center"><div class="h1">{title}</div><div class="body">{body}</div></div>
</div>
<div class="bottom"><div class="btn">{cta} {ic("arrow", 20)}</div>
{'<div class="btn ghost">I already have an account</div>' if n == 0 else ''}</div>''')


add("02-onboarding-1", "Onboarding 1 — Learn", "What the app teaches: EN idioms + BN বাগধারা",
    onboarding(0, f'''
<div class="card" style="position:absolute;left:34px;top:54px;width:250px;transform:rotate(-6deg)">
  <div class="row between">{tag("EN")}<span class="muted">{ic("volume", 18)}</span></div>
  <div class="h2" style="margin-top:10px">Break the ice</div>
  <div class="cap bn" style="margin-top:4px">অস্বস্তি কাটিয়ে আলাপ শুরু করা</div></div>
<div class="card" style="position:absolute;right:30px;top:180px;width:250px;transform:rotate(5deg)">
  <div class="row between">{tag("BN")}<span class="muted">{ic("volume", 18)}</span></div>
  <div class="h2 bn" style="margin-top:10px">ডুমুরের ফুল</div>
  <div class="cap" style="margin-top:4px">Something rarely seen</div></div>
<div style="position:absolute;left:150px;top:152px;width:46px;height:46px;border-radius:50%;background:var(--accent);display:grid;place-items:center;box-shadow:var(--shadow)">{ic("swap", 22, "#1B1A2E", 2.4)}</div>''',
               'Learn idioms &amp; <span class="bn">বাগধারা</span>',
               "English idioms, phrases and Bangla বাগধারা — meanings in both languages, real examples and audio.",
               "Next"))

add("03-onboarding-2", "Onboarding 2 — Practice & exams", "Spaced repetition + free exams",
    onboarding(1, f'''
<div class="card" style="position:absolute;left:30px;right:30px;top:40px">
  <div class="row between"><span class="over">Question 4 / 10</span><span class="pill timer" style="height:28px;font-size:12px">{ic("clock", 14)} 0:18</span></div>
  <div class="h3" style="margin:12px 0">Piece of cake means…</div>
  <div class="col g8">
    <div class="opt" style="padding:11px 12px;font-size:14px"><span class="key">A</span>A sweet dessert</div>
    <div class="opt ok" style="padding:11px 12px;font-size:14px"><span class="key">B</span>Something very easy {ic("check", 18, "var(--ok)", 3)}</div>
    <div class="opt" style="padding:11px 12px;font-size:14px"><span class="key">C</span>A small reward</div>
  </div></div>
<div style="position:absolute;right:22px;bottom:22px;background:#fff;box-shadow:var(--shadow)" class="pill fire">{flame(20)} +2 XP</div>''',
               "Practice daily, test for free",
               "Smart review brings back what you’re about to forget. Timed exams with a leaderboard — all free.",
               "Next"))

day_dots = "".join(
    f'<div class="daydot {"done" if i < 4 else ("now" if i == 4 else "")}">{ic("check", 18, "#fff", 3) if i < 4 else i + 1}</div>'
    for i in range(7))
add("04-onboarding-3", "Onboarding 3 — Missions", "7 / 15-day missions, streak, certificate",
    onboarding(2, f'''
<div class="card" style="position:absolute;left:24px;right:24px;top:46px">
  <div class="row between"><div class="h3">7-Day English Starter</div>{tag("EN")}</div>
  <div class="row g6" style="margin-top:14px;justify-content:space-between">{day_dots}</div>
  <div class="cap" style="margin-top:12px">Day 5 of 7 · 2 tasks left today</div></div>
<div class="card" style="position:absolute;left:60px;right:60px;top:196px;background:#FFFDF6;box-shadow:0 0 0 2px #FFE2A8 inset,var(--shadow-lift);text-align:center;padding:12px 16px">
  <div style="display:grid;place-items:center">{trophy(64)}</div><div class="over" style="margin-top:2px">Certificate of completion</div>
  <div class="h3" style="margin-top:4px">Rahim Uddin</div></div>''',
               "Finish a 7 or 15-day mission",
               "A small plan every day, a streak to keep, and a certificate when you finish.",
               "Get started"))


def step_bar(n):
    return f'<div class="grow">{progress(n * 33.3)}</div><span class="cap" style="font-weight:700">{n}/3</span>'


add("05-choose-track", "Choose learning track", "English / বাংলা / Mixed — changeable later",
    phone(f'''
<div class="topbar"><div class="iconbtn">{ic("left")}</div>{step_bar(1)}</div>
<div class="content">
  <div class="col g6"><div class="h1">What do you want to learn?</div><div class="body">Pick a track. You can switch any time from Settings.</div></div>
  <div class="select"><div class="icotile" style="background:var(--g-blue);color:#fff;font-weight:700;font-size:18px">Aa</div>
    <div class="grow col g4"><div class="h3">English</div><div class="cap">Idioms &amp; phrases · “Break the ice”</div></div><div class="radio"></div></div>
  <div class="select"><div class="icotile bn" style="background:var(--g-brand);color:#fff;font-weight:700;font-size:20px">অ</div>
    <div class="grow col g4"><div class="h3 bn">বাংলা</div><div class="cap bn">বাগধারা ও প্রবাদ · “ডুমুরের ফুল”</div></div><div class="radio"></div></div>
  <div class="select on"><div class="icotile" style="background:var(--g-purple)">{ic("swap", 22, "#fff", 2.4)}</div>
    <div class="grow col g4"><div class="row g8"><div class="h3">Mixed</div>{tg("warn", "Recommended")}</div>
    <div class="cap">Both, side by side · Once in a blue moon ⇄ <span class="bn">ডুমুরের ফুল</span></div></div><div class="radio on"></div></div>
  <div class="card tint row" style="padding:14px"><span class="brand-t">{ic("bulb", 20)}</span><div class="cap" style="color:var(--brand-700)">Meanings are always shown in both English and Bangla.</div></div>
</div>
<div class="bottom"><div class="btn">Continue</div></div>'''))

goal_rows = [("5", "Casual", "~3 min a day", False), ("10", "Regular", "~6 min a day", True),
             ("20", "Serious", "~12 min a day", False), ("30", "Intense", "~18 min a day", False)]
goals = '<div class="list">' + "".join(f'''<div class="li"><div class="h2" style="width:34px;color:{'var(--brand)' if on else 'var(--ink)'}">{n}</div>
<div class="grow"><div class="h3">{t}</div><div class="cap">{d}</div></div>{ic("check", 22, "var(--brand)", 2.6) if on else ""}</div>'''
                for n, t, d, on in goal_rows) + "</div>"
add("06-level-goal", "Level & daily goal", "Sets User.level and dailyGoal",
    phone(f'''
<div class="topbar"><div class="iconbtn">{ic("left")}</div>{step_bar(2)}</div>
<div class="content">
  <div class="h1">Set your pace</div>
  <div class="col g8"><div class="over">Your level</div>
    <div class="seg"><div class="on">Beginner</div><div>Intermediate</div><div>Advanced</div></div></div>
  <div class="col g8"><div class="over">Daily goal · items per day</div>{goals}</div>
  <div class="list"><div class="li"><div class="sym orange" style="background:var(--c-peach)">{bell(20)}</div><div class="grow"><div class="h3">Daily reminder</div><div class="cap">8:00 PM</div></div><div class="toggle on"></div></div></div>
</div>
<div class="bottom"><div class="btn">Continue</div></div>'''))

# 07 sign-up, 07b–07f log in / password reset and 08 welcome live in screens_auth.py

# =====================================================================
# Home & learn
# =====================================================================
mdots = "".join(
    f'<div class="daydot glass {"done" if i < 3 else ("now" if i == 3 else "")}" style="width:32px;height:32px">{ic("check", 16, "var(--brand)", 3) if i < 3 else i + 1}</div>'
    for i in range(7))
add("09-home", "Home dashboard", "Streak, daily goal, active mission, idiom of the day",
    phone(f'''
<div class="topbar" style="padding:0 20px;height:60px"><div class="avatar">R</div>
  <div class="grow"><div class="cap">Good evening</div><div class="h3">Rahim</div></div>
  <span class="pill fire" style="background:#fff;box-shadow:var(--shadow)">{flame(20)} 12</span><div class="iconbtn">{bell(20, "#1C1C1E")}</div></div>
<div class="content">
  <div class="card row g16">{ring(70, '<div style="font-size:18px">7<span class="muted" style="font-size:13px">/10</span></div>', 76)}
    <div class="grow col g4"><div class="h3">Today’s goal</div><div class="cap">3 more to keep your 12-day streak</div>
    <div class="row g8" style="margin-top:6px"><div class="btn sm">Continue</div><span class="cap"><b style="color:var(--ink)">14</b> due for review</span></div></div></div>
  <div class="hero"><div class="deco"></div>
    <div class="row between"><span class="tag glass">MISSION · DAY 4 / 7</span>{ic("right", 20, "#fff")}</div>
    <div class="h2" style="margin:10px 0 12px">7-Day English Starter</div>
    <div class="row between">{mdots}</div>
    <div class="row between" style="margin-top:14px"><span style="font-size:13px;opacity:.85">2 of 3 tasks done today</span><span class="btn sm white">Open</span></div></div>
  <div class="card sky col g8">
    <div class="row between"><span class="row g6" style="font-size:13px;font-weight:600;color:var(--en)">{sparkle_burst(18)} Idiom of the day</span>{tag("EN")}</div>
    <div class="row between"><div class="h2">Once in a blue moon</div><div class="iconbtn" style="background:#fff;color:var(--en);box-shadow:none">{ic("volume", 18)}</div></div>
    <div class="body bn">কালেভদ্রে; খুব কম ঘটে এমন</div>
    <div class="row g6 cap">{ic("swap", 14)} Bangla equivalent: <b class="bn" style="color:var(--bn)">ডুমুরের ফুল</b></div></div>
</div>{tabbar("home")}'''))

cats = [("😊", "#FFF1D6", "Emotions", "আবেগ", 48, 62), ("💼", "#E8EEFE", "Work &amp; money", "কাজ ও টাকা", 62, 30),
        ("⏰", "#F0EAFD", "Time", "সময়", 35, 80), ("🍛", "#FDECEC", "Food", "খাবার", 40, 10),
        ("🐘", "#E4F3EE", "Animals", "প্রাণী", 54, 45), ("🎓", "#FEF3DF", "Exam favourites", "পরীক্ষায় আসে", 120, 22)]
cat_cards = "".join(f'''<div class="card col g8" style="padding:14px">{sym(CAT_TILE[n][0], CAT_TILE[n][1], 48)}
<div><div class="h3">{n}</div><div class="cap bn">{b} · {c}</div></div>{progress(p)}</div>''' for e, bg, n, b, c, p in cats)
add("10-library", "Learn — categories", "Library filtered by the user's track",
    phone(f'''
{topbar("Learn", back=False, big=True, right=f'<div class="iconbtn">{ic("bookmark")}</div>')}
<div class="content">
  <div class="input search">{ic("search", 18)} Search idioms, বাগধারা, meanings…</div>
  <div class="chips"><span class="chip on">Mixed · all</span><span class="chip">English</span><span class="chip bn">বাংলা</span><span class="chip">{ic("bookmark", 14)} Saved</span></div>
  <div class="grid2">{cat_cards}</div>
</div>{tabbar("learn")}'''))

items = [("EN", "Over the moon", "অত্যন্ত খুশি; আনন্দে আত্মহারা", "ok", "Mastered", True),
         ("BN", "আহ্লাদে আটখানা", "Extremely delighted", "warn", "Learning", False),
         ("EN", "Down in the dumps", "মন খারাপ; বিষণ্ণ", "gray", "New", False),
         ("BN", "চোখের বালি", "Someone you can’t stand", "warn", "Learning", True),
         ("EN", "Hot under the collar", "রেগে যাওয়া; উত্তেজিত", "gray", "New", False),
         ("BN", "মাথায় আকাশ ভেঙে পড়া", "Sudden great trouble", "ok", "Mastered", False)]
rows = "".join(f'''<div class="li"><div class="grow col g4"><div class="row g8"><span class="h3{' bn' if t == 'BN' else ''}">{txt}</span>{tag(t)}</div>
<div class="cap{' bn' if t == 'EN' else ''}">{m}</div></div><span class="tag {c}">{s}</span>
<span style="color:{'var(--brand)' if bm else 'var(--line)'}">{ic("bookmark", 20, fill='var(--brand)' if bm else 'none')}</span></div>'''
               for t, txt, m, c, s, bm in items)
add("11-item-list", "Item list", "Items in a category with mastery status",
    phone(f'''
{topbar('Emotions · <span class="bn">আবেগ</span>', right=f'<div class="iconbtn">{ic("filter", 18)}</div>')}
<div class="content">
  <div class="row between"><span class="cap"><b style="color:var(--ink)">48 items</b> · 12 mastered</span><span class="cap">Sort: A–Z {ic("down", 12)}</span></div>
  <div class="chips"><span class="chip on">All</span><span class="chip">Beginner</span><span class="chip">Intermediate</span><span class="chip">Advanced</span></div>
  <div class="list">{rows}</div>
</div>'''))

add("12-item-detail", "Item detail", "Meaning (BN + EN), examples, audio, equivalent",
    phone(f'''
{topbar("", right=f'<div class="row g8"><div class="iconbtn" style="color:var(--brand)">{ic("bookmark", 20, fill="var(--brand)")}</div><div class="iconbtn">{ic("share", 18)}</div></div>')}
<div class="content">
  <div class="col g10"><div class="row g6">{tag("EN")}{tg("gray", "IDIOM")}{tg("gray", "Beginner")}</div>
    <div class="idiom">Over the moon</div>
    <div class="row g8"><div class="iconbtn" style="background:var(--brand);color:#fff;box-shadow:0 6px 16px rgba(11,138,111,.3)">{ic("volume", 18)}</div><span class="cap">/ˈəʊvə ðə muːn/</span></div></div>
  <div class="card col g10">
    <div><div class="over">বাংলা অর্থ</div><div class="h3 bn" style="margin-top:4px">অত্যন্ত খুশি; আনন্দে আত্মহারা</div></div><div class="divider"></div>
    <div><div class="over">English meaning</div><div class="h3" style="margin-top:4px;font-weight:600">Extremely happy and delighted</div></div></div>
  <div class="card col g8"><div class="over">Examples</div>
    <div class="body" style="color:var(--ink)">She was <b class="brand-t">over the moon</b> when she passed the BCS exam.</div>
    <div class="cap bn">বিসিএস পাস করে সে আনন্দে আত্মহারা হয়েছিল।</div></div>
  <div class="card mint row"><div class="grow"><div class="over" style="color:var(--bn)">Bangla equivalent</div>
    <div class="h3 bn" style="margin-top:2px">আহ্লাদে আটখানা</div></div>{ic("right", 20, "var(--bn)")}</div>
</div>
<div class="bottom" style="flex-direction:row"><div class="btn sec">{ic("zap", 18)} Practice</div><div class="btn">{ic("check", 18)} Learned</div></div>'''))

# =====================================================================
# Practice
# =====================================================================
MODES = [("layers", "purple", "Flashcards", "Flip &amp; recall", False), ("zap", "brand", "Quiz", "MCQ · fill · match", True),
         ("rotate", "orange", "Review", "Due items only", False)]
mode_cards = "".join(f'''<div class="select{' on' if on else ''} col g6" style="padding:14px 8px;align-items:center;text-align:center">{sym(i, c, 48)}
<div class="h3" style="font-size:14.5px">{t}</div><div class="cap" style="font-size:11px">{d}</div></div>''' for i, c, t, d, on in MODES)


def practice_setup():
    return f'''
{topbar("Practice", back=False, big=True)}
<div class="content">
  <div class="hero accent row"><div class="deco"></div><div class="grow"><div class="h2">14 items due</div><div style="font-size:13px;margin-top:2px;opacity:.92">Review now before you forget them</div></div>
    <div class="btn sm white" style="color:var(--accent-700)">{ic("rotate", 16)} Review</div></div>
  <div class="grid3">{mode_cards}</div>
  <div class="list icons">
    <div class="li">{level_art("medium", 32)}<div class="grow"><div class="h3">Level</div><div class="cap">4 options · hint after a miss · +2 XP</div></div>{lvlchip("medium")}<span class="chev">{ic("right", 18)}</span></div>
    <div class="li"><div class="sym purple">{ic("swap", 17, "#fff", 2.4)}</div><div class="grow h3">Track</div><span class="cap" style="font-size:15px">Mixed</span><span class="chev">{ic("right", 18)}</span></div>
    <div class="li"><div class="sym blue">{ic("target", 17, "#fff", 2.4)}</div><div class="grow h3">Questions</div><span class="cap" style="font-size:15px">10 · ~6 min</span><span class="chev">{ic("right", 18)}</span></div>
  </div>
  <div class="btn" style="margin-top:2px">{ic("play", 16, fill="#fff")} Start · 10 questions</div>
</div>{tabbar("practice")}'''


add("13-practice-setup", "Practice — setup", "Mode, level (Flashcards / Quiz), track, length",
    phone(practice_setup()))

LV = [("easy", "সহজ", "শুরুর ইডিয়ম · ৩টা অপশন · বাংলা ইঙ্গিত সাথে থাকে", "+১ XP", False),
      ("medium", "মাঝারি", "চেনা + নতুন মিলিয়ে · ৪টা অপশন · ভুল হলে ইঙ্গিত", "+২ XP", True),
      ("hard", "কঠিন", "কঠিন ইডিয়ম · কাছাকাছি অপশন · ইঙ্গিত নেই · ২০ সেকেন্ড", "+৩ XP", False)]
lv_cards = "".join(f'''<div class="lvl {k}{' on' if on else ''}">{level_art(k, 50)}
<div class="grow col g4"><div class="row g8"><div class="h3" style="font-size:17px">{t}</div>{'<span class="tag" style="background:#fff;color:var(--ink-2)">আগেরবার এটা</span>' if on else ''}</div>
<div class="cap" style="color:var(--ink-2)">{d}</div></div>
<div class="col g4" style="align-items:flex-end"><span class="cap" style="font-weight:700;color:var(--ink)">{xp}</span>{'<div class="radio on"></div>' if on else '<div class="radio" style="background:#fff;border-color:rgba(0,0,0,.15)"></div>'}</div></div>'''
                   for k, t, d, xp, on in LV)
add("13b-choose-level", "Choose level (sheet)", "Opens after tapping Flashcards or Quiz · last pick saved in User.practiceLevel · Review has no level",
    phone(practice_setup() + f'''<div class="scrim"></div>
<div class="sheet a-slide"><div class="grabber"></div>
  <div class="row between" style="align-items:flex-start"><div class="col g4"><div class="h2">{say("practice.level_prompt", "shuddho")}</div>
    <div class="cap">{say("practice.level_prompt", "shuddho", "body")}</div></div>
    <div class="iconbtn" style="width:32px;height:32px;background:var(--surface-2);box-shadow:none;color:var(--ink-3)">{ic("x", 16, sw=2.6)}</div></div>
  <div style="display:grid;place-items:center;margin:-4px 0 -6px">{gauge("medium", 150)}</div>
  {lv_cards}
  <div class="btn" style="margin-top:4px">{ic("play", 16, fill="#fff")} শুরু করো · মাঝারি · ১০টা প্রশ্ন</div>
</div>'''))


def session_top(n, total=10, combo=None):
    c = f'<span class="pill fire" style="height:30px">{flame(17)} x{combo}</span>' if combo else ""
    return f'<div class="topbar"><div class="iconbtn flat">{ic("x", 24)}</div><div class="grow">{progress(n / total * 100)}</div>{c}<span class="cap" style="font-weight:700">{n}/{total}</span></div>'


srs_btns = [("Again", "1d", "var(--c-rose)", "var(--bad-ink)"), ("Hard", "2d", "var(--c-peach)", "var(--accent-700)"),
            ("Good", "4d", "var(--c-mint)", "var(--brand)"), ("Easy", "9d", "var(--c-sky)", "var(--en)")]
add("14-flashcard", "Flashcard (revealed)", "Self-rating feeds SM-2 → next review date",
    phone(f'''{session_top(3)}
<div class="content" style="gap:18px">
  <div class="card col g16" style="flex:1;padding:26px 22px;justify-content:center;text-align:center;align-items:center">
    <div class="row g6">{tag("BN")}{lvlchip("easy")}</div><div class="idiom bn" style="font-size:38px">আকাশ কুসুম</div>
    <div class="iconbtn" style="background:var(--brand-50);color:var(--brand);box-shadow:none">{ic("volume", 18)}</div>
    <div class="divider" style="width:100%"></div>
    <div class="h2">Impossible fantasy</div><div class="body bn">অসম্ভব কল্পনা</div>
    <div class="card lemon cap bn" style="text-align:left;color:#6B5200">“চাকরি না করে বড়লোক হওয়ার স্বপ্ন আকাশ কুসুম।”</div></div>
  <div class="cap center">How well did you remember it?</div>
</div>
<div class="bottom" style="flex-direction:row;gap:8px">{"".join(f'<div class="btn" style="background:{bg};color:{fg};flex-direction:column;gap:0;height:62px;border-radius:20px"><span>{a}</span><span style="font-size:11px;opacity:.8">{d}</span></div>' for a, d, bg, fg in srs_btns)}</div>'''))


def mcq(prompt_tag, over, q, opts, states, sub=""):
    o = "".join(f'<div class="opt {states.get(i, "")}{" bn" if isbn(t) else ""}"><span class="key">{"ABCD"[i]}</span><span class="grow">{t}</span>'
                f'{ic("check", 20, "var(--ok)", 3) if states.get(i) == "ok" else (ic("x", 20, "var(--bad)", 3) if states.get(i) == "bad" else "")}</div>'
                for i, t in enumerate(opts))
    return f'''<div class="col g8"><div class="row g8">{prompt_tag}<span class="over">{over}</span></div>
<div class="card row between" style="padding:22px 20px"><div class="h1{' bn' if isbn(q) else ''}" style="font-size:27px">{q}</div>
<div class="iconbtn" style="background:var(--brand-50);color:var(--brand);box-shadow:none">{ic("volume", 18)}</div></div>{sub}</div>
<div class="col g10">{o}</div>'''


bite = ["গুলি খেয়ে আহত হওয়া", "কষ্টকর কিছু সাহসের সাথে মেনে নেওয়া", "রাগে দাঁত কামড়ানো", "খুব দ্রুত কাজ শেষ করা"]
add("15-quiz-mcq", "Quiz — multiple choice", "Answer selected, waiting for Check",
    phone(f'''{session_top(4, combo=3)}
<div class="content" style="gap:20px">{mcq(tag("EN") + lvlchip("medium"), "What does it mean?", "Bite the bullet", bite, {1: "sel"})}</div>
<div class="bottom"><div class="btn">Check</div></div>'''))

add("16-answer-correct", "Answer — correct", "+XP, explanation, continue",
    phone(f'''{session_top(4, combo=4)}
<div class="content" style="gap:20px">{mcq(tag("EN") + lvlchip("medium"), "What does it mean?", "Bite the bullet", bite, {0: "dim", 1: "ok", 2: "dim", 3: "dim"})}</div>
<div class="feedback ok a-slide"><div class="row g10" style="margin:-6px 0 -6px -8px">{check_badge(56)}
<div class="grow"><div class="h2" style="color:var(--ok)">Correct!</div></div><span class="pill fire" style="background:#fff">{sparkle_burst(18)} +2 XP</span></div>
<div class="body" style="color:#1d5a35">Example: <i>I hate the dentist, but I’ll bite the bullet and go.</i></div>
<div class="btn ok">Continue</div></div>'''))

dumur = ["A piece of cake", "Once in a blue moon", "Under the weather", "Spill the beans"]
add("17-answer-wrong", "Answer — wrong (Mixed)", "Correct answer + explanation; item comes back sooner",
    phone(f'''{session_top(5)}
<div class="content" style="gap:20px">{mcq(tag("MIX") + lvlchip("medium"), "Pick the English equivalent", "ডুমুরের ফুল", dumur, {0: "dim", 1: "ok", 2: "dim", 3: "bad"})}</div>
<div class="feedback bad a-slide"><div class="row g10" style="margin:-6px 0 -6px -8px">{x_badge(56)}
<div class="h2" style="color:var(--bad-ink)">Not quite</div></div>
<div class="body" style="color:#7a2326"><b>ডুমুরের ফুল</b> <span class="bn">= দুর্লভ বস্তু; যা কালেভদ্রে দেখা যায়</span> — just like <b>once in a blue moon</b>.</div>
<div class="cap" style="color:#7a2326">No worries — this one comes back soon so you can nail it.</div>
<div class="btn bad">Got it</div></div>'''))

add("18-fill-blank", "Quiz — fill in the blank", "Word bank; hint in Bangla",
    phone(f'''{session_top(6, combo=1)}
<div class="content" style="gap:20px">
  <div class="row g8">{tag("EN")}{lvlchip("medium")}<span class="over">Complete the sentence</span></div>
  <div class="card col g16" style="padding:24px 20px">
    <div style="font-size:22px;font-weight:700;line-height:1.6">Don’t worry about the viva — for you it’ll be a <span class="blank">piece of cake</span>.</div>
    <div class="row g6 cap" style="background:var(--c-lemon);border-radius:12px;padding:8px 12px;color:#6B5200">{ic("bulb", 16, "#B88A00")} <span class="bn">ইঙ্গিত: খুব সহজ কাজ</span></div></div>
  <div class="row wrap g10">
    <span class="chip" style="height:44px;font-size:15px;opacity:.35;border-style:dashed">piece of cake</span>
    <span class="chip" style="height:44px;font-size:15px">blue moon</span>
    <span class="chip" style="height:44px;font-size:15px">the ice</span>
    <span class="chip" style="height:44px;font-size:15px">the beans</span>
    <span class="chip" style="height:44px;font-size:15px">an arm and a leg</span></div>
</div>
<div class="bottom"><div class="btn">Check</div></div>'''))

left = [("Over the moon", "ok"), ("Spill the beans", "sel"), ("Hit the nail on the head", ""), ("Under the weather", "")]
right = [("একদম ঠিক কথা বলা", ""), ("আনন্দে আত্মহারা", "ok"), ("অসুস্থ বোধ করা", ""), ("গোপন কথা ফাঁস করা", "")]
mcell = lambda t, s, bn: f'<div class="opt {s}{" dim" if s == "ok" else ""}{" bn" if bn else ""}" style="min-height:66px;font-size:14px;justify-content:center;text-align:center;padding:10px">{t}</div>'
add("19-match-pairs", "Quiz — match pairs (Mixed)", "Tap one on each side to pair",
    phone(f'''{session_top(8, combo=2)}
<div class="content" style="gap:18px">
  <div class="row g8">{tag("MIX")}{lvlchip("medium")}<span class="over">Match the pairs</span></div>
  <div class="h2">Tap an idiom, then its Bangla meaning</div>
  <div class="grid2" style="gap:10px">{"".join(mcell(l[0], l[1], False) + mcell(r[0], r[1], True) for l, r in zip(left, right))}</div>
  <div class="cap center">1 of 4 matched</div>
</div>
<div class="bottom"><div class="btn dis">Check</div></div>'''))

add("20-practice-summary", "Practice summary", "Score, XP, streak, next reviews, mission task update",
    phone(f'''
<div class="topbar"><div class="iconbtn flat">{ic("x", 24)}</div></div>
<div class="content" style="gap:16px">
  <div class="col g8" style="align-items:center;text-align:center"><div style="position:relative;height:118px;width:100%;display:grid;place-items:center">{trophy(118)}</div>
    <div class="h1">Great session!</div><div class="body">You’re getting faster with idioms 💪</div>
    <div class="row g6"><span class="tag gray" style="height:26px;font-size:13px">8/10 correct</span>{lvlchip("medium")}</div></div>
  <div class="row g8">
    <div class="card peach grow col g4 center" style="padding:12px;align-items:center"><div class="h2" style="color:var(--accent-700)">+26</div><div class="cap" style="color:#9A5A1A">XP</div></div>
    <div class="card mint grow col g4 center" style="padding:12px;align-items:center"><div class="h2" style="color:var(--brand)">3</div><div class="cap" style="color:#2D6B58">Mastered</div></div>
    <div class="card rose grow col g4 center" style="padding:12px;align-items:center"><div class="row g4"><span>{flame(22)}</span><span class="h2" style="color:var(--bad-ink)">13</span></div><div class="cap" style="color:#9A3A3A">Day streak</div></div></div>
  <div class="card tint row"><div class="sym brand">{ic("flag", 16, "#fff", 2.4)}</div><div class="grow cap" style="color:var(--brand-700)"><b>Mission task done:</b> Practice 10 questions</div>{ic("check", 18, "var(--brand)", 3)}</div>
  <div class="list">
    <div class="li"><div class="grow"><div class="h3">Bite the bullet</div><div class="cap">Next review in 4 days</div></div>{tg("ok", "Good")}</div>
    <div class="li"><div class="grow"><div class="h3 bn">ডুমুরের ফুল</div><div class="cap">Next review tomorrow</div></div>{tg("bad", "Missed")}</div></div>
</div>
<div class="bottom" style="flex-direction:row"><div class="btn sec">Practice again</div><div class="btn">Done</div></div>'''))
