"""Bangla UI for the mobile mockups.

Screens are written with English labels (that *is* the `en` locale). At build time every mobile
screen goes through localize(): text nodes are swapped for simple spoken Bangla (TR below), app
messages come from packages/shared/copy/messages.json in the voice set for that screen
(SCREEN_VOICE), and numbers become Bangla digits.

Never touched: elements with translate="no" (status bar, certificate), svg/style,
emails / URLs / certificate IDs, and learning content (English idioms, meanings, examples are
simply not in TR).
"""
import re

from copy_deck import say, bn_digits, LABEL


class M:
    """A message from the copy deck, resolved with the screen's voice."""

    def __init__(self, key, part="title", i=0, **vars):
        self.key, self.part, self.i, self.vars = key, part, i, vars

    def text(self, dialect):
        return say(self.key, dialect, self.part, self.i, **self.vars)


# which voice each screen demonstrates (anything not listed = shuddho)
SCREEN_VOICE = {
    "07-sign-up": "dhakaiya",
    "07b-log-in": "sylheti",
    "07c-login-error": "chatgaiya",
    "07e-reset-sent": "dhakaiya",
    "08-welcome": "sylheti",
    "09-home": "dhakaiya",
    "16-answer-correct": "chatgaiya",
    "17-answer-wrong": "sylheti",
    "20-practice-summary": "dhakaiya",
    "24-exam-submit": "sylheti",
    "25-exam-result": "chatgaiya",
    "31-day-complete": "sylheti",
    "32-mission-complete": "dhakaiya",
    "35c-shared": "dhakaiya",
    "37-offline": "dhakaiya",
}


def voice_note(sid):
    d = SCREEN_VOICE.get(sid)
    return f" · মেসেজ: {LABEL[d]}" if d else ""


TR = {
    # --- tabs, common actions --------------------------------------------------------------
    "Home": "হোম", "Learn": "শিখি", "Practice": "প্র্যাকটিস", "Exams": "পরীক্ষা", "Missions": "মিশন",
    "Next": "পরেরটা", "Prev": "আগের", "Skip": "বাদ দাও", "Continue": "চালিয়ে যাও", "Get started": "শুরু করি",
    "Check": "চেক করো", "Got it": "বুঝেছি", "Open": "খোলো", "Start": "শুরু", "Save": "সেভ", "Share": "শেয়ার", "View certificate": "সার্টিফিকেট দেখো",
    "See all": "সব দেখো", "Done": "শেষ", "All": "সব", "New": "নতুন", "Review": "রিভিউ", "Flag": "চিহ্ন দাও",
    "I already have an account": "আমার অ্যাকাউন্ট আছে",
    # --- splash / onboarding ---------------------------------------------------------------
    "English ·": "ইংলিশ ·", "· Mixed": "· মিক্সড",
    "Learn idioms &amp;": "শেখো ইডিয়ম আর",
    "English idioms, phrases and Bangla বাগধারা — meanings in both languages, real examples and audio.":
        "ইংলিশ ইডিয়ম, ফ্রেজ আর বাংলা বাগধারা — অর্থ দুই ভাষাতেই, সাথে আসল উদাহরণ আর অডিও।",
    "Question 4 / 10": "প্রশ্ন 4 / 10",
    "Practice daily, test for free": "রোজ প্র্যাকটিস, পরীক্ষা একদম ফ্রি",
    "Smart review brings back what you’re about to forget. Timed exams with a leaderboard — all free.":
        "যা ভুলতে বসেছো, স্মার্ট রিভিউ ঠিক তখনই ফিরিয়ে আনে। টাইমার আর লিডারবোর্ডসহ পরীক্ষা — সব ফ্রি।",
    "7-Day English Starter": "৭ দিনের ইংলিশ স্টার্টার",
    "Day 5 of 7 · 2 tasks left today": "দিন 5 / 7 · আজ আর 2টা কাজ বাকি",
    "Certificate of completion": "সমাপনী সার্টিফিকেট",
    "Finish a 7 or 15-day mission": "৭ বা ১৫ দিনের মিশন শেষ করো",
    "A small plan every day, a streak to keep, and a certificate when you finish.":
        "রোজ ছোট্ট একটা প্ল্যান, টানা স্ট্রিক, আর শেষে একটা সার্টিফিকেট।",
    # --- track / level / goal --------------------------------------------------------------
    "What do you want to learn?": "কী শিখতে চাও?",
    "Pick a track. You can switch any time from Settings.": "একটা বেছে নাও — পরে সেটিংস থেকে যখন খুশি বদলানো যাবে।",
    "English": "ইংলিশ", "Mixed": "মিক্সড", "Mixed · all": "মিক্সড · সব", "Bangla": "বাংলা",
    "Idioms &amp; phrases · “Break the ice”": "ইডিয়ম ও ফ্রেজ · “Break the ice”",
    "Recommended": "সবচেয়ে ভালো",
    "Both, side by side · Once in a blue moon ⇄": "দুটোই, পাশাপাশি · Once in a blue moon ⇄",
    "Meanings are always shown in both English and Bangla.": "অর্থ সবসময় বাংলা আর ইংলিশ — দুই ভাষাতেই দেখাবে।",
    "Set your pace": "তোমার গতি ঠিক করো", "Your level": "তোমার লেভেল",
    "Beginner": "নতুন", "Intermediate": "মাঝারি", "Advanced": "দক্ষ",
    "Daily goal · items per day": "দৈনিক লক্ষ্য · দিনে কয়টা",
    "Casual": "হালকা", "Regular": "নিয়মিত", "Serious": "সিরিয়াস", "Intense": "জোরেশোরে",
    "~3 min a day": "দিনে ~3 মিনিট", "~6 min a day": "দিনে ~6 মিনিট", "~12 min a day": "দিনে ~12 মিনিট",
    "~18 min a day": "দিনে ~18 মিনিট",
    "Daily reminder": "রোজকার রিমাইন্ডার", "8:00 PM": "রাত 8:00",
    # --- auth --------------------------------------------------------------------------------
    "Save your progress": M("auth.signup_pitch"),
    "Create a free account so your streak, missions and certificates are kept on every device.":
        M("auth.signup_pitch", "body"),
    "Continue with Google": "Google দিয়ে চালিয়ে যাও", "or with email": "অথবা ইমেইল দিয়ে",
    "By continuing you agree to the": "চালিয়ে গেলে তুমি মেনে নিচ্ছো আমাদের", "Terms": "শর্তাবলি", "and": "আর",
    "Privacy Policy": "প্রাইভেসি পলিসি",
    # --- home ----------------------------------------------------------------------------------
    "Good evening": M("home.greet"),
    "Today’s goal": "আজকের লক্ষ্য",
    "3 more to keep your 12-day streak": M("home.goal_left", n=3, streak=12),
    "due for review": "রিভিউ বাকি",
    "MISSION · DAY 4 / 7": "মিশন · দিন 4 / 7",
    "2 of 3 tasks done today": "আজ 3টার মধ্যে 2টা কাজ শেষ",
    "Idiom of the day": "আজকের ইডিয়ম",
    "Bangla equivalent:": "বাংলায় একই রকম:", "Bangla equivalent": "বাংলায় একই রকম",
    # --- learn -------------------------------------------------------------------------------
    "Search idioms, বাগধারা, meanings…": "ইডিয়ম, বাগধারা বা অর্থ খোঁজো…",
    "Saved": "সেভ করা",
    "Emotions": "আবেগ", "Work &amp; money": "কাজ ও টাকা", "Time": "সময়", "Food": "খাবার", "Animals": "প্রাণী",
    "Exam favourites": "পরীক্ষায় আসে",
    "আবেগ · 48": "Emotions · 48টা", "কাজ ও টাকা · 62": "Work &amp; money · 62টা", "সময় · 35": "Time · 35টা",
    "খাবার · 40": "Food · 40টা", "প্রাণী · 54": "Animals · 54টা", "পরীক্ষায় আসে · 120": "Exam favourites · 120টা",
    "Emotions ·": "", "48 items": "48টা", "· 12 mastered": "· 12টা আয়ত্তে", "Sort: A–Z": "সাজাও: A–Z",
    "Sort: Popular": "সাজাও: জনপ্রিয়",
    "Mastered": "আয়ত্তে", "Learning": "শিখছি", "Learned": "শিখে ফেলেছি",
    "IDIOM": "ইডিয়ম", "English meaning": "ইংলিশ অর্থ", "Examples": "উদাহরণ", "Example:": "উদাহরণ:",
    "Basics · আবেগ ও অনুভূতি": "বেসিক · আবেগ ও অনুভূতি",
    "Feelings &amp; moods": "অনুভূতি ও মেজাজ",
    "Body &amp; nature · শরীর ও প্রকৃতি": "শরীর ও প্রকৃতি",
    "Exam favourites · পরীক্ষায় আসে": "পরীক্ষায় আসে",
    "Frequently asked বাগধারা from BCS, bank and admission exams.": "বিসিএস, ব্যাংক আর ভর্তি পরীক্ষায় বারবার আসা বাগধারা।",
    "500 items": "500টা", "10 items": "10টা",
    # --- practice ----------------------------------------------------------------------------
    "14 items due": "14টা রিভিউ বাকি", "Review now before you forget them": "ভুলে যাওয়ার আগে এখনই রিভিউ করো",
    "Mode": "ধরন", "Flashcards": "ফ্ল্যাশকার্ড", "Flip &amp; recall": "উল্টাও, মনে করো", "Quiz": "কুইজ",
    "MCQ · fill · match": "MCQ · শূন্যস্থান · জোড়া", "Track for this session": "এই সেশনের ট্র্যাক",
    "Length": "কতগুলো", "Due items only": "শুধু বাকি রিভিউ", "Start · 10 questions": "শুরু করো · 10টা প্রশ্ন",
    "~6 min": "~6 মিনিট", "~12 min": "~12 মিনিট",
    "How well did you remember it?": M("srs.prompt"),
    "Again": "আবার", "Hard": "কঠিন", "Good": "ভালো", "Easy": "সহজ", "Medium": "মাঝারি",
    "Track": "ট্র্যাক", "10 · ~6 min": "১০টা · ~৬ মিনিট", "4 options · hint after a miss · +2 XP": "৪টা অপশন · ভুল করলে হিন্ট · +২ XP",
    "8/10 correct": "১০টায় ৮টা ঠিক", "Practice level": "প্র্যাকটিসের লেভেল", "Popular": "জনপ্রিয়",
    "What does it mean?": "এর মানে কী?",
    "Correct!": M("answer.correct"),
    "Not quite": M("answer.wrong"),
    "No worries — this one comes back soon so you can nail it.": M("answer.wrong", "body"),
    "Pick the English equivalent": "ইংলিশে একই অর্থের কোনটা?",
    "— just like": "— ঠিক যেমন",
    "Complete the sentence": "বাক্যটা পূরণ করো",
    "Match the pairs": "জোড়া মেলাও", "Tap an idiom, then its Bangla meaning": "একটা ইডিয়মে চাপো, তারপর তার বাংলা অর্থে",
    "1 of 4 matched": "4টার মধ্যে 1টা মিলেছে",
    "Great session!": M("practice.summary_great"),
    "You’re getting faster with idioms 💪": M("practice.summary_great", "body"),
    "XP": "XP", "Day streak": "দিনের স্ট্রিক", "day streak": "দিনের স্ট্রিক",
    "Mission task done:": "মিশনের কাজ শেষ:", "Practice 10 questions": "10টা প্রশ্ন প্র্যাকটিস",
    "Next review tomorrow": "কাল আবার রিভিউ", "Next review in 4 days": "4 দিন পরে আবার রিভিউ",
    "Practice again": "আবার প্র্যাকটিস",
    # --- exams -------------------------------------------------------------------------------
    "WEEKLY CHALLENGE": "সাপ্তাহিক চ্যালেঞ্জ", "Weekly challenge": "সাপ্তাহিক চ্যালেঞ্জ",
    "ends in 2d 6h": "শেষ হবে 2 দিন 6 ঘণ্টায়", "Idiom Sprint #48": "ইডিয়ম স্প্রিন্ট #48",
    "20 mixed questions · 10 min · 1,284 joined": "20টা মিক্সড প্রশ্ন · 10 মিনিট · 1,284 জন",
    "Join free": "ফ্রি-তে যোগ দাও", "FREE": "ফ্রি", "Model tests": "মডেল টেস্ট", "Practice exams": "প্র্যাকটিস পরীক্ষা",
    "BCS / Admission": "বিসিএস / ভর্তি", "Common English Idioms — Set 1": "কমন ইংলিশ ইডিয়ম — সেট 1",
    "30 MCQ": "30টা MCQ", "30 Qs": "30টা প্রশ্ন", "40 Qs": "40টা প্রশ্ন", "15 min": "15 মিনিট",
    "15 minutes": "15 মিনিট", "Questions": "প্রশ্ন", "Time limit": "সময়সীমা", "Pass mark": "পাস মার্ক",
    "Rules": "নিয়ম", "No negative marking": "নেগেটিভ মার্কিং নেই",
    "Answers autosave — resume anytime before time ends": "উত্তর নিজে থেকেই সেভ হয় — সময় শেষের আগে যেকোনো সময় ফিরে আসতে পারবে",
    "Timer keeps running if you leave the app": "অ্যাপ থেকে বের হলেও টাইমার চলতে থাকবে",
    "Attempts": "আগের চেষ্টা", "Attempt 1": "চেষ্টা 1", "Attempt 2": "চেষ্টা 2", "Best": "সেরা",
    "21 Nov · 15:00 min": "21 নভেম্বর · 15:00 মিনিট", "28 Nov · 13:40 min": "28 নভেম্বর · 13:40 মিনিট",
    "Start exam": "পরীক্ষা শুরু করো",
    "Question 7": "প্রশ্ন 7", "Q 30": "প্রশ্ন 30", "Question 19": "প্রশ্ন 19",
    "Saved · 11 answered · 1 flagged": "সেভ হয়েছে · 11টা উত্তর · 1টা চিহ্নিত",
    "Submit exam?": M("exam.submit_confirm"),
    "You answered": "",
    "28 of 30": "30টার মধ্যে 28টা",
    "questions. Unanswered questions count as wrong.": "প্রশ্নের উত্তর দিয়েছো। বাকিগুলো ভুল ধরা হবে।",
    "Answered": "উত্তর দিয়েছো", "Skipped": "বাদ পড়েছে", "Flagged": "চিহ্নিত",
    "Submit now": "এখনই জমা দাও", "Review skipped (2)": "বাদ পড়াগুলো দেখো (2)",
    "Result": "ফলাফল", "✓ PASSED · 80%": M("exam.passed", score=80),
    "Completed in 12:41 · Attempt 3": "12:41-এ শেষ · চেষ্টা 3",
    "of 1,284": "1,284 জনের মধ্যে", "Top 3%": "সেরা 3%", "percentile": "পার্সেন্টাইল",
    "By difficulty": "কঠিনতা অনুযায়ী",
    "Review answers": "উত্তর মিলিয়ে দেখো", "Leaderboard": "লিডারবোর্ড",
    "All 30": "সব 30", "Wrong 6": "ভুল 6", "Flagged 1": "চিহ্নিত 1",
    "Your answer": "তোমার উত্তর", "Correct": "সঠিক", "Wrong": "ভুল", "English:": "ইংলিশে:",
    "Add 6 wrong items to practice": "ভুল 6টা প্র্যাকটিসে যোগ করো",
    "This week": "এই সপ্তাহ", "All time": "সব সময়", "This exam": "এই পরীক্ষা",
    "You · Rahim": "তুমি · Rahim", "↑ 12 places this week": "↑ এই সপ্তাহে 12 ধাপ উপরে",
    # --- missions ------------------------------------------------------------------------------
    "ACTIVE · DAY 4 / 7": "চলছে · দিন 4 / 7", "Today: 2 of 3 tasks": "আজ: 3টার মধ্যে 2টা কাজ",
    "15-Day IELTS Idioms": "১৫ দিনের IELTS ইডিয়ম", "120 idioms · 5.6k joined": "120টা ইডিয়ম · 5.6 হাজার জন",
    "🔥 Popular": "🔥 জনপ্রিয়", "150 বাগধারা · 8.2k joined": "150টা বাগধারা · 8.2 হাজার জন",
    "Idioms ⇄ বাগধারা Bridge": "ইডিয়ম ⇄ বাগধারা ব্রিজ", "70 pairs · 3.1k joined": "70 জোড়া · 3.1 হাজার জন",
    "15-Day বাগধারা Challenge · 8.2k joined · 71% finish": "১৫ দিনের বাগধারা চ্যালেঞ্জ · 8.2 হাজার জন · 71% শেষ করে",
    "15 days": "15 দিন", "7 days": "7 দিন", "Per day": "প্রতিদিন", "Rewards": "পুরস্কার",
    "+300 XP": "+300 XP", "“বাগধারা বিশারদ” badge": "“বাগধারা বিশারদ” ব্যাজ", "Shareable certificate": "শেয়ার করার মতো সার্টিফিকেট",
    "Miss a day? You get": "কোনো দিন মিস হলে চিন্তা নেই — পাবে", "2 grace days": "2টা ছাড়ের দিন",
    ". After that the mission resets.": "। এর বেশি মিস হলে মিশন নতুন করে শুরু।",
    "Join mission — free": "মিশনে যোগ দাও — ফ্রি", "Final test": "ফাইনাল টেস্ট",
    "Day 4 · Thursday": "দিন 4 · বৃহস্পতিবার", "Learn 10 new idioms": "10টা নতুন ইডিয়ম শেখো",
    "Review 8 due items": "বাকি 8টা রিভিউ করো", "Score 7+ to complete": "7+ পেলেই শেষ",
    "10 / 10 done": "10 / 10 শেষ", "8 / 8 done": "8 / 8 শেষ", "Today’s idioms": "আজকের ইডিয়ম",
    "Day 5 unlocks tomorrow at 12:00 AM": M("mission.day_done", "body", next=5),
    "Day 4 complete!": M("mission.day_done", day=4),
    "3 days left in": "আর 3 দিন বাকি ·",
    "items learned": "শেখা হয়েছে", "Tomorrow · Day 5": "কাল · দিন 5", "unlocks 12:00 AM": "খুলবে রাত 12টায়",
    "Work &amp; money idioms": "কাজ ও টাকার ইডিয়ম", "Learn 10 · Review 9 · Match pairs": "10টা শেখা · 9টা রিভিউ · জোড়া মেলানো",
    "8:00 PM every day": "প্রতিদিন রাত 8:00", "Back to mission": "মিশনে ফিরে যাও",
    "Mission complete!": M("mission.complete"),
    "7-Day English Starter · 7/7 days": "৭ দিনের ইংলিশ স্টার্টার · 7/7 দিন",
    "idioms": "ইডিয়ম", "accuracy": "সঠিক",
    # --- profile / badges / certificate / settings ---------------------------------------------
    "Profile": "প্রোফাইল", "Level 7 · Idiom Explorer": "লেভেল 7 · ইডিয়ম অভিযাত্রী",
    "Joined Oct 2026": "অক্টোবর 2026 থেকে আছো", "1,120 / 1,500 XP": "1,120 / 1,500 XP",
    "Items mastered": "আয়ত্তে এসেছে", "Exams taken": "পরীক্ষা দিয়েছো",
    "Activity · last 15 weeks": "অ্যাক্টিভিটি · গত 15 সপ্তাহ", "68 active days": "68 দিন সক্রিয়",
    "Badges": "ব্যাজ", "Badges · 8 / 24": "ব্যাজ · 8 / 24", "8 of 24 earned": "24টার মধ্যে 8টা পেয়েছো",
    "Next:": "পরেরটা:", "15-day hero": "১৫ দিনের হিরো", "— finish a 15-day mission": "— একটা ১৫ দিনের মিশন শেষ করো",
    "Earned": "পেয়েছো", "Locked": "লক করা",
    "7-day streak": "7 দিনের স্ট্রিক", "First mission": "প্রথম মিশন", "Bridge builder": "সেতুবন্ধ",
    "Perfect exam": "ফুল মার্কস", "Speedster": "স্পিডস্টার", "Night owl": "রাতজাগা", "Memory master": "মেমোরি মাস্টার",
    "100% week": "100% সপ্তাহ",
    "Certificate": "সার্টিফিকেট", "Verify at": "যাচাই করো এখানে",
    "Settings": "সেটিংস", "Learning track": "শেখার ট্র্যাক", "Level": "লেভেল", "Daily goal": "দৈনিক লক্ষ্য",
    "Notifications": "নোটিফিকেশন", "Daily reminder · 8:00 PM": "রোজকার রিমাইন্ডার · রাত 8:00",
    "Mission alerts": "মিশন অ্যালার্ট", "App": "অ্যাপ", "App language": "অ্যাপের ভাষা",
    "Message style": "মেসেজের স্টাইল",
    "Dark mode": "ডার্ক মোড", "Account · rahim@gmail.com": "অ্যাকাউন্ট · rahim@gmail.com", "Log out": "লগ আউট",
    "Items": "আইটেম",
    # UI bits that were still English (learning content, names and emails stay as they are)
    "+2 XP": "+2 XP", "Missed": "ভুল হয়েছে", "Not attempted": "এখনো দাওনি", "Top 10": "সেরা 10",
    "10 items/day": "দিনে 10টা", "12 items/day": "দিনে 12টা", "Quiz · 10 questions": "কুইজ · 10টা প্রশ্ন",
    "Mon": "সোম", "Tue": "মঙ্গল", "Wed": "বুধ", "Thu": "বৃহঃ", "Fri": "শুক্র", "Sat": "শনি", "Sun": "রবি",
    "Piece of cake means…": "Piece of cake মানে…", "Something very easy": "খুব সহজ কাজ",
    "A small reward": "ছোট্ট একটা পুরস্কার", "A sweet dessert": "মিষ্টি খাবার",
    "Something rarely seen": "কালেভদ্রে দেখা যায় এমন",
}

TAG = re.compile(r"(<[^>]*>)")
TAG_NAME = re.compile(r"<\s*(/)?\s*([a-zA-Z][a-zA-Z0-9]*)")
VOID = {"br", "img", "hr", "input", "meta", "link", "source", "wbr"}
RAW = {"svg", "style", "script"}
KEEP_DIGITS = re.compile(r"@|https?:|\.app|PI-|/ˈ")


def _protected(tag, name):
    return name in RAW or 'translate="no"' in tag


def _tr(text, dialect, missing):
    core = text.strip()
    if not core:
        return text
    lead, trail = text[: len(text) - len(text.lstrip())], text[len(text.rstrip()):]
    key = re.sub(r"\s+", " ", core)
    val = TR.get(key)
    if isinstance(val, M):
        val = val.text(dialect)
    elif val is None:
        val = key
        if missing is not None and re.search(r"[A-Za-z]{2}", key):
            missing.add(key)
    if not KEEP_DIGITS.search(val):
        val = bn_digits(val)
    return lead + val + trail


def localize(html, dialect="shuddho", missing=None):
    out, depth, guard = [], 0, None
    for part in TAG.split(html):
        if part.startswith("<"):
            m = TAG_NAME.match(part)
            if m:
                closing, name = bool(m.group(1)), m.group(2).lower()
                if closing:
                    depth -= 1
                    if guard is not None and depth < guard:
                        guard = None
                elif not (part.rstrip().endswith("/>") or name in VOID):
                    depth += 1
                    if guard is None and _protected(part, name):
                        guard = depth
            out.append(part)
        elif guard is not None:
            out.append(part)
        else:
            out.append(_tr(part, dialect, missing))
    return "".join(out)
