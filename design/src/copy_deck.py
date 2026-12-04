"""Python twin of packages/shared/src/copy.ts — reads the same messages.json so mockups show real copy.

    say("answer.correct", "chatgaiya")            → "জব্বর অইয়ে!"
    say("auth.login_failed", "chatgaiya", "body", left=2) → shuddho body (critical), Bangla digits
"""
import json
import os

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
with open(os.path.join(ROOT, "packages", "shared", "copy", "messages.json"), encoding="utf-8") as fh:
    DECK = json.load(fh)

DIALECTS = DECK["voices"]
LABEL = {"shuddho": "শুদ্ধ", "dhakaiya": "ঢাকাইয়া", "chatgaiya": "চাটগাঁইয়া", "sylheti": "সিলেটি", "en": "English"}
BN_DIGITS = str.maketrans("0123456789", "০১২৩৪৫৬৭৮৯")


def bn_digits(s):
    return s.translate(BN_DIGITS)


def say(key, dialect="shuddho", part="title", i=0, **vars):
    msg = DECK["messages"][key]
    variants = msg[part]
    d = dialect
    if part == "body" and msg.get("critical") and dialect != "en":
        d = "shuddho"
    line = variants.get(d) or variants["shuddho"]
    if isinstance(line, list):
        line = line[i % len(line)]
    if dialect != "en":
        line = bn_digits(line)
    for k, v in vars.items():
        s = str(v)
        if dialect != "en" and isinstance(v, (int, float)):
            s = bn_digits(s)
        line = line.replace("{" + k + "}", s)
    return line


def is_critical(key):
    return bool(DECK["messages"][key].get("critical"))
