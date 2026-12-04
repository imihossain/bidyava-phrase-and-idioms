"""Certificate art — one design used everywhere (app preview, PDF, public verify page, social card).

certificate(scale)  A4 landscape (1123 × 794 at 1×), scaled with CSS transform so the layout never changes.
social_card()       1200 × 630 link-preview image (og:image) that LinkedIn / Facebook show under the post.
seal(), qr(), guilloche(), signature()  SVG parts.

All English (translate="no"): the certificate is read by employers and LinkedIn contacts.
The QR here is a stand-in pattern; the app draws a real QR of the verify URL.
"""
import math
import random

from kit import logo_mark

CERT = {
    "name": "Rahim Uddin",
    "mission": "7-Day English Starter",
    "track": "English track · Intermediate",
    "items": "70", "unit": "English idioms", "accuracy": "92", "days": "7/7",
    "date": "3 December 2026", "code": "PI-7K2X-91", "url": "phraseidioms.app/v/PI-7K2X-91",
}
GOLD = "linear-gradient(100deg,#B8892B 0%,#F3D98B 28%,#C9992F 52%,#FBE7A6 74%,#B07F22 100%)"
SERIF = "'Bodoni 72','Didot','Playfair Display',Georgia,serif"
SCRIPT = "'Snell Roundhand','Great Vibes','Apple Chancery',cursive"
_n = [0]


def _id(p):
    _n[0] += 1
    return f"{p}{_n[0]}"


def guilloche(w, h, color="#E9C46A", opacity=.28, cx=None, cy=None, R=260, loops=7):
    """Banknote-style rosette: a few hypotrochoids drawn as thin lines."""
    cx, cy = cx if cx is not None else w / 2, cy if cy is not None else h / 2
    paths = []
    for k, (r, d) in enumerate([(R * .26, R * .62), (R * .22, R * .5), (R * .3, R * .74), (R * .18, R * .4)]):
        Rr = R * (1 - k * .08)
        pts = []
        for i in range(0, 1441):
            t = math.radians(i) * loops / 4 * 4
            x = cx + (Rr - r) * math.cos(t) + d * math.cos((Rr - r) / r * t)
            y = cy + (Rr - r) * math.sin(t) - d * math.sin((Rr - r) / r * t)
            pts.append(f"{x:.1f} {y:.1f}")
        paths.append(f'<path d="M{" L".join(pts)}" fill="none" stroke="{color}" stroke-width=".7"/>')
    return (f'<svg width="{w}" height="{h}" viewBox="0 0 {w} {h}" style="position:absolute;inset:0;opacity:{opacity}">'
            + "".join(paths) + "</svg>")


def seal(size=180, ribbons=True):
    """Gold rosette with ribbon tails, laurel and a check — the 'verified' mark."""
    g, g2, path = _id("sg"), _id("sg"), _id("sp")
    pts = []
    for i in range(48):
        a = math.radians(i * 7.5 - 90)
        r = 86 if i % 2 == 0 else 78
        pts.append(f"{100 + r * math.cos(a):.1f},{100 + r * math.sin(a):.1f}")
    leaves = "".join(
        f'<ellipse cx="{100 + 50 * math.cos(math.radians(a)):.1f}" cy="{100 + 50 * math.sin(math.radians(a)):.1f}" rx="7" ry="3.2" '
        f'transform="rotate({a + 90 + (25 if a > 90 else -25)} {100 + 50 * math.cos(math.radians(a)):.1f} {100 + 50 * math.sin(math.radians(a)):.1f})" fill="#8A6417" opacity=".55"/>'
        for a in list(range(110, 250, 18)) + list(range(-70, 70, 18)))
    tails = (f'<path d="M62 150 40 232 64 218 78 240 96 160z" fill="#0B6B57"/><path d="M138 150 160 232 136 218 122 240 104 160z" fill="#0B6B57"/>'
             f'<path d="M62 150 40 232 64 218 78 240 96 160z" fill="url(#{g2})" opacity=".35"/>') if ribbons else ""
    h = 250 if ribbons else 200
    return (f'<svg width="{size}" height="{size * h / 200:.0f}" viewBox="0 0 200 {h}"><defs>'
            f'<linearGradient id="{g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FBE7A6"/><stop offset=".45" stop-color="#E2B54A"/>'
            f'<stop offset=".7" stop-color="#F6D77E"/><stop offset="1" stop-color="#A87A1E"/></linearGradient>'
            f'<linearGradient id="{g2}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>'
            f'<path id="{path}" d="M100 100m-61 0a61 61 0 1 1 122 0a61 61 0 1 1 -122 0"/></defs>'
            f'{tails}<polygon points="{" ".join(pts)}" fill="url(#{g})"/>'
            f'<circle cx="100" cy="100" r="72" fill="none" stroke="#9C7219" stroke-width="1.2" opacity=".6"/>'
            f'<circle cx="100" cy="100" r="68" fill="url(#{g})" stroke="#FFF3C4" stroke-width="1.5"/>'
            f'<text font-family="Avenir Next,Helvetica,sans-serif" font-size="10.5" font-weight="700" letter-spacing="2.6" fill="#7A5712">'
            f'<textPath href="#{path}" startOffset="0">VERIFIED · PHRASE &amp; IDIOMS · VERIFIED · PHRASE &amp; IDIOMS ·</textPath></text>'
            f'<circle cx="100" cy="100" r="44" fill="#0B6B57"/><circle cx="100" cy="100" r="44" fill="none" stroke="#F3D98B" stroke-width="2"/>'
            f'{leaves}<path d="M80 101l13 13 27-29" fill="none" stroke="#FBE7A6" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>')


def qr(size=110, seed="PI-7K2X-91", fg="#0B3D33"):
    """Stand-in QR (25×25 modules, real finder patterns) — the app renders a real QR of the verify URL."""
    n, rnd = 25, random.Random(seed)
    m = size / n
    cells = []

    def finder(x, y):
        return (f'<rect x="{x * m:.2f}" y="{y * m:.2f}" width="{7 * m:.2f}" height="{7 * m:.2f}" rx="{m * 1.2:.2f}" fill="{fg}"/>'
                f'<rect x="{(x + 1) * m:.2f}" y="{(y + 1) * m:.2f}" width="{5 * m:.2f}" height="{5 * m:.2f}" rx="{m * .8:.2f}" fill="#fff"/>'
                f'<rect x="{(x + 2) * m:.2f}" y="{(y + 2) * m:.2f}" width="{3 * m:.2f}" height="{3 * m:.2f}" rx="{m * .6:.2f}" fill="{fg}"/>')
    for y in range(n):
        for x in range(n):
            if (x < 8 and y < 8) or (x > 16 and y < 8) or (x < 8 and y > 16):
                continue
            if rnd.random() < .5:
                cells.append(f'<rect x="{x * m:.2f}" y="{y * m:.2f}" width="{m:.2f}" height="{m:.2f}" rx="{m * .3:.2f}" fill="{fg}"/>')
    return (f'<svg width="{size}" height="{size}" viewBox="0 0 {size} {size}">{finder(0, 0)}{finder(18, 0)}{finder(0, 18)}'
            + "".join(cells) + "</svg>")


def signature(w=200, color="#0B3D33"):
    return (f'<svg width="{w}" height="{w * .32:.0f}" viewBox="0 0 200 64"><path class="a-draw" style="--len:520" '
            f'd="M6 46c10-6 18-30 24-30s-4 34 2 34 14-26 20-26-2 22 4 22 10-14 16-14 2 12 8 12 12-18 20-18-6 26 2 26 '
            f'16-22 24-22 0 18 8 18 18-12 30-14c10-2 22 2 30-2" fill="none" stroke="{color}" stroke-width="2.2" '
            f'stroke-linecap="round" stroke-linejoin="round"/></svg>')


def _cert_body(c):
    side = f'''<div style="position:absolute;left:0;top:0;bottom:0;width:330px;overflow:hidden;
background:linear-gradient(165deg,#0F6A57 0%,#0B4F42 55%,#073A31 100%)">
  {guilloche(330, 794, "#F3D98B", .22, 165, 360, 250)}
  <div style="position:absolute;inset:0;background:radial-gradient(120% 60% at 50% 0%,rgba(255,255,255,.14),transparent 60%)"></div>
  <div style="position:relative;height:100%;display:flex;flex-direction:column;align-items:center;padding:64px 0 56px">
    {logo_mark(64, "#fff", "#0B6B57")}
    <div style="margin-top:16px;font:700 15px/1 'Avenir Next',Helvetica,sans-serif;letter-spacing:.34em;background:{GOLD};-webkit-background-clip:text;color:transparent">PHRASE &amp; IDIOMS</div>
    <div style="flex:1;display:grid;place-items:center">{seal(200)}</div>
    <div style="background:#fff;border-radius:16px;padding:10px;box-shadow:0 0 0 3px rgba(243,217,139,.6)">{qr(104, c["code"])}</div>
    <div style="margin-top:12px;font:600 12px/1 'Avenir Next',Helvetica,sans-serif;letter-spacing:.18em;color:#F3D98B">SCAN TO VERIFY</div>
  </div></div>'''
    stat = lambda v, l: (f'<div style="flex:1;padding-top:14px;border-top:2px solid #E7CF8E"><div style="font:600 34px/1 {SERIF};color:#0B3D33">{v}</div>'
                         f'<div style="margin-top:8px;font:500 13px/1.2 \'Avenir Next\',Helvetica,sans-serif;letter-spacing:.06em;color:#6B6B70;text-transform:uppercase">{l}</div></div>')
    main = f'''<div style="position:absolute;left:330px;right:0;top:0;bottom:0;padding:68px 72px 54px 76px;display:flex;flex-direction:column">
  {guilloche(793, 794, "#0B6B57", .05, 735, 70, 340)}
  <div style="position:relative;font:400 64px/1 {SERIF};letter-spacing:.14em;color:#0B3D33">CERTIFICATE</div>
  <div style="position:relative;margin-top:12px;font:600 17px/1 'Avenir Next',Helvetica,sans-serif;letter-spacing:.5em;background:{GOLD};-webkit-background-clip:text;color:transparent">OF ACHIEVEMENT</div>
  <div style="position:relative;margin-top:46px;font:600 13px/1 'Avenir Next',Helvetica,sans-serif;letter-spacing:.32em;color:#8E8E93">PROUDLY PRESENTED TO</div>
  <div style="position:relative;margin-top:8px;font:400 76px/1.15 {SCRIPT};color:#0B3D33;white-space:nowrap">{c["name"]}</div>
  <div style="position:relative;width:560px;height:2px;background:{GOLD}"></div>
  <div style="position:relative;margin-top:22px;font:400 19px/1.4 'Avenir Next',Helvetica,sans-serif;color:#48484A">for successfully completing the mission</div>
  <div style="position:relative;margin-top:6px;font:700 38px/1.15 'Avenir Next',Helvetica,sans-serif;color:#0B6B57;letter-spacing:-.01em">{c["mission"]}</div>
  <div style="position:relative;margin-top:10px"><span style="display:inline-block;padding:6px 14px;border-radius:99px;background:#E7F4EF;color:#0B6B57;font:600 13px/1 'Avenir Next',Helvetica,sans-serif;letter-spacing:.04em">{c["track"]}</span></div>
  <div style="position:relative;display:flex;gap:28px;margin-top:34px">{stat(c["items"], c["unit"] + " learned")}{stat(c["accuracy"] + "%", "Final exam score")}{stat(c["days"], "Days completed")}</div>
  <div style="flex:1"></div>
  <div style="position:relative;display:flex;align-items:flex-end;gap:34px">
    <div style="flex:1"><div style="margin-bottom:-6px">{signature(190)}</div><div style="height:1px;background:#C7C7CC"></div>
      <div style="margin-top:8px;font:600 12.5px/1.3 'Avenir Next',Helvetica,sans-serif;color:#1C1C1E">Phrase &amp; Idioms Learning Team</div></div>
    <div style="flex:.8"><div style="font:500 17px/1 {SERIF};color:#1C1C1E;padding-bottom:10px">{c["date"]}</div><div style="height:1px;background:#C7C7CC"></div>
      <div style="margin-top:8px;font:600 12.5px/1.3 'Avenir Next',Helvetica,sans-serif;color:#1C1C1E">Date of issue</div></div>
    <div style="flex:1.5;text-align:right"><div style="font:700 15px/1 ui-monospace,Menlo,monospace;letter-spacing:.08em;color:#0B3D33;padding-bottom:10px">{c["code"]}</div><div style="height:1px;background:#C7C7CC"></div>
      <div style="margin-top:8px;font:500 12.5px/1.3 'Avenir Next',Helvetica,sans-serif;color:#6B6B70;white-space:nowrap">Verify at <b style="color:#0B6B57">{c["url"]}</b></div></div>
  </div></div>'''
    frame = ('<div style="position:absolute;inset:16px 16px 16px 346px;border:1.5px solid #E2C477;pointer-events:none"></div>'
             '<div style="position:absolute;inset:22px 22px 22px 352px;border:.75px solid #EAD7A0;pointer-events:none"></div>')
    glint = ('<div class="cert-glint" style="position:absolute;top:-20%;bottom:-20%;left:-260px;width:140px;'
             'background:linear-gradient(90deg,transparent,rgba(255,255,255,.55),transparent);transform:skewX(-18deg);pointer-events:none"></div>')
    return (f'<div style="position:absolute;inset:0;background:#FFFCF4;overflow:hidden">{main}{side}{frame}{glint}</div>')


def certificate(scale=1.0, radius=14, shadow=True, c=None):
    """The certificate at any size; the inner layout is always 1123 × 794 and scaled."""
    c = c or CERT
    w, h = 1123 * scale, 794 * scale
    sh = "box-shadow:0 1px 2px rgba(0,0,0,.08),0 14px 34px rgba(11,61,51,.22);" if shadow else ""
    return (f'<div translate="no" style="position:relative;width:{w:.0f}px;height:{h:.0f}px;border-radius:{radius}px;overflow:hidden;{sh}flex-shrink:0">'
            f'<div style="position:absolute;left:0;top:0;width:1123px;height:794px;transform:scale({scale});transform-origin:0 0">'
            f'{_cert_body(c)}</div></div>')


def social_card(c=None):
    """1200 × 630 og:image — what the feed shows under the post. English, readable at thumbnail size."""
    c = c or CERT
    first = c["name"].split()[0]
    return f'''<div translate="no" style="position:relative;width:1200px;height:630px;overflow:hidden;
background:linear-gradient(150deg,#0F6A57 0%,#0B4F42 52%,#062F28 100%);color:#fff;font-family:'Avenir Next',Helvetica,sans-serif">
  {guilloche(1200, 630, "#F3D98B", .16, 1010, 300, 360)}
  <div style="position:absolute;inset:0;background:radial-gradient(70% 90% at 0% 0%,rgba(255,255,255,.12),transparent 60%)"></div>
  <div style="position:absolute;left:64px;top:58px;width:560px;display:flex;flex-direction:column">
    <div style="display:flex;align-items:center;gap:14px">{logo_mark(48, "#fff", "#0B6B57")}
      <span style="font:700 15px/1 'Avenir Next',sans-serif;letter-spacing:.3em;background:{GOLD};-webkit-background-clip:text;color:transparent">PHRASE &amp; IDIOMS</span></div>
    <div style="margin-top:40px;display:inline-flex;align-self:flex-start;align-items:center;gap:10px;padding:10px 18px;border-radius:99px;background:rgba(255,255,255,.12);
      box-shadow:inset 0 0 0 1px rgba(255,255,255,.2);font:600 20px/1 'Avenir Next',sans-serif">🎉 {first} earned a new certificate</div>
    <div style="margin-top:26px;font:400 64px/1.05 {SCRIPT};color:#FBE7A6;white-space:nowrap">{c["name"]}</div>
    <div style="margin-top:14px;font:500 26px/1.3 'Avenir Next',sans-serif;opacity:.9">completed the</div>
    <div style="font:700 46px/1.1 'Avenir Next',sans-serif;letter-spacing:-.01em">{c["mission"]}</div>
    <div style="margin-top:26px;display:flex;gap:12px">{"".join(f'<span style="padding:10px 16px;border-radius:14px;background:rgba(255,255,255,.1);font:600 20px/1 Avenir Next,sans-serif"><b style="color:#FBE7A6">{v}</b> {l}</span>' for v, l in [(c["items"], "idioms"), (c["accuracy"] + "%", "accuracy"), (c["days"], "days")])}</div>
  </div>
  <div style="position:absolute;left:64px;bottom:50px;display:flex;align-items:center;gap:12px;font:600 21px/1 'Avenir Next',sans-serif">
    <span style="width:30px;height:30px;border-radius:50%;background:#34C759;display:grid;place-items:center"><svg width="18" height="18" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
    Verified · <span style="color:#FBE7A6">{c["url"]}</span></div>
  <div style="position:absolute;left:668px;top:150px;transform:rotate(-5deg);transform-origin:50% 50%">
    {certificate(.44, 10, False, c).replace('flex-shrink:0"', 'flex-shrink:0;box-shadow:0 30px 60px rgba(0,0,0,.45),0 0 0 6px rgba(255,255,255,.12)"', 1)}</div>
  <div style="position:absolute;left:1040px;top:398px">{seal(120)}</div>
</div>'''


def scaled(html, w, h, scale, radius=12, shadow=""):
    """Show a fixed-size piece (e.g. the 1200×630 social card) at a smaller size."""
    return (f'<div style="position:relative;width:{w * scale:.0f}px;height:{h * scale:.0f}px;border-radius:{radius}px;overflow:hidden;flex-shrink:0;{shadow}">'
            f'<div style="position:absolute;left:0;top:0;transform:scale({scale});transform-origin:0 0">{html}</div></div>')
