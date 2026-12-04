#!/usr/bin/env python3
"""
Generate draw.io diagrams for the Phrase & Idioms project.

    python3 docs/diagrams/generate.py

Outputs (open with https://app.diagrams.net or the draw.io desktop / VS Code extension):
  docs/diagrams/database-erd.drawio  — Domain overview + full ERD (built from schema.prisma)
  docs/diagrams/app-flow.drawio      — Architecture, user flow, practice, exam, mission, admin

The ERD is parsed from packages/db/prisma/schema.prisma, so re-run this script
after changing the schema to keep the diagram in sync.
"""
import html
import os
import re
from xml.sax.saxutils import quoteattr

HERE = os.path.dirname(os.path.abspath(__file__))
SCHEMA = os.path.normpath(os.path.join(HERE, "..", "..", "packages", "db", "prisma", "schema.prisma"))


def esc(s):
    return html.escape(s, quote=False)


# ----------------------------------------------------------------------------
# draw.io primitives
# ----------------------------------------------------------------------------
class Page:
    def __init__(self, pid, name):
        self.pid, self.name = pid, name
        self.cells = []
        self.n = 0
        self.maxx, self.maxy = 800, 600

    def _id(self, prefix):
        self.n += 1
        return f"{self.pid}-{prefix}{self.n}"

    def vertex(self, value, x, y, w, h, style, parent="1", cid=None):
        cid = cid or self._id("v")
        if parent == "1":
            self.maxx, self.maxy = max(self.maxx, x + w), max(self.maxy, y + h)
        self.cells.append(
            f'<mxCell id={quoteattr(cid)} value={quoteattr(value)} style={quoteattr(style)} '
            f'vertex="1" parent={quoteattr(parent)}>'
            f'<mxGeometry x="{x:.0f}" y="{y:.0f}" width="{w:.0f}" height="{h:.0f}" as="geometry"/></mxCell>'
        )
        return cid

    def edge(self, src, tgt, style, value="", points=None):
        cid = self._id("e")
        pts = ""
        if points:
            pts = '<Array as="points">' + "".join(
                f'<mxPoint x="{x:.0f}" y="{y:.0f}"/>' for x, y in points) + "</Array>"
        self.cells.append(
            f'<mxCell id={quoteattr(cid)} value={quoteattr(value)} style={quoteattr(style)} edge="1" '
            f'parent="1" source={quoteattr(src)} target={quoteattr(tgt)}>'
            f'<mxGeometry relative="1" as="geometry">{pts}</mxGeometry></mxCell>'
        )
        return cid

    def xml(self):
        w, h = int(self.maxx + 60), int(self.maxy + 60)
        return (
            f"<diagram id={quoteattr(self.pid)} name={quoteattr(self.name)}>"
            f'<mxGraphModel dx="1400" dy="900" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" '
            f'arrows="1" fold="1" page="1" pageScale="1" pageWidth="{w}" pageHeight="{h}" math="0" shadow="0">'
            f'<root><mxCell id="0"/><mxCell id="1" parent="0"/>{"".join(self.cells)}</root>'
            f"</mxGraphModel></diagram>"
        )


def save(path, pages):
    with open(path, "w", encoding="utf-8") as f:
        f.write('<mxfile host="app.diagrams.net" agent="phrase-idioms/generate.py">')
        f.write("".join(p.xml() for p in pages))
        f.write("</mxfile>\n")
    print("wrote", os.path.relpath(path, os.getcwd()))


def title(page, text, sub, x=40, y=20):
    page.vertex(
        f'<b><span style="font-size:22px">{esc(text)}</span></b><br>'
        f'<span style="font-size:12px;color:#666666">{esc(sub)}</span>',
        x, y, 1000, 60, "text;html=1;align=left;verticalAlign=top;whiteSpace=wrap;")


def lane(page, label, x, y, w, h, fill="#f8f9fa", stroke="#b0b7c3"):
    page.vertex(
        f"<b>{esc(label)}</b>", x, y, w, h,
        f"rounded=1;arcSize=2;whiteSpace=wrap;html=1;fillColor={fill};strokeColor={stroke};"
        "dashed=1;verticalAlign=top;align=left;spacingLeft=12;spacingTop=6;fontSize=13;fontColor=#555555;")


# ----------------------------------------------------------------------------
# Prisma parsing
# ----------------------------------------------------------------------------
def parse_prisma(text):
    raw = {m.group(1): m.group(2) for m in re.finditer(r"^model\s+(\w+)\s*\{(.*?)^\}", text, re.M | re.S)}
    models = {}
    for name, body in raw.items():
        fields, pk, uniq, rels = [], [], set(), []
        for line in body.splitlines():
            line = line.split("//")[0].strip()
            if not line:
                continue
            if line.startswith("@@id"):
                pk += re.findall(r"\w+", re.search(r"\[(.*?)\]", line).group(1))
                continue
            if line.startswith("@@unique"):
                cols = re.findall(r"\w+", re.search(r"\[(.*?)\]", line).group(1))
                if len(cols) == 1:
                    uniq.add(cols[0])
                continue
            if line.startswith("@@"):
                continue
            parts = line.split()
            fname, ftype, attrs = parts[0], parts[1], " ".join(parts[2:])
            base = ftype.rstrip("?[]")
            if base in raw:  # relation field (virtual, not a column)
                r = re.search(r"fields:\s*\[(.*?)\]", attrs)
                if r:
                    rels.append({
                        "fks": [f.strip() for f in r.group(1).split(",")],
                        "target": base,
                        "optional": ftype.endswith("?"),
                    })
                continue
            if re.search(r"(^|\s)@id(\s|$)", attrs):
                pk.append(fname)
            if re.search(r"(^|\s)@unique(\s|$)", attrs):
                uniq.add(fname)
            fields.append((fname, ftype))
        fks = {f for r in rels for f in r["fks"]}
        models[name] = {"fields": fields, "pk": pk, "uniq": uniq, "rels": rels, "fks": fks}
    return models


# ----------------------------------------------------------------------------
# ERD
# ----------------------------------------------------------------------------
GROUP_COLORS = {
    "Auth & User": ("#e1d5e7", "#9673a6"),
    "Content": ("#dae8fc", "#6c8ebf"),
    "Practice & Progress": ("#d5e8d4", "#82b366"),
    "Exam": ("#ffe6cc", "#d79b00"),
    "Mission (7 / 15 day)": ("#f8cecc", "#b85450"),
    "Gamification": ("#fff2cc", "#d6b656"),
    "Other": ("#f5f5f5", "#666666"),
}
GROUPS = {
    "Content": [["Category", "ItemExample", "ItemEquivalent"], ["Item"], ["Question"], ["QuestionOption"]],
    "Exam": [["Exam"], ["ExamQuestion", "ExamAttempt"], ["ExamAnswer"]],
    "Auth & User": [["Session", "Account"], ["User"], ["PushToken", "Verification"]],
    "Practice & Progress": [["UserItemProgress", "DailyActivity"], ["PracticeSession", "XpEvent"], ["PracticeAnswer"]],
    "Gamification": [["Badge", "UserBadge"], ["Certificate"], ["CertificateShare"]],
    "Mission (7 / 15 day)": [["Mission", "UserMission"], ["MissionDay", "UserMissionDay"],
                             ["MissionTask", "UserMissionTask"], ["MissionTaskItem"]],
}
GROUP_ROWS = [["Content", "Exam"], ["Auth & User", "Practice & Progress", "Gamification"], ["Mission (7 / 15 day)"]]

HEAD, ROW_H = 30, 20
GPAD, GTITLE, COL_GAP, TBL_GAP, GROUP_GAP = 30, 34, 80, 30, 70


def table_size(m):
    longest = max(len(n) + len(t) for n, t in m["fields"])
    return max(210, 7 * (longest + 7) + 20), HEAD + ROW_H * len(m["fields"])


def erd_full(models):
    page = Page("erd", "2. Full ERD")
    title(page, "Phrase & Idioms — Database ERD",
          "PostgreSQL + Prisma · generated from packages/db/prisma/schema.prisma · PK = primary key, "
          "FK = foreign key, UQ = unique · crow's foot: many ⟶ one")

    groups = {k: [list(c) for c in v] for k, v in GROUPS.items()}
    placed = {t for cols in groups.values() for col in cols for t in col}
    missing = [m for m in models if m not in placed]
    rows = [list(r) for r in GROUP_ROWS]
    if missing:
        groups["Other"] = [missing]
        rows.append(["Other"])
    for cols in groups.values():
        for col in cols:
            col[:] = [t for t in col if t in models]

    # measure groups
    gsize = {}
    for g, cols in groups.items():
        cw = [max((table_size(models[t])[0] for t in col), default=0) for col in cols]
        ch = [sum(table_size(models[t])[1] for t in col) + TBL_GAP * (len(col) - 1) for col in cols]
        gsize[g] = (sum(cw) + COL_GAP * (len(cols) - 1) + 2 * GPAD, max(ch) + GTITLE + 2 * GPAD, cw)

    row_ids, tbl_group = {}, {}
    y = 100
    for row in rows:
        x = 40
        for g in row:
            gw, gh, colw = gsize[g]
            fill, stroke = GROUP_COLORS[g]
            page.vertex(f"<b>{esc(g)}</b>", x, y, gw, gh,
                        f"rounded=1;arcSize=3;whiteSpace=wrap;html=1;fillColor={fill};opacity=35;"
                        f"strokeColor={stroke};dashed=1;verticalAlign=top;align=left;spacingLeft=14;"
                        "spacingTop=6;fontSize=16;fontColor=#333333;")
            cx = x + GPAD
            for ci, col in enumerate(groups[g]):
                ty = y + GPAD + GTITLE
                for t in col:
                    m = models[t]
                    tw, th = table_size(m)
                    tid = page.vertex(
                        esc(t), cx, ty, colw[ci], th,
                        "swimlane;fontStyle=1;childLayout=stackLayout;horizontal=1;"
                        f"startSize={HEAD};horizontalStack=0;resizeParent=1;resizeParentMax=0;resizeLast=0;"
                        "collapsible=1;marginBottom=0;html=1;rounded=1;arcSize=4;"
                        f"fillColor={fill};strokeColor={stroke};swimlaneFillColor=#ffffff;fontSize=13;",
                        cid=f"t-{t}")
                    tbl_group[t] = g
                    for i, (fname, ftype) in enumerate(m["fields"]):
                        tags = []
                        if fname in m["pk"]:
                            tags.append('<font color="#b85450"><b>PK</b></font>')
                        if fname in m["fks"]:
                            tags.append('<font color="#3c78d8"><b>FK</b></font>')
                        if fname in m["uniq"] and fname not in m["pk"]:
                            tags.append('<font color="#9673a6"><b>UQ</b></font>')
                        nm = f"<b>{esc(fname)}</b>" if fname in m["pk"] else esc(fname)
                        label = (" ".join(tags) + " " if tags else "") + \
                            f'{nm} <font color="#999999">{esc(ftype)}</font>'
                        row_ids[(t, fname)] = page.vertex(
                            label, 0, HEAD + i * ROW_H, colw[ci], ROW_H,
                            "text;html=1;strokeColor=none;fillColor=none;align=left;verticalAlign=middle;"
                            "spacingLeft=8;spacingRight=4;overflow=hidden;rotatable=0;"
                            "points=[[0,0.5],[1,0.5]];portConstraint=eastwest;fontSize=11;",
                            parent=tid, cid=f"r-{t}-{fname}")
                    ty += th + TBL_GAP
                cx += colw[ci] + COL_GAP
            x += gw + GROUP_GAP
        y += max(gsize[g][1] for g in row) + GROUP_GAP

    # relations: FK row (child) ──< ... >── PK row (parent)
    for t, m in models.items():
        for r in m["rels"]:
            fk = r["fks"][0]
            target = r["target"]
            src = row_ids[(t, fk)]
            tgt = row_ids[(target, models[target]["pk"][0])]
            one_to_one = len(r["fks"]) == 1 and fk in m["uniq"]
            child_end = "ERzeroToOne" if one_to_one else "ERmany"
            parent_end = "ERzeroToOne" if r["optional"] else "ERmandOne"
            stroke = GROUP_COLORS[tbl_group[t]][1]
            page.edge(src, tgt,
                      f"edgeStyle=entityRelationEdgeStyle;html=1;rounded=0;startArrow={child_end};"
                      f"endArrow={parent_end};startFill=0;endFill=0;strokeColor={stroke};strokeWidth=1.2;")
    return page


def erd_overview(models):
    page = Page("overview", "1. Domain Overview")
    title(page, "Phrase & Idioms — Data domains",
          "High-level view of the 6 domains and how they connect. See page 2 for every table & column.")
    boxes = {
        "Content": (430, 110), "Exam": (900, 110),
        "Auth & User": (40, 400), "Practice & Progress": (660, 400),
        "Mission (7 / 15 day)": (430, 690), "Gamification": (900, 690),
    }
    blurbs = {
        "Content": "Idioms / phrases / proverbs in EN & BN, examples, cross-language equivalents, question bank",
        "Exam": "Free timed exams, server-graded attempts, leaderboard",
        "Auth & User": "Account, login (Google / email + password), preferred track, level, daily goal, streak, XP",
        "Practice & Progress": "Spaced-repetition (SM-2) progress per item, practice sessions, daily activity, XP ledger",
        "Mission (7 / 15 day)": "Mission templates (days → tasks) + each user's run with day unlocks & missed-day rule",
        "Gamification": "Badges, certificates with public verification code",
    }
    ids = {}
    for g, (x, y) in boxes.items():
        fill, stroke = GROUP_COLORS[g]
        tables = [t for col in GROUPS[g] for t in col]
        label = (f'<b><span style="font-size:15px">{esc(g)}</span></b><br>'
                 f'<span style="font-size:11px;color:#555555">{esc(blurbs[g])}</span><hr>'
                 + "<br>".join(f"• {esc(t)}" for t in tables))
        ids[g] = page.vertex(label, x, y, 330, 90 + 18 * len(tables),
                             f"rounded=1;arcSize=6;whiteSpace=wrap;html=1;fillColor={fill};strokeColor={stroke};"
                             "align=left;verticalAlign=top;spacing=12;fontSize=12;")
    links = [
        ("Auth & User", "Practice & Progress", "User 1─∗ progress, sessions, activity, XP"),
        ("Auth & User", "Content", "editors manage content"),
        ("Auth & User", "Mission (7 / 15 day)", "User 1─∗ UserMission"),
        ("Content", "Practice & Progress", "Item / Question 1─∗ progress & answers"),
        ("Content", "Exam", "Question 1─∗ ExamQuestion / ExamAnswer"),
        ("Content", "Mission (7 / 15 day)", "Item 1─∗ MissionTaskItem"),
        ("Exam", "Practice & Progress", "attempts add XP & DailyActivity"),
        ("Exam", "Mission (7 / 15 day)", "Exam 1─∗ MissionTask (EXAM)"),
        ("Mission (7 / 15 day)", "Practice & Progress", "UserMissionTask 1─∗ PracticeSession"),
        ("Mission (7 / 15 day)", "Gamification", "Mission → Badge · UserMission 1─1 Certificate → CertificateShare"),
    ]
    for a, b, lbl in links:
        page.edge(ids[a], ids[b],
                  "edgeStyle=orthogonalEdgeStyle;rounded=1;html=1;endArrow=block;endFill=1;strokeColor=#777777;"
                  "fontSize=11;labelBackgroundColor=#ffffff;", esc(lbl))
    # User ↔ Exam/Gamification links are listed in a note to avoid clutter
    page.vertex(
        "<b>How the learning track maps to data</b><br>"
        "• <b>ENGLISH</b> → only Item.lang = EN<br>"
        "• <b>BANGLA</b> → only Item.lang = BN<br>"
        "• <b>MIXED</b> → EN + BN interleaved; ItemEquivalent pairs shown together<br>"
        "• User.preferredTrack is the default; a practice session / exam / mission can carry its own track<br>"
        "• Every item stores meaningEn + meaningBn, so the UI language (User.uiLang) is independent of the track<br>"
        "• User.practiceLevel (EASY | MEDIUM | HARD) is the last level picked; PracticeSession.level stores it per session (null for Review)<br>"
        "• User.voice (MIXED | SHUDDHO | DHAKAIYA | CHATGAIYA | SYLHETI) sets the tone of app messages in the Bangla UI — docs/VOICE.md",
        40, 110, 360, 290,
        "shape=note;whiteSpace=wrap;html=1;size=16;fillColor=#fffde7;strokeColor=#d6b656;align=left;"
        "verticalAlign=top;spacing=10;fontSize=11;")
    page.vertex(
        "<b>Also linked to User</b><br>ExamAttempt · UserBadge · Certificate · PushToken · Session · Account",
        40, 700, 330, 70,
        "shape=note;whiteSpace=wrap;html=1;size=14;fillColor=#f5f5f5;strokeColor=#999999;align=left;"
        "verticalAlign=top;spacing=10;fontSize=11;")
    return page


# ----------------------------------------------------------------------------
# Flowcharts
# ----------------------------------------------------------------------------
KINDS = {
    "start": ("rounded=1;arcSize=50;whiteSpace=wrap;html=1;fillColor=#d5e8d4;strokeColor=#82b366;", 170, 50),
    "screen": ("rounded=1;arcSize=14;whiteSpace=wrap;html=1;fillColor=#e1d5e7;strokeColor=#9673a6;", 200, 64),
    "action": ("rounded=0;whiteSpace=wrap;html=1;fillColor=#dae8fc;strokeColor=#6c8ebf;", 200, 64),
    "decision": ("rhombus;whiteSpace=wrap;html=1;fillColor=#fff2cc;strokeColor=#d6b656;", 180, 90),
    "db": ("shape=cylinder3;whiteSpace=wrap;html=1;boundedLbl=1;backgroundOutline=1;size=8;"
           "fillColor=#f5f5f5;strokeColor=#666666;", 160, 64),
    "job": ("rounded=1;arcSize=14;whiteSpace=wrap;html=1;fillColor=#ffe6cc;strokeColor=#d79b00;dashed=1;", 200, 64),
    "link": ("shape=hexagon;perimeter=hexagonPerimeter2;whiteSpace=wrap;html=1;size=0.08;fillColor=#f5f5f5;"
             "strokeColor=#666666;", 200, 56),
    "note": ("shape=note;whiteSpace=wrap;html=1;size=14;fillColor=#fffde7;strokeColor=#d6b656;align=left;"
             "verticalAlign=top;spacing=10;", 300, 120),
}
SIDES = {"right": (1, 0.5), "left": (0, 0.5), "top": (0.5, 0), "bottom": (0.5, 1)}


def fmt(label):
    lines = label.split("\n")
    out = f"<b>{esc(lines[0])}</b>"
    if len(lines) > 1:
        out += "<br>" + "<br>".join(f'<span style="font-size:10px">{esc(l)}</span>' for l in lines[1:])
    return out


class Flow:
    def __init__(self, page, cw=240, ch=105, ox=40, oy=110):
        self.p, self.cw, self.ch, self.ox, self.oy = page, cw, ch, ox, oy
        self.ids = {}

    def at(self, col, row):
        return self.ox + col * self.cw + self.cw / 2, self.oy + row * self.ch + self.ch / 2

    def node(self, key, kind, label, col, row, w=None, h=None):
        style, dw, dh = KINDS[kind]
        w, h = w or dw, h or dh
        cx, cy = self.at(col, row)
        self.ids[key] = self.p.vertex(fmt(label), cx - w / 2, cy - h / 2, w, h, style + "fontSize=12;")
        return self.ids[key]

    def go(self, a, b, label="", exit=None, entry=None, via=None, dashed=False):
        st = ("edgeStyle=orthogonalEdgeStyle;rounded=1;orthogonalLoop=1;jettySize=auto;html=1;endArrow=block;"
              "endFill=1;strokeColor=#555555;fontSize=11;fontStyle=1;labelBackgroundColor=#ffffff;")
        if exit:
            st += "exitX={};exitY={};exitDx=0;exitDy=0;".format(*SIDES[exit])
        if entry:
            st += "entryX={};entryY={};entryDx=0;entryDy=0;".format(*SIDES[entry])
        if dashed:
            st += "dashed=1;strokeColor=#999999;fontStyle=0;"
        pts = [self.at(c, r) for c, r in via] if via else None
        self.p.edge(self.ids[a], self.ids[b], st, esc(label), pts)


def legend(page, x, y):
    items = [("start", "Start / End"), ("screen", "Screen (UI)"), ("action", "Server action / API"),
             ("decision", "Decision"), ("db", "DB tables touched"), ("job", "Background job"),
             ("link", "Go to another page")]
    page.vertex("<b>Legend</b>", x, y, 180, 24, "text;html=1;align=left;fontSize=13;")
    for i, (k, lbl) in enumerate(items):
        style = KINDS[k][0]
        page.vertex(esc(lbl), x, y + 30 + i * 38, 170, 30, style + "fontSize=11;")


def page_architecture():
    p = Page("arch", "1. System Architecture")
    title(p, "System Architecture", "One Next.js backend serves the web app, the admin panel and the mobile app's API")
    f = Flow(p, cw=270, ch=125, ox=60, oy=100)
    lane(p, "Clients", 55, 160, 1115, 115, "#faf5fc", "#9673a6")
    lane(p, "apps/web — Next.js server (Vercel)", 55, 290, 1115, 300, "#f3f7fd", "#6c8ebf")
    lane(p, "Data & infrastructure", 55, 610, 1115, 330, "#f7f7f7", "#999999")
    f.node("mob", "screen", "Mobile app\nExpo (React Native) · Android + iOS", 0, 0.45, w=230)
    f.node("web", "screen", "Web app\nNext.js App Router · learners", 1.5, 0.45, w=230)
    f.node("adm", "screen", "Admin panel\nNext.js /admin · editors & admins", 3, 0.45, w=230)
    f.node("api", "action", "REST API /api/v1\nRoute Handlers + Zod validation", 0, 1.6, w=230)
    f.node("rsc", "action", "Server Components & Server Actions\n(web + admin)", 2.25, 1.6, w=260)
    f.node("auth", "action", "Better Auth\nGoogle · email + password · bearer token for mobile", 0, 2.85, w=230, h=72)
    f.node("svc", "action", "Domain services (packages/core)\nSRS · Practice · Exam · Mission · XP / Streak · Leaderboard",
           1.5, 2.85, w=260, h=72)
    f.node("job", "job", "Scheduled jobs (Vercel Cron / Inngest)\nmission unlock · missed-day check · streak reset · reminders",
           3, 2.85, w=240, h=80)
    f.node("pg", "db", "PostgreSQL\nNeon / Supabase · Prisma ORM", 0, 4.25, w=200, h=80)
    f.node("redis", "db", "Redis (Upstash)\ncache · leaderboard · rate limit", 1.5, 4.25, w=200, h=80)
    f.node("r2", "db", "Object storage (Cloudflare R2)\naudio · images · certificate PDFs", 3, 4.25, w=220, h=80)
    f.node("push", "action", "Expo Push\n→ FCM / APNs", 0, 5.55, w=200, h=56)
    f.node("mail", "action", "Email (Resend)\nreset link · weekly progress", 1.5, 5.55, w=200, h=56)
    f.node("mono", "note",
           "Monorepo (Turborepo + pnpm)\napps/web · apps/mobile\npackages/db (Prisma) · packages/core (business logic)\n"
           "packages/shared (zod schemas, types, i18n)", 3, 5.7, w=280, h=96)
    f.go("mob", "api", "HTTPS + bearer")
    f.go("web", "rsc", "", exit="bottom", entry="top")
    f.go("adm", "rsc", "", exit="bottom", entry="top")
    f.go("api", "auth", "session")
    f.go("api", "svc", "", exit="bottom", entry="left")
    f.go("rsc", "svc", "", exit="bottom", entry="top")
    f.go("rsc", "auth", "", exit="left", entry="top", dashed=True)
    f.go("job", "svc")
    f.go("svc", "pg", "Prisma", exit="bottom", entry="top")
    f.go("svc", "redis", "", exit="bottom", entry="top")
    f.go("svc", "r2", "presigned URLs", exit="right", entry="top")
    f.go("auth", "pg", "", exit="bottom", entry="top")
    f.go("job", "push", "reminders", exit="bottom", entry="right", via=[(3.55, 3.6), (3.55, 5.2), (0.6, 5.2)])
    f.go("auth", "mail", "reset link", exit="right", entry="top", via=[(0.75, 3.1), (0.75, 5.0), (1.5, 5.0)], dashed=True)
    f.go("push", "mob", "notification", exit="left", entry="left", via=[(-0.6, 5.55), (-0.6, 0.45)], dashed=True)
    return p


def page_user_flow():
    p = Page("user", "2. Main User Flow")
    title(p, "Main User Flow (app & web)", "Onboarding → choose track (English / বাংলা / Mixed) → home → the 5 main areas")
    f = Flow(p, cw=240, ch=100)
    f.node("a", "start", "App / website opened", 2, 0)
    f.node("b", "decision", "Logged in?", 2, 1.1)
    f.node("c", "screen", "Onboarding (3 slides)\nidioms · phrases · বাগধারা · exams · missions", 4, 1.1)
    f.node("d", "screen", "Choose learning track\nEnglish · বাংলা · Mixed (both)", 4, 2.1)
    f.node("e", "screen", "Choose level & daily goal\nBeginner / Intermediate / Advanced · 5 / 10 / 20 a day", 4, 3.1)
    f.node("f", "screen", "Sign up / Log in\nGoogle · email + password\n(forgot → reset link by email)", 4, 4.1)
    f.node("g", "action", "Save profile\nUser.preferredTrack, level, dailyGoal, onboarded = true", 4, 5.1)
    f.node("h", "screen", "Home dashboard\nstreak 🔥 · today's goal · active mission · due reviews · suggested exam",
           2, 6.2, w=280, h=80)
    f.go("a", "b")
    f.go("b", "c", "No", exit="right", entry="left")
    f.go("c", "d")
    f.go("d", "e")
    f.go("e", "f")
    f.go("f", "g")
    f.go("g", "h", exit="bottom", entry="right", via=[(4, 6.2)])
    f.go("b", "h", "Yes", exit="bottom", entry="top")

    branches = [("learn", "screen", "Learn (library)", 0), ("prac", "screen", "Practice", 1),
                ("exam", "screen", "Exams (free)", 2), ("mis", "screen", "Missions (7 / 15 day)", 3),
                ("prof", "screen", "Profile & progress", 4)]
    for key, kind, lbl, col in branches:
        f.node(key, kind, lbl, col, 7.6, h=48)
        f.go("h", key, exit="bottom", entry="top")

    f.node("l1", "screen", "Categories\n→ item list filtered by track", 0, 8.7)
    f.node("l2", "screen", "Item detail\ntext · meaning BN + EN · examples · audio · equivalent idiom", 0, 9.8, h=76)
    f.node("l3", "action", "Bookmark / Mark as learned", 0, 10.9, h=50)
    f.node("l4", "db", "UserItemProgress\nstatus = LEARNING · dueAt = tomorrow", 0, 12, w=190)
    f.go("learn", "l1"); f.go("l1", "l2"); f.go("l2", "l3"); f.go("l3", "l4")

    f.node("pl", "link", "Practice flow\n(see page 3)", 1, 8.7)
    f.node("el", "link", "Exam flow\n(see page 4)", 2, 8.7)
    f.node("ml", "link", "Mission flow\n(see page 5)", 3, 8.7)
    f.go("prac", "pl"); f.go("exam", "el"); f.go("mis", "ml")

    f.node("p1", "screen", "Progress\nXP · level · streak · activity heatmap · mastered count", 4, 8.7)
    f.node("p2", "screen", "Badges & certificates", 4, 9.8, h=50)
    f.node("p3", "screen", "Settings\nswitch track · daily goal · reminder time · UI language", 4, 10.9)
    f.node("p4", "action", "Update User\ncontent & questions are re-filtered by the new track", 4, 12)
    f.go("prof", "p1"); f.go("p1", "p2"); f.go("p2", "p3"); f.go("p3", "p4")

    f.node("note", "note",
           "Track rules\nENGLISH → only English idioms & phrases (Item.lang = EN)\n"
           "BANGLA → only বাংলা বাগধারা / প্রবাদ (Item.lang = BN)\n"
           "MIXED → EN + BN interleaved ≈ 50/50, equivalent pairs shown side by side\n"
           "The track can be overridden per practice session, exam or mission", 2, 10.6, w=420, h=130)
    legend(p, 1280, 110)
    return p


def page_practice():
    p = Page("practice", "3. Practice Flow")
    title(p, "Practice Flow", "Flashcards / quiz / review with spaced repetition (SM-2), XP and streak")
    f = Flow(p, cw=250, ch=105)
    f.node("p0", "start", "Start practice\nfrom Home, Library or a Mission task", 1, 0, w=220, h=56)
    f.node("p1", "screen", "Choose mode\nFlashcard · Quiz · Review due", 1, 1)
    f.node("p2", "screen", "Choose level (Flashcard / Quiz)\nসহজ · মাঝারি · কঠিন — pre-selected from User.practiceLevel\n+ track (default = user's track)", 1, 2, w=230, h=80)
    f.node("p3", "action", "POST /api/v1/practice/sessions\ncreate PracticeSession", 1, 3)
    f.node("p4", "action", "Build question set\n① due items (dueAt ≤ now)  ② new items up to dailyGoal, filtered by level  ③ MIXED → interleave EN/BN",
           1, 4, w=230, h=80)
    f.node("p5", "screen", "Show question / flashcard\nMCQ · fill-blank · true/false · match", 1, 5)
    f.node("p6", "action", "POST …/sessions/:id/answers\nserver checks answer · saves PracticeAnswer", 1, 6)
    f.node("p7", "decision", "Correct?", 1, 7)
    f.node("p8a", "screen", "✓ Correct\n+1 / +2 / +3 XP (by level) · combo", 0, 8, w=180)
    f.node("p8b", "screen", "✗ Wrong\ncorrect answer + explanation + example", 2, 8)
    f.node("p9", "action", "Update UserItemProgress (SM-2)\nease · interval · dueAt · status (MASTERED after 5 good reviews)",
           1, 9, w=230, h=76)
    f.node("p10", "decision", "More questions?", 1, 10)
    f.node("p11", "action", "Finish session\nscore · xpEarned · endedAt", 1, 11)
    f.node("p12", "action", "Update User.xp + streak, DailyActivity\ninsert XpEvent · check badges", 1, 12)
    f.node("p13", "decision", "Started from a\nmission task?", 1, 13)
    f.node("p14", "action", "Update UserMissionTask.progress\n→ day complete? (see Mission flow)", 2.3, 13)
    f.node("p15", "screen", "Session summary\nscore · XP · newly mastered · next review time", 1, 14)
    f.node("p16", "start", "End", 1, 15, w=120, h=44)
    for a, b in [("p0", "p1"), ("p1", "p2"), ("p2", "p3"), ("p3", "p4"), ("p4", "p5"), ("p5", "p6"), ("p6", "p7"),
                 ("p11", "p12"), ("p12", "p13"), ("p15", "p16")]:
        f.go(a, b)
    f.go("p7", "p8a", "Yes", exit="left", entry="top")
    f.go("p7", "p8b", "No", exit="right", entry="top")
    f.go("p8a", "p9", exit="bottom", entry="left")
    f.go("p8b", "p9", exit="bottom", entry="right")
    f.go("p9", "p10")
    f.go("p10", "p5", "Yes", exit="right", entry="right", via=[(3, 10), (3, 5)])
    f.go("p10", "p11", "No")
    f.go("p13", "p14", "Yes", exit="right", entry="left")
    f.go("p13", "p15", "No")
    f.go("p14", "p15", exit="bottom", entry="right")
    for key, lbl, row, src in [("d1", "PracticeSession", 3, "p3"), ("d2", "PracticeAnswer", 6, "p6"),
                               ("d3", "UserItemProgress", 9, "p9"), ("d4", "User · DailyActivity\nXpEvent · UserBadge", 12, "p12")]:
        f.node(key, "db", lbl, 4, row)
        f.go(src, key, exit="right", entry="left", dashed=True)
    f.node("srs", "note",
           "SM-2 (simplified)\nquality q: wrong = 1, hard = 3, good = 4, easy = 5\n"
           "q < 3 → repetitions = 0, interval = 1 day\nelse interval = 1 → 3 → round(interval × ease)\n"
           "ease = max(1.3, ease + 0.1 − (5−q)(0.08 + (5−q)·0.02))", 4, 14.3, w=300, h=130)
    legend(p, 40, 400)
    return p


def page_exam():
    p = Page("exam", "4. Exam Flow")
    title(p, "Exam Flow (free)", "Timer enforced on the server · answers autosaved · graded on the server · leaderboard")
    f = Flow(p, cw=250, ch=105, ox=120)
    f.node("e0", "start", "Open Exams tab", 1, 0)
    f.node("e1", "screen", "Exam list — all FREE\nfilter: track (EN / BN / Mixed) · difficulty", 1, 1)
    f.node("e2", "screen", "Exam detail\n#questions · duration · pass % · my best score", 1, 2)
    f.node("e3", "decision", "Unfinished\nattempt?", 1, 3)
    f.node("e3b", "decision", "expiresAt\npassed?", 0, 3)
    f.node("e3c", "screen", "Resume attempt\nremaining time from server", 0, 5.5, w=190)
    f.node("e4", "decision", "Attempts left?\n(maxAttempts)", 1, 4.2)
    f.node("e4n", "screen", "Limit reached\nshow past results", 2.3, 4.2, w=180)
    f.node("e5", "action", "Create ExamAttempt\nexpiresAt = now + duration · totalMarks", 1, 5.4)
    f.node("e6", "action", "Load questions\nshuffled · options sent WITHOUT isCorrect", 1, 6.4)
    f.node("e7", "screen", "Answer question\ncountdown timer · question palette", 1, 7.4)
    f.node("e8", "action", "Autosave answer\nPUT /api/v1/exam-attempts/:id/answers", 1, 8.4)
    f.node("e9", "decision", "Submitted\nor time up?", 1, 9.5)
    f.node("e10", "action", "Server grades\ncompare with isCorrect · ignore answers after expiresAt · score, %, passed",
           1, 10.7, w=230, h=76)
    f.node("e11", "action", "Save attempt (SUBMITTED / EXPIRED)\nXP · XpEvent · DailyActivity · Redis leaderboard",
           1, 11.8, w=230, h=72)
    f.node("e12", "screen", "Result\nscore · pass / fail · XP · rank", 1, 12.9)
    f.node("r1", "screen", "Retake\n(back to exam detail)", 0, 14, w=180)
    f.node("r2", "screen", "Review answers\ncorrect answer + explanation", 1, 14)
    f.node("r3", "screen", "Leaderboard\nper exam · this week", 2, 14, w=180)
    for a, b in [("e0", "e1"), ("e1", "e2"), ("e2", "e3"), ("e5", "e6"), ("e6", "e7"), ("e7", "e8"), ("e8", "e9"),
                 ("e10", "e11"), ("e11", "e12")]:
        f.go(a, b)
    f.go("e3", "e3b", "Yes", exit="left", entry="right")
    f.go("e3", "e4", "No")
    f.go("e3b", "e3c", "No", exit="bottom", entry="top")
    f.go("e3c", "e7", exit="bottom", entry="left", via=[(0, 7.4)])
    f.go("e3b", "e10", "Yes → auto-grade", exit="left", entry="left", via=[(-0.6, 3), (-0.6, 10.7)])
    f.go("e4", "e4n", "No", exit="right", entry="left")
    f.go("e4", "e5", "Yes")
    f.go("e9", "e7", "No — keep answering", exit="right", entry="right", via=[(2.9, 9.5), (2.9, 7.4)])
    f.go("e9", "e10", "Yes")
    f.go("e12", "r1", exit="bottom", entry="top")
    f.go("e12", "r2", exit="bottom", entry="top")
    f.go("e12", "r3", exit="bottom", entry="top")
    for key, lbl, row, src in [("d1", "ExamAttempt", 5.4, "e5"), ("d2", "ExamAnswer\n(upsert per question)", 8.4, "e8"),
                               ("d3", "ExamAttempt · User\nXpEvent · DailyActivity", 11.8, "e11")]:
        f.node(key, "db", lbl, 3.8, row, w=180)
        f.go(src, key, exit="right", entry="left", dashed=True)
    f.node("note", "note",
           "Anti-cheat basics\n• timer lives on the server (expiresAt), client only displays it\n"
           "• correct answers never sent before submit\n• one IN_PROGRESS attempt per user per exam\n"
           "• answers saved after expiresAt are ignored", 3.8, 1.6, w=300, h=130)
    legend(p, 1340, 400)
    return p


def page_mission():
    p = Page("mission", "5. Mission Flow (7 / 15 day)")
    title(p, "Mission Flow — 7-day & 15-day challenges",
          "Left: what the learner does · Right: the daily background job that unlocks days & applies the missed-day rule")
    f = Flow(p, cw=235, ch=105, ox=60)
    lane(p, "Learner", 40, 100, 760, 1700, "#fcfaff", "#9673a6")
    lane(p, "Daily background job", 830, 100, 640, 1100, "#fffaf3", "#d79b00")
    f.node("m0", "start", "Open Missions tab", 1, 0.2)
    f.node("m1", "screen", "Mission list\n7-day & 15-day · per track (EN / BN / Mixed)", 1, 1.2)
    f.node("m2", "screen", "Mission detail\nday-by-day plan · rewards · badge", 1, 2.2)
    f.node("m3", "decision", "Already ACTIVE\non this mission?", 1, 3.2)
    f.node("m3a", "screen", "Continue current run", 0, 4.4, w=170, h=50)
    f.node("m4", "action", "Join mission\ncreate UserMission + N UserMissionDay (day 1 AVAILABLE, rest LOCKED, "
                           "unlocksOn = start + n−1 days) + UserMissionTasks", 1, 4.5, w=230, h=96)
    f.node("m5", "action", "Schedule daily reminder\n(user's reminder time)", 1, 5.6, h=56)
    f.node("m6", "screen", "Today's mission\nDay X / N · task checklist · progress bar", 1, 6.6)
    f.node("m7", "screen", "Do a task\nLearn N items · Practice · Quiz · Review · Exam", 1, 7.6)
    f.node("m8", "action", "Task progress updated\n(from practice / exam result)", 1, 8.6)
    f.node("m9", "decision", "All tasks of\nthe day done?", 1, 9.7)
    f.node("m10", "action", "Day COMPLETED\n+day XP · streak + 1", 1, 10.8)
    f.node("m11", "decision", "Last day?", 1, 11.9)
    f.node("m11n", "screen", "🔒 Come back tomorrow\nnext day unlocks at midnight", 2.2, 11.9, w=190)
    f.node("m12", "action", "Mission COMPLETED\n+mission XP · award Badge · generate Certificate (snapshot · PDF · og image · verify code)",
           1, 13.1, w=230, h=76)
    f.node("m13", "screen", "🎉 Celebration\nshare to LinkedIn / Facebook (English caption) · public /v/{code} · next mission", 1, 14.2)
    f.node("m14", "start", "End", 1, 15.1, w=120, h=44)
    for a, b in [("m0", "m1"), ("m1", "m2"), ("m2", "m3"), ("m4", "m5"), ("m5", "m6"), ("m6", "m7"), ("m7", "m8"),
                 ("m8", "m9"), ("m10", "m11"), ("m12", "m13"), ("m13", "m14")]:
        f.go(a, b)
    f.go("m3", "m3a", "Yes", exit="left", entry="top")
    f.go("m3", "m4", "No")
    f.go("m3a", "m6", exit="bottom", entry="left", via=[(0, 6.6)])
    f.go("m9", "m7", "No", exit="left", entry="left", via=[(-0.05, 9.7), (-0.05, 7.6)])
    f.go("m9", "m10", "Yes")
    f.go("m11", "m11n", "No", exit="right", entry="left")
    f.go("m11", "m12", "Yes")

    f.node("c0", "job", "Daily job\nruns hourly → users whose local time is 00:05", 3.7, 0.4, w=220)
    f.node("c1", "action", "For each ACTIVE UserMission", 3.7, 1.4, h=50)
    f.node("c2", "decision", "Yesterday's day\nCOMPLETED?", 3.7, 2.5)
    f.node("c3", "action", "Mark day MISSED\nmissedDays + 1", 5, 2.5, w=180)
    f.node("c4", "decision", "missedDays >\ngraceDays?", 5, 3.7)
    f.node("c5", "action", "UserMission = FAILED\npush: \"Restart the mission?\"", 5, 5, w=190)
    f.node("c6", "action", "Unlock today's day\nstatus = AVAILABLE", 3.7, 3.7, w=180)
    f.node("c7", "job", "Push: \"Day X is ready! 🔥\"\nExpo Push → FCM / APNs", 3.7, 5, w=200)
    f.go("c0", "c1"); f.go("c1", "c2")
    f.go("c2", "c3", "No", exit="right", entry="left")
    f.go("c2", "c6", "Yes")
    f.go("c3", "c4")
    f.go("c4", "c5", "Yes")
    f.go("c4", "c6", "No (catch-up allowed)", exit="left", entry="right")
    f.go("c6", "c7")
    f.go("c7", "m6", "notification", exit="bottom", entry="right", via=[(3.7, 6.6)], dashed=True)
    f.go("m11n", "c0", "next day", exit="right", entry="right", via=[(5.75, 11.9), (5.75, 0.4)], dashed=True)
    f.node("rule", "note",
           "Missed-day rule\n• graceDays: 7-day = 1, 15-day = 2 (set per mission)\n"
           "• a missed day stays playable as catch-up\n• missedDays > graceDays → FAILED; the user can restart\n"
           "• the streak counts any day where the daily goal was met", 4.35, 7.4, w=380, h=130)
    f.node("ex", "note",
           "Example 7-day English mission\nDay 1–6: learn 5 idioms → practice 10 q → quiz 5 q\n"
           "Day 7: review all 30 + final mini-exam (pass ≥ 60 %)\n15-day: 3 blocks of 5 days, a mini-exam each block",
           4.35, 9, w=380, h=110)
    legend(p, 1600, 110)
    return p


def page_admin():
    p = Page("admin", "6. Admin / Content Flow")
    title(p, "Admin Panel — content, questions, exams, missions", "Next.js /admin · only role = ADMIN / EDITOR")
    f = Flow(p, cw=250, ch=105)
    f.node("a0", "start", "Admin login\nrole = ADMIN / EDITOR", 2, 0, w=200, h=56)
    f.node("a1", "screen", "Admin dashboard\nDAU · new users · mission completion · exam pass rate", 2, 1, w=240)
    cols = [
        ("c", "Content library", ["Categories CRUD\nname EN + BN · icon · order",
                                  "Item CRUD\ntext · meaning BN/EN · examples · audio (R2) · equivalents",
                                  "Bulk import CSV / Excel\nvalidate → preview → save as DRAFT"]),
        ("q", "Question bank", ["Auto-generate questions\nfrom items · distractors = same lang + category",
                                "Manual create / edit\nMCQ · fill-blank · true/false · match"]),
        ("e", "Exam builder", ["Exam settings\ntitle EN/BN · track · difficulty · duration · pass %",
                               "Add questions\nmanual pick or random by filter"]),
        ("m", "Mission builder", ["Mission settings\n7 or 15 days · track · grace days · badge",
                                  "Per day: tasks\nLEARN_ITEMS · PRACTICE · QUIZ · EXAM + attach items / exam"]),
        ("u", "Users & reports", ["Manage users\nroles · block · export CSV"]),
    ]
    f.node("pv", "decision", "Preview OK?", 2, 6.2)
    for ci, (k, head, steps) in enumerate(cols):
        f.node(k, "screen", head, ci, 2.2, h=48)
        f.go("a1", k, exit="bottom", entry="top")
        prev = k
        for si, s in enumerate(steps):
            key = f"{k}{si}"
            f.node(key, "action", s, ci, 3.3 + si * 1.05, h=72)
            f.go(prev, key)
            prev = key
        if k != "u":
            f.go(prev, "pv", exit="bottom", entry="top")
    f.node("pf", "screen", "Fix & edit", 0.7, 6.2, w=150, h=48)
    f.go("pv", "pf", "No", exit="left", entry="right")
    f.node("pub", "action", "Status DRAFT → PUBLISHED\nrevalidateTag() · clear Redis cache", 2, 7.4)
    f.node("live", "screen", "Live in app & web\nlearners see it in their track", 2, 8.4)
    f.node("end", "start", "End", 2, 9.3, w=120, h=44)
    f.go("pv", "pub", "Yes"); f.go("pub", "live"); f.go("live", "end")
    f.node("note", "note",
           "Content rules\n• every item needs meaningEn + meaningBn\n• ≥ 3 options for MCQ, exactly 1 correct\n"
           "• only PUBLISHED content reaches learners\n• audio & images uploaded to R2 via presigned URL",
           3.6, 6.9, w=320, h=130)
    legend(p, 1330, 110)
    return p


def main():
    with open(SCHEMA, encoding="utf-8") as fh:
        models = parse_prisma(fh.read())
    save(os.path.join(HERE, "database-erd.drawio"), [erd_overview(models), erd_full(models)])
    save(os.path.join(HERE, "app-flow.drawio"),
         [page_architecture(), page_user_flow(), page_practice(), page_exam(), page_mission(), page_admin()])
    print(f"{len(models)} tables, {sum(len(m['rels']) for m in models.values())} relations")


if __name__ == "__main__":
    main()
