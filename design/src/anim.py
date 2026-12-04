"""Animated SVG illustrations (CSS keyframes live in app.css, classes a-*).

Rule: the resting (un-animated) state of every element is the final frame. Screenshots add
html.still (or the OS asks for reduced motion) and simply switch animation off, so stills
look finished. Open design/html/index.html to see them move.

In the app these map to react-native-svg + Reanimated (mobile) and the same CSS (web).
"""
import itertools

_n = itertools.count(1)


def _id(p):
    return f"{p}{next(_n)}"


def star4(cx, cy, r, color, cls="a-twinkle"):
    """Four-point sparkle."""
    k = r * .28
    d = (f"M{cx} {cy - r}Q{cx + k} {cy - k} {cx + r} {cy}Q{cx + k} {cy + k} {cx} {cy + r}"
         f"Q{cx - k} {cy + k} {cx - r} {cy}Q{cx - k} {cy - k} {cx} {cy - r}Z")
    return f'<path class="{cls}" d="{d}" fill="{color}"/>'


def flame(size=24, cls=""):
    g = _id("fl")
    return (f'<svg class="{cls}" width="{size}" height="{size}" viewBox="0 0 24 24">'
            f'<defs><linearGradient id="{g}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#FF3B30"/>'
            f'<stop offset=".55" stop-color="#FF8A00"/><stop offset="1" stop-color="#FFB340"/></linearGradient></defs>'
            f'<path class="a-flicker" fill="url(#{g})" d="M12 1.5c.6 3.1 2.6 4.9 4.3 6.7 1.7 1.8 2.9 3.9 2.9 6.6a7.2 7.2 0 1 1-14.4 0c0-2.1.9-3.8 2.1-5 .2 1.7 1.2 2.9 2.6 3.3C9.1 10.1 10 5.6 12 1.5z"/>'
            f'<path class="a-flicker-in" fill="#FFE36E" d="M12 11.6c.3 1.5 1.3 2.4 2 3.3.6.8 1 1.6 1 2.5a3 3 0 1 1-6 0c0-1.2.6-2.2 1.4-2.9.1.8.6 1.4 1.3 1.5-.2-1.5 0-3 .3-4.4z"/></svg>')


def check_badge(size=64, color="#34C759"):
    g = _id("ck")
    rays = "".join(
        f'<line x1="{32 + 25 * c:.1f}" y1="{32 + 25 * s:.1f}" x2="{32 + 30 * c:.1f}" y2="{32 + 30 * s:.1f}" />'
        for c, s in [(1, 0), (.707, .707), (0, 1), (-.707, .707), (-1, 0), (-.707, -.707), (0, -1), (.707, -.707)])
    return (f'<svg width="{size}" height="{size}" viewBox="0 0 64 64"><defs><linearGradient id="{g}" x1="0" y1="0" x2="1" y2="1">'
            f'<stop offset="0" stop-color="#5BE27F"/><stop offset="1" stop-color="{color}"/></linearGradient></defs>'
            f'<g class="a-burst" stroke="{color}" stroke-width="3" stroke-linecap="round" opacity=".55">{rays}</g>'
            f'<circle class="a-pop" cx="32" cy="32" r="20" fill="url(#{g})"/>'
            f'<path class="a-draw" style="--len:30" d="M23 32.5l6 6 12-13" fill="none" stroke="#fff" stroke-width="4.2" '
            f'stroke-linecap="round" stroke-linejoin="round"/></svg>')


def x_badge(size=64):
    g = _id("xb")
    return (f'<svg class="a-shake" width="{size}" height="{size}" viewBox="0 0 64 64"><defs><linearGradient id="{g}" x1="0" y1="0" x2="1" y2="1">'
            f'<stop offset="0" stop-color="#FF7A70"/><stop offset="1" stop-color="#FF3B30"/></linearGradient></defs>'
            f'<circle cx="32" cy="32" r="22" fill="url(#{g})"/>'
            f'<path class="a-draw" style="--len:20" d="M25 25l14 14M39 25 25 39" fill="none" stroke="#fff" stroke-width="4.2" stroke-linecap="round"/></svg>')


def bell(size=24, color="#FF9500"):
    return (f'<svg width="{size}" height="{size}" viewBox="0 0 24 24"><g class="a-ring">'
            f'<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" fill="{color}" stroke="{color}" stroke-width="1.6" stroke-linejoin="round"/>'
            f'<path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" fill="none" stroke="{color}" stroke-width="2" stroke-linecap="round"/></g>'
            f'<circle cx="18.5" cy="5" r="3.2" fill="#FF3B30" stroke="#fff" stroke-width="1.4"/></svg>')


def wifi_off(size=96):
    return (f'<svg width="{size}" height="{size}" viewBox="0 0 96 96">'
            f'<circle class="a-pulse" cx="48" cy="48" r="30" fill="none" stroke="#FF3B30" stroke-width="2" opacity=".18"/>'
            f'<circle class="a-pulse d2" cx="48" cy="48" r="38" fill="none" stroke="#FF3B30" stroke-width="2" opacity=".1"/>'
            f'<circle cx="48" cy="48" r="26" fill="#FFEBEA"/>'
            f'<g transform="translate(34 34) scale(1.17)" fill="none" stroke="#FF3B30" stroke-width="2.2" stroke-linecap="round">'
            f'<path d="M12 20h.01"/><path d="M8.5 16.43a5 5 0 0 1 7 0"/><path d="M2 8.82a15 15 0 0 1 4.17-2.65"/>'
            f'<path d="M10.66 5c4.01-.36 8.14.9 11.34 3.76"/><path d="M16.85 11.25a10 10 0 0 1 2.22 1.68"/>'
            f'<path d="M5 12.86a10 10 0 0 1 5.17-2.69"/><path d="m2 2 20 20"/></g></svg>')


def envelope(size=150):
    g = _id("en")
    return (f'<svg width="{size}" height="{size * .8:.0f}" viewBox="0 0 150 120"><defs>'
            f'<linearGradient id="{g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3D9BFF"/><stop offset="1" stop-color="#0064E0"/></linearGradient></defs>'
            f'<g class="a-float">'
            f'<path d="M25 52 75 18l50 34v52a8 8 0 0 1-8 8H33a8 8 0 0 1-8-8z" fill="#1F6FD6"/>'
            f'<g class="a-rise"><rect x="40" y="26" width="70" height="62" rx="8" fill="#fff"/>'
            f'<rect x="50" y="38" width="38" height="6" rx="3" fill="#CFE3FF"/><rect x="50" y="50" width="50" height="6" rx="3" fill="#E3EFFF"/>'
            f'<rect x="50" y="62" width="30" height="6" rx="3" fill="#E3EFFF"/></g>'
            f'<path d="M25 56l50 30 50-30v48a8 8 0 0 1-8 8H33a8 8 0 0 1-8-8z" fill="url(#{g})"/>'
            f'<path d="M25 112l42-34m58 34-42-34" stroke="#0057C2" stroke-width="2" opacity=".35"/></g>'
            f'{star4(16, 30, 7, "#FFD60A")}{star4(136, 22, 9, "#FF9500", "a-twinkle d2")}{star4(132, 92, 6, "#AF52DE", "a-twinkle d3")}</svg>')


def padlock(size=120):
    g = _id("pl")
    return (f'<svg width="{size}" height="{size}" viewBox="0 0 120 120"><defs>'
            f'<linearGradient id="{g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#19B38F"/><stop offset="1" stop-color="#086E66"/></linearGradient></defs>'
            f'<g class="a-float"><path d="M40 52V40a20 20 0 0 1 40 0v12" fill="none" stroke="#9AD9C6" stroke-width="10" stroke-linecap="round"/>'
            f'<rect x="26" y="50" width="68" height="54" rx="16" fill="url(#{g})"/>'
            f'<circle cx="60" cy="72" r="7" fill="#fff"/><rect x="57" y="74" width="6" height="16" rx="3" fill="#fff"/></g>'
            f'{star4(18, 40, 8, "#FFD60A")}{star4(102, 26, 6, "#FF9500", "a-twinkle d2")}{star4(104, 96, 7, "#34C759", "a-twinkle d3")}</svg>')


def key_art(size=120):
    g = _id("ky")
    return (f'<svg width="{size}" height="{size}" viewBox="0 0 120 120"><defs>'
            f'<linearGradient id="{g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFB340"/><stop offset="1" stop-color="#FF8A00"/></linearGradient></defs>'
            f'<g class="a-float"><g transform="rotate(-35 60 60)"><circle cx="40" cy="60" r="22" fill="url(#{g})"/><circle cx="40" cy="60" r="8" fill="#FFF1DE"/>'
            f'<rect x="56" y="54" width="48" height="12" rx="6" fill="url(#{g})"/><rect x="86" y="62" width="9" height="14" rx="3" fill="#FF8A00"/>'
            f'<rect x="72" y="62" width="8" height="10" rx="3" fill="#FF8A00"/></g></g>'
            f'{star4(20, 26, 8, "#0B8A6F")}{star4(100, 96, 7, "#AF52DE", "a-twinkle d2")}{star4(98, 20, 6, "#FFD60A", "a-twinkle d3")}</svg>')


def trophy(size=120):
    g, c = _id("tr"), _id("tc")
    return (f'<svg width="{size}" height="{size}" viewBox="0 0 120 120"><defs>'
            f'<linearGradient id="{g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE066"/><stop offset="1" stop-color="#FFAA00"/></linearGradient>'
            f'<clipPath id="{c}"><path d="M36 18h48v30a24 24 0 0 1-48 0z"/></clipPath></defs>'
            f'<g class="a-pop"><path d="M36 26H24a12 12 0 0 0 12 22M84 26h12a12 12 0 0 1-12 22" fill="none" stroke="#FFAA00" stroke-width="6"/>'
            f'<path d="M36 18h48v30a24 24 0 0 1-48 0z" fill="url(#{g})"/>'
            f'<g clip-path="url(#{c})"><rect class="a-shine" x="-30" y="10" width="16" height="70" fill="#fff" opacity=".55"/></g>'
            f'<rect x="54" y="70" width="12" height="16" fill="#FFAA00"/><rect x="40" y="86" width="40" height="12" rx="4" fill="#C77700"/></g>'
            f'{star4(18, 22, 8, "#FFD60A")}{star4(104, 16, 7, "#FF9500", "a-twinkle d2")}{star4(106, 80, 6, "#34C759", "a-twinkle d3")}</svg>')


def gauge(level="medium", size=150):
    """Half-circle level meter; the needle swings to সহজ / মাঝারি / কঠিন."""
    ang = {"easy": -60, "medium": 0, "hard": 60}[level]
    import math

    def arc(a0, a1, col):
        r, cx, cy = 52, 75, 72
        p = lambda a: (cx + r * math.cos(math.radians(a - 90)), cy + r * math.sin(math.radians(a - 90)))
        (x0, y0), (x1, y1) = p(a0), p(a1)
        return f'<path d="M{x0:.1f} {y0:.1f}A{r} {r} 0 0 1 {x1:.1f} {y1:.1f}" fill="none" stroke="{col}" stroke-width="14" stroke-linecap="round"/>'
    return (f'<svg width="{size}" height="{size * .6:.0f}" viewBox="0 0 150 90">'
            f'{arc(-84, -34, "#34C759")}{arc(-26, 26, "#FF9500")}{arc(34, 84, "#FF3B30")}'
            f'<g class="a-needle" style="transform:rotate({ang}deg);transform-origin:75px 72px">'
            f'<path d="M72 72 75 30 78 72z" fill="#1C1C1E"/></g><circle cx="75" cy="72" r="8" fill="#1C1C1E"/>'
            f'<circle cx="75" cy="72" r="3" fill="#fff"/></svg>')


def wave_hand(size=110):
    return (f'<svg width="{size}" height="{size}" viewBox="0 0 110 110">'
            f'<g transform="translate(19 17) scale(3)"><g class="a-wave">'
            f'<path d="M18 11V6a2 2 0 0 0-4 0M14 10V4a2 2 0 0 0-4 0v2M10 10.5V6a2 2 0 0 0-4 0v8M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15" '
            f'fill="#FFCB4C" stroke="#E08A00" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></g></g>'
            f'{star4(14, 24, 7, "#0B8A6F")}{star4(96, 16, 8, "#AF52DE", "a-twinkle d2")}{star4(100, 90, 6, "#007AFF", "a-twinkle d3")}</svg>')


def sparkle_burst(size=28):
    return (f'<svg width="{size}" height="{size}" viewBox="0 0 28 28">{star4(14, 14, 10, "#FFD60A")}'
            f'{star4(24, 5, 4, "#FF9500", "a-twinkle d2")}{star4(4, 22, 3.5, "#AF52DE", "a-twinkle d3")}</svg>')


def confetti(pieces=None):
    """Absolutely positioned confetti; each piece falls in, then rests where it is drawn."""
    pieces = pieces or [(10, 18, 12, "3px", "#FF9500", 20), (82, 14, 10, "50%", "#AF52DE", 0), (22, 72, 9, "50%", "#007AFF", 0),
                        (88, 64, 13, "3px", "#0B8A6F", 40), (64, 8, 8, "50%", "#FF3B30", 0), (36, 10, 8, "2px", "#34C759", 60),
                        (70, 84, 10, "2px", "#FFD60A", 15), (6, 48, 7, "50%", "#AF52DE", 0), (50, 4, 9, "2px", "#FF9500", 30),
                        (94, 40, 8, "50%", "#FFD60A", 0)]
    return "".join(f'<i class="a-fall" style="position:absolute;left:{x}%;top:{y}%;width:{s}px;height:{s}px;border-radius:{r};'
                   f'background:{c};transform:rotate({a}deg);animation-delay:{i * .07:.2f}s"></i>'
                   for i, (x, y, s, r, c, a) in enumerate(pieces))


def level_art(level, size=52):
    """Tile art for the level cards: sprout (easy), bolt (medium), mountain + flag (hard)."""
    if level == "easy":
        inner = ('<g class="a-breathe"><path d="M26 40V26" stroke="#0C7A5E" stroke-width="3" stroke-linecap="round"/>'
                 '<path d="M26 28c-8 0-12-5-12-12 8 0 12 5 12 12z" fill="#34C759"/><path d="M26 25c0-7 4-11 12-11 0 7-4 11-12 11z" fill="#1FA884"/></g>'
                 '<ellipse cx="26" cy="41" rx="10" ry="3" fill="#0C7A5E" opacity=".18"/>')
        bg = "#C8F0DE"
    elif level == "medium":
        inner = ('<path class="a-breathe" d="M29 8 15 29h10l-3 15 15-22H27z" fill="#FF9500" stroke="#E07800" stroke-width="1.5" stroke-linejoin="round"/>')
        bg = "#FFDDBF"
    else:
        inner = ('<path d="M6 42 20 18l7 11 5-7 14 20z" fill="#FF6A5F"/><path d="M20 18l4 6-4 3-3-2z" fill="#fff"/>'
                 '<g class="a-wave" style="transform-origin:0% 100%"><path d="M32 22V9" stroke="#1C1C1E" stroke-width="2" stroke-linecap="round"/>'
                 '<path d="M32 9h9l-2.5 3.5L41 16h-9z" fill="#FF3B30"/></g>')
        bg = "#FFD3D9"
    return (f'<div style="width:{size}px;height:{size}px;border-radius:16px;background:{bg};display:grid;place-items:center;flex-shrink:0">'
            f'<svg width="{size - 6}" height="{size - 6}" viewBox="0 0 52 52">{inner}</svg></div>')


# category tiles for the library: (glyph, gradient) — replaces emoji
CAT_TILE = {"Emotions": ("smile", "orange"), "Work &amp; money": ("briefcase", "blue"), "Time": ("clock", "purple"),
            "Food": ("utensils", "pink"), "Animals": ("paw", "brand"), "Exam favourites": ("cap", "indigo")}
