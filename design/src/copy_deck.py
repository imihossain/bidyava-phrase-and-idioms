"""Python twin of packages/shared/src/copy.ts — reads the same messages.json so mockups show real copy."""
import json
import os

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
with open(os.path.join(ROOT, "packages", "shared", "copy", "messages.json"), encoding="utf-8") as fh:
    DECK = json.load(fh)

DIALECTS = ["bn"]
LABEL = {"bn": "বাংলা", "en": "English"}
BN_DIGITS = str.maketrans("0123456789", "০১২৩৪৫৬৭৮৯")


def bn_digits(s):
    return s.translate(BN_DIGITS)


def say(key, dialect="bn", part="title", i=0, **vars):
    msg = DECK["messages"][key]
    variants = msg[part]
    d = "en" if dialect == "en" else "bn"
    line = variants.get(d) or variants["bn"]
    if isinstance(line, list):
        line = line[i % len(line)]
    if d != "en":
        line = bn_digits(line)
    for k, v in vars.items():
        s = str(v)
        if d != "en" and isinstance(v, (int, float)):
            s = bn_digits(s)
        line = line.replace("{" + k + "}", s)
    return line


def is_critical(key):
    return bool(DECK["messages"][key].get("critical"))
