"""Voice screens: message-style setting, offline. (Auth/welcome screens live in screens_auth.)

Written directly in Bangla; every app message comes from the copy deck via say().
The voice used on each screen is listed in bn.SCREEN_VOICE.
"""
from kit import ic, topbar, tag, phone, sym
from anim import wifi_off
from copy_deck import say, bn_digits
from screens_a import session_top, mcq, bite

S = []


def add(sid, title, note, html):
    S.append({"id": sid, "title": title, "note": note, "html": html, "kind": "mobile"})


# ---------------------------------------------------------------------------------------------
voices = [("mix", "মিক্সড", "সব মিলিয়ে — বেশিরভাগ শুদ্ধ", None, True),
          ("shuddho", "শুদ্ধ", "সবার চেনা চলিত বাংলা", "shuddho", False),
          ("dhakaiya", "ঢাকাইয়া", "ঢাকার আড্ডার সুর", "dhakaiya", False),
          ("chatgaiya", "চাটগাঁইয়া", "চট্টগ্রামের টান", "chatgaiya", False),
          ("sylheti", "সিলেটি", "সিলেটের মিঠা সুর", "sylheti", False)]
mono = {"shuddho": "অ", "dhakaiya": "ঢা", "chatgaiya": "চা", "sylheti": "সি"}
grad = {"shuddho": "brand", "dhakaiya": "orange", "chatgaiya": "blue", "sylheti": "teal"}


def bubble(t):
    return f'<span style="display:inline-block;padding:4px 10px;border-radius:12px 12px 12px 4px;background:var(--surface-2);font-size:12.5px;font-weight:600;color:var(--ink);white-space:nowrap">{t}</span>'


def voice_row(key, name, desc, d, on):
    if d:
        tile = f'<div class="sym {grad[d]}" style="width:40px;height:40px;border-radius:11px;color:#fff;font-weight:800;font-size:16px">{mono[d]}</div>'
        samples = bubble(say("answer.correct", d)) + bubble(say("answer.wrong", d))
    else:
        tile = sym("swap", "purple", 40)
        samples = bubble(say("answer.correct", "chatgaiya")) + bubble(say("answer.correct", "dhakaiya"))
    rec = '<span class="tag warn">সবচেয়ে ভালো</span>' if on else ""
    return f'''<div class="select{' on' if on else ''}" style="padding:12px 14px;gap:12px;align-items:center">{tile}
<div class="grow col g8" style="min-width:0"><div class="row g8"><div class="h3">{name}</div>{rec or f'<span class="cap">· {desc}</span>'}</div>
<div class="row g6" style="flex-wrap:wrap">{samples}</div></div><div class="radio{' on' if on else ''}"></div></div>'''


add("36b-voice-setting", "Message style (voice)", "User.voice — MIXED default; samples come from messages.json",
    phone(f'''
{topbar("মেসেজের স্টাইল")}
<div class="content" style="gap:10px">
  <div class="body" style="margin-bottom:2px">অ্যাপ তোমার সাথে কোন সুরে কথা বলবে? ইডিয়ম, বাগধারা আর অর্থ সবসময় শুদ্ধ বাংলা ও ইংলিশেই থাকবে।</div>
  {"".join(voice_row(*r) for r in voices)}
  <div class="card lemon row g10" style="padding:12px 14px;align-items:flex-start">{sym("bulb", "orange")}
    <div class="cap" style="color:#6b4a12">জরুরি কথা — কত মিনিট অপেক্ষা, কয়বার চেষ্টা বাকি, কিছু মুছে যাবে কিনা — সবসময় শুদ্ধ ভাষায় থাকবে, যাতে সবাই পরিষ্কার বোঝে।</div></div>
</div>'''))

# ---------------------------------------------------------------------------------------------
v = "dhakaiya"
add("37-offline", "Offline / error", "Network lost mid-practice: answers kept on the phone, sync later",
    phone(f'''{session_top(4, combo=3)}
<div class="content" style="gap:20px">{mcq(tag("EN"), "What does it mean?", "Bite the bullet", bite, {1: "sel"})}</div>
<div class="scrim"></div>
<div class="sheet"><div class="grabber"></div>
  <div class="col g10" style="align-items:center;text-align:center">
    {wifi_off(96)}
    <div class="h2">{say("error.offline", v)}</div>
    <div class="body">{say("error.offline", v, "body")}</div></div>
  <div class="card flat row g10" style="padding:12px 14px">{ic("check", 18, "var(--ok)", 3)}<span class="cap grow" style="color:var(--ink)"><b>{bn_digits("4")}টা উত্তর</b> ফোনে সেভ আছে · একটাও হারাবে না</span></div>
  <div class="btn">{ic("rotate", 18)} আবার চেষ্টা করো</div><div class="btn ghost">ঠিক আছে</div>
</div>'''))
