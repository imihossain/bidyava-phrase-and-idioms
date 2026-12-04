"""Certificate · sharing (LinkedIn / Facebook) · public verify page · social card.

35  certificate → 35b share sheet (caption pre-filled, English) → 35c shared (LinkedIn) / 35d Facebook paste
W1 / W2 / W3   public verify page phraseidioms.app/v/{code}: desktop, mobile web, not found (English)
S1             1200 × 630 og:image shown under the post in the LinkedIn / Facebook feed

App screens are written in Bangla; the certificate, caption and web pages are English (translate="no").
Caption text comes from packages/shared/copy/share.json, the same file the app and web read.
"""
import html as _h
import json
import os

from kit import ic, topbar, phone, logo_mark
from copy_deck import say
from anim import check_badge, x_badge, confetti
from cert import CERT, certificate, social_card, scaled, SCRIPT

HERE = os.path.dirname(os.path.abspath(__file__))
SHARE = json.load(open(os.path.join(HERE, "..", "..", "packages", "shared", "copy", "share.json"), encoding="utf-8"))

S = []


def add(sid, title, note, html, kind="mobile", **kw):
    S.append({"id": sid, "title": title, "note": note, "html": html, "kind": kind, **kw})


# --- caption (same fill() as packages/shared/src/share.ts) -----------------------------------------
INPUT = {"name": CERT["name"], "first": CERT["name"].split()[0], "mission": CERT["mission"], "days": 7, "items": 70,
         "unit": SHARE["unit"]["EN"], "accuracy": 92, "url": "https://" + CERT["url"], "hashtags": " ".join(SHARE["hashtags"]["EN"])}


def fill(t):
    for k, v in INPUT.items():
        t = t.replace("{" + k + "}", str(v))
    return t


def caption(tone):
    return fill(SHARE["tones"][tone]["text"])


EN = lambda t, st="": f'<span translate="no"{f" style={chr(34)}{st}{chr(34)}" if st else ""}>{t}</span>'
LI_BLUE, FB_BLUE = "#0A66C2", "#1877F2"
LI_LOGO = ('<svg width="{s}" height="{s}" viewBox="0 0 24 24"><rect width="24" height="24" rx="5" fill="{bg}"/>'
           '<path d="M7 9.5h2.6V18H7zM8.3 5.6a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zM11.2 9.5h2.5v1.2c.4-.7 1.3-1.4 2.7-1.4 2.8 0 3.3 1.8 3.3 4.2V18h-2.6v-4c0-1 0-2.2-1.4-2.2s-1.6 1-1.6 2.1V18h-2.6z" fill="{fg}"/></svg>')
FB_LOGO = ('<svg width="{s}" height="{s}" viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="{bg}"/>'
           '<path d="M13.4 24v-8.4h2.8l.4-3.3h-3.2v-2.1c0-.9.3-1.6 1.6-1.6h1.7V5.7c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.4H7.2v3.3H10V24z" fill="{fg}"/></svg>')
li = lambda s=22, bg=LI_BLUE, fg="#fff": LI_LOGO.format(s=s, bg=bg, fg=fg)
fb = lambda s=22, bg=FB_BLUE, fg="#fff": FB_LOGO.format(s=s, bg=bg, fg=fg)
copy_ic = ('<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" '
           'stroke-linejoin="round"><rect width="13" height="13" x="9" y="9" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>')
link_ic = ('<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">'
           '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg>')

CERT_W = 358
cert_card = certificate(CERT_W / 1123, 12)


def verified_row(compact=False):
    return f'''<div class="card row g12" style="padding:12px 14px">
  <div style="width:34px;height:34px;border-radius:50%;background:#E3F7EA;display:grid;place-items:center;flex-shrink:0">{ic("shield", 19, "#1E9E4A", 2.2)}</div>
  <div class="grow col g2" style="min-width:0"><div class="h3" style="font-size:15px">যাচাই করা সার্টিফিকেট</div>
    <div translate="no" style="font:600 13px/1.3 ui-monospace,Menlo,monospace;color:var(--brand);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{CERT["url"]}</div></div>
  <div class="iconbtn" style="width:36px;height:36px;background:var(--brand-50);box-shadow:none;color:var(--brand)">{copy_ic}</div></div>'''


def share_btn(tile, label):
    return f'''<div class="col g6" style="align-items:center;flex:1;min-width:0">{tile}
<span style="font-size:12.5px;font-weight:600;color:var(--ink-2);text-align:center;line-height:1.25">{label}</span></div>'''


tile = lambda inner, bg, shadow: (f'<div style="width:58px;height:58px;border-radius:18px;background:{bg};display:grid;place-items:center;'
                                  f'box-shadow:0 8px 18px {shadow}">{inner}</div>')
SHARE_ROW = "".join([
    share_btn(tile(li(30, "#fff", LI_BLUE), LI_BLUE, "rgba(10,102,194,.3)"), f'{EN("LinkedIn")} পোস্ট'),
    share_btn(tile(fb(32, "#fff", FB_BLUE), FB_BLUE, "rgba(24,119,242,.3)"), EN("Facebook")),
    share_btn(tile(ic("award", 26, "#fff", 2.2), "var(--g-indigo)", "rgba(75,71,214,.28)"), "প্রোফাইলে যোগ"),
    share_btn(tile(link_ic, "var(--g-gray)", "rgba(0,0,0,.12)"), "লিংক কপি"),
])


def cert_screen():
    return f'''
{topbar("সার্টিফিকেট", right=f'<div class="iconbtn">{ic("more", 18)}</div>')}
<div class="content" style="gap:14px">
  <div class="a-rise">{cert_card}</div>
  {verified_row()}
  <div class="col g10"><div class="row between"><span class="h3">শেয়ার করো</span><span class="cap">ইংরেজি ক্যাপশন তৈরি থাকবে</span></div>
    <div class="card row" style="padding:16px 8px;gap:4px;align-items:flex-start">{SHARE_ROW}</div></div>
  <div class="list"><div class="li" style="align-items:center">
    <div class="grow col g2"><span style="font-size:16px">সবার জন্য খোলা লিংক</span>
      <span class="cap" style="font-size:12.5px">বন্ধ করলে লিংকে শুধু “আসল সার্টিফিকেট” দেখাবে, নাম আর স্কোর না</span></div>
    <div class="toggle on"></div></div></div>
</div>
<div class="bottom" style="flex-direction:row"><div class="btn sec">{ic("download", 18)} {EN("PDF")}</div><div class="btn">{ic("share", 18, sw=2.2)} শেয়ার করো</div></div>'''


add("35-certificate", "Certificate", "A4 certificate (same art as the PDF) · verify link + copy · LinkedIn, Facebook, Add to profile, copy link · public on/off",
    phone(cert_screen()))

# ---------------------------------------------------------------------------------------------
TONES = [("professional", "প্রফেশনাল"), ("proud", "গর্বিত"), ("short", "ছোট")]


def share_sheet(tone="professional"):
    cap = caption(tone)
    chips = "".join(f'<div class="chip{" on" if k == tone else ""}" style="height:32px;font-size:13.5px">{label}</div>' for k, label in TONES)
    og_title = fill(SHARE["og"]["title"])
    preview = f'''<div style="border-radius:14px;overflow:hidden;box-shadow:0 0 0 1px var(--line);background:var(--surface)">
  {scaled(social_card(), 1200, 630, 324 / 1200, 0)}
  <div translate="no" style="padding:8px 12px 10px;background:#F7F7F9"><div style="font-size:11.5px;color:var(--ink-3)">phraseidioms.app</div>
    <div style="font-size:13.5px;font-weight:600;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{og_title}</div></div></div>'''
    body = _h.escape(cap).replace("\n\n", "<br><br>").replace("\n", "<br>")
    body = body.replace("https://" + CERT["url"], f'<span style="color:{LI_BLUE};font-weight:600">https://{CERT["url"]}</span>')
    for t in SHARE["hashtags"]["EN"]:
        body = body.replace(t, f'<span style="color:{LI_BLUE};font-weight:600">{t}</span>')
    box = f'''<div class="col g6" style="border-radius:14px;background:var(--surface-2);padding:12px 14px 9px">
  <div translate="no" style="font-size:13.5px;line-height:1.42;color:var(--ink)">{body}</div>
  <div class="row between"><span class="cap row g4" style="font-size:12px">{ic("edit", 12)}<span>চাইলে বদলাও</span></span>
    <span class="cap" style="font-size:12px">{len(cap)}/3000</span></div></div>'''
    mini = lambda icon, t: f'<div class="btn sm gray" style="flex:1;height:38px;font-size:13.5px;padding:0">{icon} {t}</div>'
    return f'''<div class="scrim"></div>
<div class="sheet a-slide" style="gap:12px;padding-bottom:28px"><div class="grabber"></div>
  <div class="row between"><div class="h2">শেয়ার করো</div>
    <div class="iconbtn" style="width:32px;height:32px;background:var(--surface-2);box-shadow:none;color:var(--ink-3)">{ic("x", 16, sw=2.6)}</div></div>
  {preview}
  <div class="row between"><span class="h3" style="font-size:15px">ক্যাপশন</span><div class="row g6">{chips}</div></div>
  {box}
  <div class="row g8">
    <div class="btn" style="background:{LI_BLUE};height:48px;font-size:15.5px">{li(20, "#fff", LI_BLUE)} {EN("LinkedIn")}</div>
    <div class="btn" style="background:{FB_BLUE};height:48px;font-size:15.5px">{fb(20, "#fff", FB_BLUE)} {EN("Facebook")}</div></div>
  <div class="row g8">{mini(ic("award", 15), "প্রোফাইলে যোগ")}{mini(copy_ic.replace('width="18" height="18"', 'width="15" height="15"'), "লিংক কপি")}{mini(ic("more", 15), "আরও")}</div>
</div>'''


add("35b-share-sheet", "Share sheet — caption ready",
    "English caption pre-filled from share.json (3 tones, editable) · LinkedIn: app share sheet / web composer gets the text · "
    "Facebook: link only, caption copied → 35d · preview = og:image",
    phone(cert_screen() + share_sheet()))

# ---------------------------------------------------------------------------------------------
v = "dhakaiya"
add("35c-shared", "Shared on LinkedIn", "Back from LinkedIn · nudge to add it under Licenses & certifications (Add-to-Profile URL, fields pre-filled)",
    phone(f'''
<div class="topbar" style="justify-content:flex-end"><span class="h3" style="color:var(--brand)">হয়ে গেছে</span></div>
<div class="content" style="gap:18px">
  <div style="position:relative;height:200px;border-radius:30px;background:linear-gradient(160deg,var(--c-mint),var(--c-sky));display:grid;place-items:center;overflow:hidden;flex-shrink:0">
    {confetti()}<div class="a-float" style="transform:rotate(-4deg)">{certificate(214 / 1123, 8)}</div>
    <div style="position:absolute;right:58px;bottom:22px">{check_badge(62)}</div></div>
  <div class="col g6" style="text-align:center"><div class="h1">{say("share.done", v)}</div><div class="body">{say("share.done", v, "body")}</div></div>
  <div class="card col g12" style="padding:16px">
    <div class="row g12">{li(40)}<div class="grow col g2"><div class="h3">প্রোফাইলেও রেখে দাও</div>
      <div class="cap">{EN("Licenses &amp; certifications")} অংশে বসে যাবে — নাম, আইডি আর যাচাই লিংক আগে থেকেই ভরা থাকবে।</div></div></div>
    <div translate="no" style="border-radius:12px;background:var(--surface-2);padding:10px 12px;display:flex;gap:10px;align-items:center">
      <div style="width:36px;height:36px;border-radius:8px;background:var(--g-brand);display:grid;place-items:center;flex-shrink:0">{logo_mark(26, "#fff", "#0B6B57")}</div>
      <div style="min-width:0"><div style="font-size:14px;font-weight:700">{CERT["mission"]}</div>
        <div style="font-size:12px;color:var(--ink-2)">Phrase &amp; Idioms · Issued Dec 2026</div>
        <div style="font-size:12px;color:var(--ink-3)">Credential ID {CERT["code"]}</div></div></div>
    <div class="btn" style="background:{LI_BLUE};height:46px;font-size:15.5px"><span>{EN("LinkedIn")} প্রোফাইলে যোগ করো</span></div></div>
  <div class="row g10 cap" style="justify-content:center">{ic("eye", 16)} লিংকটা কেউ খুললে তোমাকে জানাবো</div>
</div>
<div class="bottom"><div class="btn sec">{fb(20)} <span>{EN("Facebook")}-এও শেয়ার করো</span></div></div>'''))

# ---------------------------------------------------------------------------------------------
step = lambda n, t, done=False: (f'<div class="row g12"><div style="width:28px;height:28px;border-radius:50%;flex-shrink:0;display:grid;place-items:center;'
                                 f'font-weight:700;font-size:14px;{"background:var(--ok-fill);color:#fff" if done else "background:var(--surface-2);color:var(--ink)"}">'
                                 f'{ic("check", 15, "#fff", 3) if done else n}</div><span class="body" style="color:var(--ink)">{t}</span></div>')
add("35d-facebook-paste", "Facebook — caption copied", "Facebook doesn't let apps pre-fill post text: caption goes to the clipboard first, then sharer.php opens with the link",
    phone(cert_screen() + f'''<div class="scrim"></div>
<div class="a-slide" style="position:absolute;left:12px;right:12px;top:56px;z-index:40;border-radius:20px;background:rgba(255,255,255,.96);
  box-shadow:0 10px 30px rgba(0,0,0,.16);padding:12px 14px;display:flex;gap:12px;align-items:center">
  <div style="width:34px;height:34px;border-radius:50%;background:var(--ok-fill);display:grid;place-items:center;flex-shrink:0">{ic("check", 18, "#fff", 3)}</div>
  <div class="col g2"><div class="h3" style="font-size:15px">{say("share.caption_copied", "shuddho")}</div><div class="cap" style="font-size:12.5px">ইংরেজি ক্যাপশন, লিংকসহ</div></div></div>
<div class="sheet a-slide"><div class="grabber"></div>
  <div class="col g10" style="align-items:center;text-align:center">{fb(64)}
    <div class="h2">{EN("Facebook")}-এ শুধু {EN("Paste")} করো</div>
    <div class="body">{say("share.caption_copied", "shuddho", "body")}</div></div>
  <div class="card flat col g12" style="background:var(--bg);padding:14px 16px">
    {step(1, "ক্যাপশন কপি হয়েছে", True)}{step(2, "লেখার ঘরে চেপে ধরো")}{step(3, f"{EN('Paste')} চাপো, তারপর {EN('Post')}")}</div>
  <div class="btn" style="background:{FB_BLUE}"><span>{EN("Facebook")} খোলো</span> {ic("arrow", 18)}</div>
  <div class="btn ghost" style="height:40px">বাতিল</div>
</div>'''))

# =============================================================================================
# Public verify page — English, no login. phraseidioms.app/v/PI-7K2X-91
# =============================================================================================
WEB_CSS = '''<style>
.w{font-family:-apple-system,"SF Pro Text","Helvetica Neue",system-ui,sans-serif;color:#1C1C1E;background:#F5F5F7;-webkit-font-smoothing:antialiased}
.w .nav{height:64px;display:flex;align-items:center;gap:12px;padding:0 48px;background:rgba(255,255,255,.85);border-bottom:1px solid #E5E5EA}
.w .brand{font-weight:700;font-size:17px;letter-spacing:-.01em}
.w .pillbtn{height:38px;padding:0 18px;border-radius:99px;display:inline-flex;align-items:center;gap:8px;font-weight:600;font-size:14.5px;white-space:nowrap}
.w .k{font-size:13px;color:#8E8E93}.w .v{font-size:15.5px;font-weight:600}
.w .kv{display:flex;justify-content:space-between;align-items:baseline;gap:16px;padding:12px 0;border-top:1px solid #EFEFF2}
.w .chipw{display:inline-flex;align-items:center;height:30px;padding:0 12px;border-radius:99px;background:#F2F2F7;font-size:13px;font-weight:500}
.w .mono{font-family:ui-monospace,Menlo,monospace}
</style>'''
CHECK = ('<svg width="{s}" height="{s}" viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="#1E9E4A"/>'
         '<path d="M6.5 12.5l3.5 3.5 7.5-8" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>')
DETAILS = [("Holder", CERT["name"]), ("Program", CERT["mission"]), ("Track", CERT["track"]),
           ("Completed", "7 of 7 days · 70 English idioms"), ("Final exam", "92% (46 / 50)"),
           ("Issued", CERT["date"]), ("Certificate ID", f'<span class="mono">{CERT["code"]}</span>')]
SKILLS = ["Everyday idioms", "Work & business", "Feelings", "Phrasal verbs", "Listening"]


def kvs(rows):
    return "".join(f'<div class="kv"><span class="k">{k}</span><span class="v" style="text-align:right">{val}</span></div>' for k, val in rows)


def web_verify():
    return f'''<div class="w" translate="no" style="width:1440px;height:860px;overflow:hidden">{WEB_CSS}
<div class="nav">{logo_mark(34)}<span class="brand">Phrase &amp; Idioms</span><span style="color:#C7C7CC;margin:0 4px">|</span><span style="color:#5E5E63;font-size:15px">Certificate verification</span>
  <div style="flex:1"></div>
  <div style="height:38px;width:260px;border-radius:10px;background:#EEEEF0;display:flex;align-items:center;gap:8px;padding:0 12px;color:#8E8E93;font-size:14px">{ic("search", 16)} Check another ID</div>
  <div class="pillbtn" style="background:#0B8A6F;color:#fff">Get the app</div></div>
<div style="display:flex;gap:40px;padding:40px 48px 0">
  <div style="width:820px;display:flex;flex-direction:column;gap:18px">
    {certificate(820 / 1123, 16)}
    <div style="display:flex;gap:10px">
      <div class="pillbtn" style="background:#fff;box-shadow:0 0 0 1px #E5E5EA inset">{ic("download", 17)} Download PDF</div>
      <div class="pillbtn" style="background:{LI_BLUE};color:#fff">{li(18, "#fff", LI_BLUE)} Add to LinkedIn</div>
      <div class="pillbtn" style="background:#fff;box-shadow:0 0 0 1px #E5E5EA inset">{fb(18)} Share</div>
      <div class="pillbtn" style="background:#fff;box-shadow:0 0 0 1px #E5E5EA inset">{copy_ic} Copy link</div></div>
  </div>
  <div style="flex:1;display:flex;flex-direction:column;gap:16px">
    <div style="border-radius:20px;background:#E8F7EE;padding:18px 20px;display:flex;gap:14px;align-items:center">
      {CHECK.format(s=40)}<div><div style="font-size:20px;font-weight:700;color:#14743A;letter-spacing:-.01em">Valid certificate</div>
      <div style="font-size:14px;color:#2B6B43">Issued by Phrase &amp; Idioms · checked just now</div></div></div>
    <div style="border-radius:20px;background:#fff;padding:20px 22px 8px;box-shadow:0 1px 2px rgba(0,0,0,.04)">
      <div style="display:flex;align-items:center;gap:14px;padding-bottom:14px">
        <div style="width:52px;height:52px;border-radius:50%;background:linear-gradient(140deg,#FFB340,#FF8A00);color:#fff;display:grid;place-items:center;font-weight:700;font-size:21px">R</div>
        <div><div style="font:400 34px/1.1 {SCRIPT};color:#0B3D33">{CERT["name"]}</div><div class="k">Learner since Nov 2026 · Dhaka</div></div></div>
      {kvs(DETAILS[1:])}</div>
    <div style="border-radius:20px;background:#fff;padding:18px 22px">
      <div style="font-size:15px;font-weight:700;margin-bottom:10px">What was covered</div>
      <div style="display:flex;flex-wrap:wrap;gap:8px">{"".join(f'<span class="chipw">{s}</span>' for s in SKILLS)}</div></div>
    <div style="display:flex;gap:10px;align-items:flex-start;font-size:13px;line-height:1.45;color:#5E5E63;padding:0 4px">
      {ic("info", 16, "#8E8E93")}<span>These details come from our records, not from the image. If a certificate someone shows you doesn’t match this page, it isn’t genuine. Viewed 128 times.</span></div>
  </div></div></div>'''


add("W1-verify", "Public verify page (desktop)", "phraseidioms.app/v/{code} · no login · SSR + og:image · noindex unless the learner allows · rate-limited",
    web_verify(), kind="web", size=(1440, 860))

# --- mobile web ------------------------------------------------------------------------------
SAFARI = (f'<div style="position:absolute;left:0;right:0;bottom:0;height:84px;background:rgba(249,249,249,.94);border-top:.5px solid #D8D8DC;'
          f'display:flex;justify-content:center;padding-top:10px"><div style="width:360px;height:44px;border-radius:14px;background:#fff;'
          f'box-shadow:0 1px 6px rgba(0,0,0,.1);display:flex;align-items:center;justify-content:center;gap:6px;font-size:15px">'
          f'{ic("lock", 13, "#1C1C1E", 2.4)} phraseidioms.app</div></div>')


def mweb(inner):
    return phone(f'''<div class="w" translate="no" style="flex:1;min-height:0;overflow:hidden;display:flex;flex-direction:column">{WEB_CSS}
<div class="nav" style="padding:0 16px;height:54px;flex-shrink:0">{logo_mark(28)}<span class="brand" style="font-size:16px">Phrase &amp; Idioms</span><div style="flex:1"></div>
  <div class="pillbtn" style="background:#0B8A6F;color:#fff;height:32px;font-size:13.5px;padding:0 14px">Get the app</div></div>
<div style="flex:1;min-height:0;overflow:hidden;padding:14px 16px 96px;display:flex;flex-direction:column;gap:12px">{inner}</div></div>{SAFARI}''')


add("W2-verify-mobile", "Public verify page (phone)", "What a LinkedIn / Facebook contact sees after tapping the post · same data as W1",
    mweb(f'''
<div style="border-radius:16px;background:#E8F7EE;padding:12px 14px;display:flex;gap:12px;align-items:center">{CHECK.format(s=30)}
  <div><div style="font-size:16.5px;font-weight:700;color:#14743A">Valid certificate</div><div style="font-size:12.5px;color:#2B6B43">Issued by Phrase &amp; Idioms</div></div></div>
{certificate(CERT_W / 1123, 12)}
<div style="border-radius:16px;background:#fff;padding:12px 16px 2px">
  <div style="font:400 30px/1.15 {SCRIPT};color:#0B3D33;padding-bottom:6px">{CERT["name"]}</div>
  {kvs([DETAILS[1], DETAILS[3], DETAILS[4], DETAILS[6]])}</div>
<div style="display:flex;gap:8px"><div class="pillbtn" style="flex:1;justify-content:center;background:#fff;box-shadow:0 0 0 1px #E5E5EA inset">{ic("download", 16)} PDF</div>
  <div class="pillbtn" style="flex:1;justify-content:center;background:#fff;box-shadow:0 0 0 1px #E5E5EA inset">{copy_ic} Copy link</div></div>'''),
    en=True)

nf_t, nf_b = say("certificate.not_found", "en"), say("certificate.not_found", "en", "body")
add("W3-verify-invalid", "Verify page — not found", "Wrong or made-up ID · same page also shows: revoked (red, with date + reason) and private (valid, details hidden)",
    mweb(f'''
<div style="display:flex;flex-direction:column;align-items:center;text-align:center;gap:10px;padding:30px 8px 6px">{x_badge(84)}
  <div style="font-size:24px;font-weight:700;letter-spacing:-.02em">{nf_t}</div>
  <div style="font-size:15px;line-height:1.45;color:#5E5E63">{nf_b}</div></div>
<div style="border-radius:16px;background:#fff;padding:14px 16px;display:flex;flex-direction:column;gap:10px">
  <div class="k">Certificate ID</div>
  <div class="mono" style="height:48px;border-radius:12px;background:#F2F2F7;display:flex;align-items:center;padding:0 14px;font-size:17px;font-weight:600;letter-spacing:.06em;box-shadow:0 0 0 2px #FF3B30 inset">PI-7K2X-19</div>
  <div class="pillbtn" style="height:48px;justify-content:center;background:#0B8A6F;color:#fff;font-size:16px">Check again</div></div>
<div style="border-radius:16px;background:#fff;padding:4px 16px">
  {kvs([("Valid", '<span style="color:#1E9E4A">✓ green, with details</span>'), ("Revoked", '<span style="color:#FF3B30">red, with date</span>'), ("Private", '<span style="color:#5E5E63">valid, details hidden</span>')])}</div>'''),
    en=True)

# --- social card -----------------------------------------------------------------------------
add("S1-og-image", "Link preview (og:image 1200×630)",
    "Generated by next/og at /v/{code}/opengraph-image · shown under the post on LinkedIn & Facebook · og:title “" + fill(SHARE["og"]["title"]) + "”",
    social_card(), kind="og", size=(1200, 630))
