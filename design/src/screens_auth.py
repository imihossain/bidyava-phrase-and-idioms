"""Auth — email + password (no OTP) and Google. Written directly in Bangla.

07 sign up → 08 welcome · 07b log in → (07c wrong password) · 07d forgot → 07e link sent → 07f new password.
App messages come from messages.json via say(); critical bodies stay shuddho. Voices: bn.SCREEN_VOICE.
"""
from kit import ic, phone
from copy_deck import say
from anim import padlock, key_art, envelope, wave_hand, confetti
from screens_a import step_bar

S = []


def add(sid, title, note, html):
    S.append({"id": sid, "title": title, "note": note, "html": html, "kind": "mobile"})


G = ('<span style="font-weight:800;font-size:19px;background:conic-gradient(#EA4335 0 25%,#FBBC05 0 50%,#34A853 0 75%,#4285F4 0);'
     '-webkit-background-clip:text;color:transparent">G</span>')
google = f'<div class="btn sec">{G} Google দিয়ে চালিয়ে যাও</div>'
orline = '<div class="row"><div class="divider grow"></div><span class="cap">অথবা</span><div class="divider grow"></div></div>'
back = f'<div class="topbar"><div class="iconbtn">{ic("left", 22, sw=2.4)}</div><div class="grow"></div></div>'
EMAIL = "rahim@gmail.com"


def frow(icon, text, cls="", right="", ph=False):
    t = f'<span class="ph">{text}</span>' if ph else f'<span class="grow">{text}</span>'
    return f'<div class="frow {cls}">{ic(icon, 20, "var(--ink-3)")}{t}{"" if not ph else "<span class=grow></span>"}{right}</div>'


def pw(n=10, show=False):
    return f'<span translate="no">{"Rahim2024ok"[:n]}</span>' if show else f'<span class="dots-pw">{"•" * n}</span>'


eye = f'<span style="color:var(--ink-3)">{ic("eye", 20)}</span>'
eyeoff = f'<span style="color:var(--ink-3)">{ic("eyeoff", 20)}</span>'


def strength(n, label, color):
    bars = "".join(f'<i style="background:{color if i < n else ""}"></i>' for i in range(4))
    return f'''<div class="col g6" style="padding:0 4px"><div class="strength">{bars}</div>
<div class="cap" style="color:{color};font-weight:600">{label}</div></div>'''


def alert(kind, icon, title, body):
    color, bg, ink = {"bad": ("var(--bad)", "var(--bad-50)", "#8A1F18"), "info": ("var(--en)", "var(--en-50)", "#0B3F86")}[kind]
    return f'''<div class="card row g12 a-slide" style="background:{bg};box-shadow:none;align-items:flex-start;padding:14px 16px">
<div style="width:30px;height:30px;border-radius:50%;background:{color};display:grid;place-items:center;flex-shrink:0">{ic(icon, 16, "#fff", 2.8)}</div>
<div class="grow col g4"><div class="h3" style="color:{color if kind != "bad" else "var(--bad-ink)"}">{title}</div><div class="cap" style="color:{ink}">{body}</div></div></div>'''


# ---------------------------------------------------------------------------------------------
v = "dhakaiya"
add("07-sign-up", "Sign up — email & password", "Name + email + password (min 8, letter + number) or Google · Better Auth credential",
    phone(f'''
<div class="topbar"><div class="iconbtn">{ic("left", 22, sw=2.4)}</div>{step_bar(3)}</div>
<div class="content" style="gap:14px">
  <div class="col g6"><div class="h1">{say("auth.signup_pitch", v)}</div><div class="body">{say("auth.signup_pitch", v, "body")}</div></div>
  <div class="fields">
    {frow("user", "Rahim Uddin")}
    {frow("mail", EMAIL)}
    <div class="frow focus">{ic("lock", 20, "var(--brand)")}<span class="grow">{pw(9)}<span class="caret" style="display:inline-block;vertical-align:middle;margin-left:2px"></span></span>{eye}</div>
  </div>
  {strength(3, "ভালো পাসওয়ার্ড · ৮+ অক্ষর, অক্ষর আর সংখ্যা আছে", "var(--ok)")}
  <div class="btn">ফ্রি অ্যাকাউন্ট খুলি</div>
  {orline}
  {google}
  <div class="spacer"></div>
  <div class="cap center">আগে থেকেই অ্যাকাউন্ট আছে? <span class="link">লগ ইন করো</span></div>
  <div class="cap center" style="font-size:12px">চালিয়ে গেলে তুমি মেনে নিচ্ছো আমাদের <b>শর্তাবলি</b> আর <b>প্রাইভেসি পলিসি</b>।</div>
</div>'''))

# ---------------------------------------------------------------------------------------------
v = "sylheti"


def login(v, error=False):
    if error:
        fields = f'''<div class="fields a-shake">{frow("mail", EMAIL)}
<div class="frow err">{ic("lock", 20, "var(--bad)")}<span class="grow">{pw(8)}</span>{eye}</div></div>
{alert("bad", "x", say("auth.login_failed", v), say("auth.login_failed", v, "body", left=2))}'''
        art = ""
    else:
        fields = f'''<div class="fields">{frow("mail", EMAIL)}
<div class="frow focus">{ic("lock", 20, "var(--brand)")}<span class="grow">{pw(6)}<span class="caret" style="display:inline-block;vertical-align:middle;margin-left:2px"></span></span>{eye}</div></div>'''
        art = f'<div style="display:grid;place-items:center;height:128px;border-radius:28px;background:var(--c-mint)">{padlock(118)}</div>'
    return phone(f'''{back}
<div class="content" style="gap:14px">
  {art}
  <div class="col g6"><div class="h1">{say("auth.login_title", v)}</div><div class="body">{say("auth.login_title", v, "body")}</div></div>
  {fields}
  <div class="row" style="justify-content:flex-end;margin-top:-4px"><span class="link" style="font-size:15px">পাসওয়ার্ড ভুলে গেছো?</span></div>
  <div class="btn">লগ ইন</div>
  {orline if not error else ""}
  {google if not error else ""}
  <div class="spacer"></div>
  <div class="cap center">নতুন এখানে? <span class="link">ফ্রি অ্যাকাউন্ট খোলো</span></div>
</div>''')


add("07b-log-in", "Log in", "Email + password · “Forgot password?” → reset link · Google", login(v))

v = "chatgaiya"
add("07c-login-error", "Log in — wrong password", "Fields shake; title in the user's voice, body in shuddho (critical) · 5 tries per 15 min",
    login(v, error=True))

# ---------------------------------------------------------------------------------------------
add("07d-forgot-password", "Forgot password", "Email only → Better Auth sends a reset link (Verification row, 1 h)",
    phone(f'''{back}
<div class="content" style="gap:18px">
  <div style="display:grid;place-items:center;height:150px;border-radius:28px;background:var(--c-peach)">{key_art(132)}</div>
  <div class="col g6"><div class="h1">পাসওয়ার্ড ভুলে গেছো?</div>
    <div class="body">কোনো চিন্তা নেই। তোমার ইমেইল দাও — নতুন পাসওয়ার্ড দেওয়ার একটা লিংক পাঠিয়ে দেবো।</div></div>
  <div class="input focus">{ic("mail", 20, "var(--brand)")}<span>{EMAIL}</span><span class="caret"></span></div>
  <div class="btn">{ic("send", 18, sw=2.2)} লিংক পাঠাও</div>
  <div class="spacer"></div>
  <div class="cap center">মনে পড়ে গেছে? <span class="link">লগ ইন করো</span></div>
</div>'''))

v = "dhakaiya"
add("07e-reset-sent", "Reset link sent", "Envelope animation; link works for 1 hour; resend after 60 s",
    phone(f'''{back}
<div class="content" style="gap:18px;align-items:center;text-align:center">
  <div style="display:grid;place-items:center;width:100%;height:210px;border-radius:30px;background:var(--c-sky)">{envelope(170)}</div>
  <div class="col g8"><div class="h1">{say("auth.reset_sent", v)}</div>
    <div class="body">{say("auth.reset_sent", v, "body", email=f'<b style="color:var(--ink)">{EMAIL}</b>')}</div></div>
  <div class="card flat row g10" style="width:100%;text-align:left;padding:12px 14px">{ic("info", 18, "var(--ink-3)")}<span class="cap grow">মেইল না পেলে স্প্যাম বা প্রোমোশন ফোল্ডারটাও একবার দেখো।</span></div>
</div>
<div class="bottom"><div class="btn">{ic("mail", 18, sw=2.2)} মেইল অ্যাপ খোলো</div><div class="btn ghost">আবার পাঠাও · ০:৪২</div></div>'''))

check = lambda ok, t: (f'<div class="row g8">{ic("check", 16, "var(--ok)", 3) if ok else ic("x", 16, "var(--ink-3)", 2.4)}'
                       f'<span class="cap" style="color:{"var(--ink)" if ok else "var(--ink-3)"}">{t}</span></div>')
add("07f-new-password", "Set a new password", "Opened from the email link · other devices are logged out after the change",
    phone(f'''
<div class="topbar"><div class="grow"></div><span class="h3 muted">বাতিল</span></div>
<div class="content" style="gap:16px">
  <div class="sym xl brand" style="background:var(--g-orange)">{ic("key", 34, "#fff", 2.2)}</div>
  <div class="col g6"><div class="h1">নতুন পাসওয়ার্ড দাও</div><div class="body">এমন কিছু দাও যা তুমি মনে রাখবে, কিন্তু অন্য কেউ আন্দাজ করতে পারবে না।</div></div>
  <div class="fields">
    <div class="frow">{ic("lock", 20, "var(--ink-3)")}<span class="grow" style="font-weight:500">{pw(11, show=True)}</span>{eyeoff}</div>
    <div class="frow focus">{ic("lock", 20, "var(--brand)")}<span class="grow">{pw(11)}<span class="caret" style="display:inline-block;vertical-align:middle;margin-left:2px"></span></span>{eye}</div>
  </div>
  {strength(4, "খুব শক্ত পাসওয়ার্ড", "var(--ok)")}
  <div class="card flat col g8" style="padding:14px 16px">{check(True, "কমপক্ষে ৮ অক্ষর")}{check(True, "অক্ষর আর সংখ্যা দুটোই")}{check(True, "দুই ঘরে একই পাসওয়ার্ড")}</div>
</div>
<div class="bottom"><div class="btn">পাসওয়ার্ড বদলাও</div></div>'''))

# ---------------------------------------------------------------------------------------------
v = "sylheti"
add("08-welcome", "Welcome — new account", "After sign-up: greet in the user's voice, confirm name, first lesson",
    phone(f'''
<div class="topbar" style="justify-content:flex-end"><span class="h3 muted">পরে</span></div>
<div class="content" style="gap:22px">
  <div style="height:240px;border-radius:32px;background:linear-gradient(160deg,var(--c-lemon),var(--c-peach));position:relative;overflow:hidden;flex-shrink:0;display:grid;place-items:center">
    {confetti()}{wave_hand(150)}</div>
  <div class="col g8"><div class="h1">{say("auth.welcome_new", v, name="Rahim")}</div>
    <div class="body">{say("auth.welcome_new", v, "body")}</div></div>
  <div class="col g8"><div class="h3">{say("auth.name_prompt", v)}</div>
    <div class="input focus">{ic("user", 20, "var(--brand)")}<span>Rahim Uddin</span></div>
    <div class="cap">সার্টিফিকেটে এই নামটাই থাকবে — পরে প্রোফাইল থেকে বদলানো যাবে।</div></div>
</div>
<div class="bottom"><div class="btn">প্রথম ৫টা শিখি {ic("arrow", 20)}</div></div>'''))
