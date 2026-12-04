"""Design-system sheet (1440 wide) — tokens + core components in one image."""
from kit import ic, ICONS, tag, tg, progress, ring, logo_mark, tabbar, sym, lvlchip, meter
from anim import flame, bell, check_badge, x_badge, trophy, gauge, level_art, envelope
from screens_b import medal

S = []


def sw(color, name, hexv, note=""):
    return f'<div class="sw"><div style="background:{color}"></div><div><b>{name}</b><br><span class="muted">{hexv}{" · " + note if note else ""}</span></div></div>'


def section(title, body, style=""):
    return f'<section><h2>{title}</h2><div style="{style}">{body}</div></section>'


colors = "".join([sw("var(--brand)", "Brand", "#0B8A6F", "tint · primary"), sw("var(--brand-700)", "Brand 700", "#076650", "pressed"),
                  sw("var(--brand-50)", "Brand 50", "#E2F5EE", "tinted fill"), sw("var(--accent)", "Orange", "#FF9500", "streak · XP"),
                  sw("var(--accent-50)", "Orange 50", "#FFF1DE"), sw("var(--ink)", "Label", "#1C1C1E", "text"),
                  sw("var(--ink-2)", "Secondary", "#5E5E63"), sw("var(--ink-3)", "Tertiary", "#8E8E93"),
                  sw("var(--bg)", "Grouped bg", "#F2F2F7", "background"), sw("var(--surface)", "Surface", "#FFFFFF", "cards · lists"),
                  sw("var(--sep)", "Separator", "#D8D8DC", "hairline"), sw("var(--ok-fill)", "Correct", "#34C759"), sw("var(--bad)", "Wrong", "#FF3B30"),
                  sw("var(--c-mint)", "Mint", "#DFF6EC", "card"), sw("var(--c-sky)", "Sky", "#E2EFFF", "card"), sw("var(--c-lav)", "Lavender", "#EFE7FD", "card"),
                  sw("var(--c-peach)", "Peach", "#FFEBDC", "card"), sw("var(--c-rose)", "Rose", "#FFE5EA", "card"), sw("var(--c-lemon)", "Lemon", "#FFF5CF", "card"),
                  sw("var(--c-teal)", "Teal", "#DDF4F6", "card")])

tracks = "".join(f'''<div class="card row g16" style="flex:1;padding:20px"><div class="sym" style="width:56px;height:56px;border-radius:15px;background:var(--g-{g});color:#fff;font-size:20px;font-weight:800">{s}</div>
<div class="grow col g6"><div class="row g8">{tag(t)}<b>{name}</b></div><div class="cap">{d}</div><div class="cap" style="font-family:ui-monospace,monospace">--{k} {hx}</div></div></div>'''
                 for k, g, t, s, name, hx, d in [("en", "blue", "EN", "Aa", "English track", "#007AFF", "English idioms & phrases, meanings in বাংলা"),
                                                 ("bn", "brand", "BN", "অ", "বাংলা track", "#0B8A6F", "বাগধারা & প্রবাদ, meanings in English"),
                                                 ("mix", "purple", "MIX", "⇄", "Mixed track", "#AF52DE", "Both languages + equivalent pairs")])

type_scale = "".join(f'<div class="row g20" style="align-items:baseline;padding:10px 0;border-bottom:1px solid var(--line)"><span class="cap" style="width:150px;font-family:ui-monospace,monospace">{c} · {spec}</span><div class="{c}">{sample}</div></div>'
                     for c, spec, sample in [("idiom", "34/800", "Over the moon"), ("h1", "28/700", "Day 4 complete!"),
                                             ("h2", "22/700", "7-Day English Starter"), ("h3", "17/600", "Today’s goal"),
                                             ("body", "15/400", "Answers autosave — resume anytime before time ends."),
                                             ("cap", "13/500", "3 more to keep your 12-day streak"), ("over", "12/800 caps", "Idiom of the day")])
bangla = '''<div class="card col g10" style="padding:22px"><span class="over">বাংলা · Kohinoor Bangla</span>
<div class="idiom bn">ডুমুরের ফুল</div><div class="h2 bn">১৫ দিনের বাগধারা চ্যালেঞ্জ</div>
<div class="body bn">কালেভদ্রে; খুব কম ঘটে এমন। বাংলা লেখায় লাইন-হাইট একটু বেশি রাখা হয়েছে যাতে যুক্তাক্ষর কাটা না পড়ে।</div>
<div class="cap">Every text node is tagged <b>.bn</b> automatically when it contains Bengali script.</div></div>'''

buttons = f'''<div class="col g12" style="width:340px">
<div class="btn">Continue</div><div class="btn sec">Practice again</div><div class="btn accent">{ic("share", 18)} Share</div>
<div class="row g12"><div class="btn ok">Correct</div><div class="btn bad">Got it</div></div>
<div class="row g12"><div class="btn tinted">Tinted</div><div class="btn gray">Gray</div></div>
<div class="row g12"><div class="btn dark">Dark</div><div class="btn dis">Disabled</div></div>
<div class="row g12"><div class="btn ghost">Ghost</div><div class="btn sm" style="width:auto">Small</div><div class="btn sm white" style="width:auto;box-shadow:var(--shadow)">White</div></div></div>'''

chips = f'''<div class="col g16" style="width:360px">
<div class="chips"><span class="chip on">All</span><span class="chip">English</span><span class="chip bn">বাংলা</span><span class="chip">{ic("bookmark", 14)} Saved</span></div>
<div class="row wrap g8">{tag("EN")}{tag("BN")}{tag("MIX")}{tg("ok", "FREE")}{tg("bad", "Wrong")}{tg("warn", "Learning")}{tg("gray", "Beginner")}</div>
<div class="row g8"><span class="pill fire">{ic("flame", 18, "var(--accent-700)")} 12</span><span class="pill timer">{ic("clock", 16, "#fff")} 14:32</span></div>
<div class="seg"><div>English</div><div class="bn">বাংলা</div><div class="on">Mixed</div></div>
<div class="row g16"><div class="toggle on"></div><div class="toggle"></div><div class="radio on"></div><div class="radio"></div>
<div class="check on">{ic("check", 14, "#fff", 3)}</div><div class="check"></div></div></div>'''

inputs = f'''<div class="col g12" style="width:340px">
<div class="input">{ic("search", 20)} Search idioms, বাগধারা…</div>
<div class="fields"><div class="frow">{ic("mail", 20, "var(--ink-3)")}<span class="grow">rahim@gmail.com</span></div>
<div class="frow focus">{ic("lock", 20, "var(--brand)")}<span class="grow"><span class="dots-pw">••••••••</span></span>{ic("eye", 20, "var(--ink-3)")}</div></div>
<div class="strength"><i style="background:var(--ok)"></i><i style="background:var(--ok)"></i><i style="background:var(--ok)"></i><i></i></div>
<div class="row g10">{progress(70)}</div><div class="row g10">{progress(45, "accent")}</div>
<div class="row g16">{ring(70, '<div style="font-size:16px">7/10</div>', 76)}{ring(80, '<div style="font-size:16px">80%</div>', 76, "var(--ok)")}{ring(40, '<div style="font-size:16px">2/5</div>', 76, "var(--accent)")}</div></div>'''

opts = f'''<div class="col g10" style="width:360px">
<div class="opt"><span class="key">A</span><span class="grow">Default</span></div>
<div class="opt sel"><span class="key">B</span><span class="grow">Selected</span></div>
<div class="opt ok"><span class="key">C</span><span class="grow">Correct</span>{ic("check", 20, "var(--ok)", 3)}</div>
<div class="opt bad bn"><span class="key">D</span><span class="grow">ভুল উত্তর</span>{ic("x", 20, "var(--bad)", 3)}</div>
<div class="opt dim"><span class="key">E</span><span class="grow">Dimmed after answer</span></div></div>'''

cards = f'''<div class="col g12" style="width:380px">
<div class="card col g8"><div class="row between"><span class="over">Idiom of the day</span>{tag("EN")}</div><div class="h2">Once in a blue moon</div><div class="body bn">কালেভদ্রে; খুব কম ঘটে এমন</div></div>
<div class="hero"><div class="deco"></div><span class="tag glass">MISSION · DAY 4 / 7</span><div class="h2" style="margin-top:10px">Hero · brand gradient</div></div>
<div class="row g12"><div class="hero accent grow" style="padding:14px"><b>Accent</b></div><div class="hero purple grow" style="padding:14px"><b>Purple</b></div><div class="hero blue grow" style="padding:14px"><b>Blue</b></div></div>
<div class="row g8">{"".join(f'<div class="card {c} grow cap" style="padding:12px 8px;text-align:center;color:var(--ink)">{c}</div>' for c in ("mint", "sky", "lav", "peach", "rose", "lemon"))}</div></div>'''

day = "".join(f'<div class="daydot {c}">{ic("check", 16, "#fff", 3) if c == "done" else n}</div>' for n, c in [(1, "done"), (2, "done"), (3, "now"), (4, ""), (5, "")])
misc = f'''<div class="col g16" style="width:300px"><div class="row g8">{day}</div>
<div class="heat" style="grid-template-columns:repeat(12,1fr)">{"".join(f'<i class="l{(i * 7) % 5}"></i>' for i in range(36))}</div>
<div class="row g12">{medal("flame", "orange", 60)}{medal("swap", "purple", 60)}{medal("trophy", "orange", 60, True)}</div>
<div class="row g12"><div class="avatar">R</div><div class="iconbtn">{ic("bell")}</div><div class="iconbtn tint">{ic("volume", 18)}</div>{sym("smile", "orange", 48)}</div></div>'''

icon_names = ["home", "book", "zap", "clipboard", "flag", "user", "flame", "star", "clock", "check", "x", "search", "bookmark", "volume",
              "settings", "bell", "trophy", "award", "lock", "play", "rotate", "share", "mail", "plus", "upload", "download", "edit",
              "trash", "eye", "layers", "calendar", "chart", "users", "filter", "globe", "sparkles", "target", "grid", "bulb", "tag",
              "file", "logout", "moon", "swap", "help", "key", "eyeoff", "shield", "heart", "sun", "gauge", "sprout", "mountain",
              "chat", "send", "hand", "info", "smile", "briefcase", "utensils", "paw", "cap"]
icons = "".join(f'<div class="col g6" style="align-items:center;width:74px"><div class="iconbtn" style="width:46px;height:46px">{ic(n, 22)}</div><span class="cap" style="font-size:11px">{n}</span></div>'
                for n in icon_names if n in ICONS)

principles = '''<div class="col g10 body" style="color:var(--ink)">
<div>① <b>iOS grouped layout.</b> #F2F2F7 background, white inset-grouped lists, hairline separators, large titles.</div>
<div>② <b>One tint + coloured glyph tiles.</b> Brand green for actions; Settings-style gradient tiles give each row an identity.</div>
<div>③ <b>Pastel cards carry meaning.</b> Mint = learned · Peach = streak · Rose = mistakes · Sky = idiom · Lav = mission.</div>
<div>④ <b>Orange = reward.</b> Streak, XP, combo — never used for errors.</div>
<div>⑤ <b>Language is colour-coded.</b> Blue English · green বাংলা · purple Mixed, everywhere.</div>
<div>⑥ <b>Bangla is first-class.</b> Bengali font, taller line-height, never italic.</div>
<div>⑦ <b>Motion explains, never blocks.</b> SVG animations ≤ 1 s, resting frame = final frame, off with Reduce Motion.</div>
<div>⑧ <b>One decision per screen.</b> Pill CTA at the bottom, 44pt+ tap targets.</div></div>'''

glist = f'''<div style="width:360px"><div class="list icons">
<div class="li">{sym("globe", "purple")}<span class="grow" style="font-size:16px">Learning track</span><span class="cap" style="font-size:15px">Mixed</span><span class="chev">{ic("right", 16)}</span></div>
<div class="li">{sym("gauge", "orange")}<span class="grow" style="font-size:16px">Practice level</span><span class="cap" style="font-size:15px">Medium</span><span class="chev">{ic("right", 16)}</span></div>
<div class="li">{sym("bell", "red")}<span class="grow" style="font-size:16px">Daily reminder</span><div class="toggle on"></div></div></div>
<div class="gfoot">Glyph tile 30pt, r 7 · row 52pt · separator inset to the label</div></div>'''

levels = f'''<div class="col g12" style="width:380px">
<div class="row g12" style="align-items:center">{gauge("medium", 130)}<div class="col g8">{lvlchip("easy")}{lvlchip("medium")}{lvlchip("hard")}</div></div>
{"".join(f'<div class="lvl {k}{" on" if k == "medium" else ""}">{level_art(k, 44)}<div class="grow col g4"><b>{n}</b><span class="cap">{d}</span></div>{meter(k)}</div>'
         for k, n, d in [("easy", "Easy", "Beginner · 3 options · hint · +1 XP"), ("medium", "Medium", "4 options · hint after a miss · +2 XP"),
                         ("hard", "Hard", "No hints · 20 s · +3 XP")])}</div>'''

motion = f'''<div class="row wrap g16" style="width:520px;align-items:center">
{"".join(f'<div class="col g6" style="align-items:center;width:110px"><div style="height:96px;display:grid;place-items:center">{art}</div><span class="cap" style="font-size:11px;text-align:center">{lab}</span></div>'
         for art, lab in [(flame(64), "flame · flicker"), (bell(52), "bell · ring"), (check_badge(72), "check · draw + pop"),
                          (x_badge(72), "x · shake"), (trophy(84), "trophy · shine"), (envelope(96), "envelope · fly")])}
<div class="cap" style="width:100%">All art is inline SVG + CSS keyframes (app.css). Screenshots use <b>?still</b> → resting frame; Reduce Motion turns them off.</div></div>'''

html = f'''<div class="sheetdoc">
<div class="row between"><div class="row g20">{logo_mark(84)}<div><div style="font-size:44px;font-weight:800;letter-spacing:-.03em">Phrase &amp; Idioms</div>
<div class="body" style="font-size:18px">Design system v1 · mobile (Expo) + web (Next.js) · <span class="bn">ইডিয়ম ও বাগধারা — প্রতিদিন একটু করে</span></div></div></div>
<div class="col g8" style="align-items:flex-end"><div class="row g8">{logo_mark(44)}{logo_mark(44, "#fff", "var(--brand)")}{logo_mark(44, "var(--ink)", "#fff")}</div><span class="cap">Logo mark · quote + marigold dot</span></div></div>
<div class="row g40" style="gap:40px;align-items:flex-start">
  <div style="flex:1.25">{section("Colour", colors, "display:grid;grid-template-columns:repeat(5,1fr);gap:12px")}</div>
  <div style="flex:1">{section("Principles", principles)}</div></div>
{section("Learning tracks", tracks, "display:flex;gap:16px")}
<div class="row" style="gap:40px;align-items:flex-start"><div style="flex:1.3">{section("Typography · SF Pro / Inter", type_scale)}</div><div style="flex:1">{section("&nbsp;", bangla)}</div></div>
<div class="row" style="gap:44px;align-items:flex-start">
  {section("Buttons", buttons)}{section("Chips · tags · controls", chips)}{section("Inputs · progress", inputs)}</div>
<div class="row" style="gap:44px;align-items:flex-start">
  {section("Answer options", opts)}{section("Cards &amp; heroes", cards)}{section("Missions · streak · badges", misc)}</div>
<div class="row" style="gap:44px;align-items:flex-start">
  <div style="width:390px">{section("Tab bar", f'<div style="border-radius:18px;overflow:hidden;box-shadow:var(--shadow)">{tabbar("practice")}</div>')}</div>
  <div class="grow">{section("Icons · 2px stroke, rounded", icons, "display:flex;flex-wrap:wrap;gap:8px 4px")}</div></div>
<div class="row" style="gap:44px;align-items:flex-start">
  {section("Grouped lists", glist)}{section("Practice level · Easy / Medium / Hard", levels)}{section("Motion · SVG illustrations", motion)}</div>
</div>'''

S.append({"id": "00-design-system", "title": "Design system", "note": "Colour, tracks, type, components, icons", "html": html, "kind": "system"})
