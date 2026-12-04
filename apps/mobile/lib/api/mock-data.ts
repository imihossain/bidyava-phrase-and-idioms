/**
 * Mock content: real English idioms and Bangla বাগধারা with real meanings.
 * Used only when EXPO_PUBLIC_USE_MOCKS=1 (the default until the API is up).
 */
import type { Difficulty, ItemType, Lang, Track } from "./types";

export interface MockCategory {
  id: string;
  slug: string;
  nameEn: string;
  nameBn: string;
  icon: string;
  sortOrder: number;
}

export const CATEGORIES: MockCategory[] = [
  { id: "cat_emotions", slug: "emotions", nameEn: "Emotions", nameBn: "আবেগ", icon: "smile", sortOrder: 1 },
  { id: "cat_work", slug: "work-money", nameEn: "Work & money", nameBn: "কাজ ও টাকা", icon: "briefcase", sortOrder: 2 },
  { id: "cat_time", slug: "time", nameEn: "Time", nameBn: "সময়", icon: "clock", sortOrder: 3 },
  { id: "cat_food", slug: "food", nameEn: "Food", nameBn: "খাবার", icon: "utensils", sortOrder: 4 },
  { id: "cat_animals", slug: "animals", nameEn: "Animals", nameBn: "প্রাণী", icon: "paw", sortOrder: 5 },
  { id: "cat_exam", slug: "exam-favourites", nameEn: "Exam favourites", nameBn: "পরীক্ষায় আসে", icon: "cap", sortOrder: 6 },
];

export interface MockItem {
  id: string;
  slug: string;
  lang: Lang;
  type: ItemType;
  text: string;
  meaningEn: string;
  meaningBn: string;
  difficulty: Difficulty;
  category: string;
  pronunciation: string | null;
  explanation: string | null;
  origin: string | null;
  examples: { sentence: string; translation: string | null }[];
  equivalent?: string;
}

type Row = [
  slug: string,
  lang: Lang,
  text: string,
  meaningEn: string,
  meaningBn: string,
  difficulty: Difficulty,
  category: string,
  examples: [string, string | null][],
  extra?: { type?: ItemType; equivalent?: string; explanation?: string; origin?: string; pronunciation?: string },
];

const ROWS: Row[] = [
  // ---- English idioms -----------------------------------------------------------------------
  ["over-the-moon", "EN", "Over the moon", "Extremely happy and delighted", "অত্যন্ত খুশি; আনন্দে আত্মহারা", "BEGINNER", "emotions",
    [["She was over the moon when she got the job.", "চাকরিটা পেয়ে সে আনন্দে আত্মহারা হয়ে গেল।"], ["We were over the moon about the baby.", "বাচ্চার খবরে আমরা ভীষণ খুশি ছিলাম।"]],
    { equivalent: "ahlade-atkhana", pronunciation: "/ˈəʊvə ðə muːn/", explanation: "Used when someone is so happy they feel they could jump over the moon." }],
  ["down-in-the-dumps", "EN", "Down in the dumps", "Feeling sad or depressed", "মন খারাপ; বিষণ্ণ", "BEGINNER", "emotions",
    [["He's been down in the dumps since his team lost.", "দল হেরে যাওয়ার পর থেকে তার মন খারাপ।"]]],
  ["hot-under-the-collar", "EN", "Hot under the collar", "Angry or annoyed", "রেগে যাওয়া; উত্তেজিত", "INTERMEDIATE", "emotions",
    [["Dad got hot under the collar about the late electricity bill.", "দেরিতে আসা বিদ্যুৎ বিল নিয়ে বাবা রেগে গেলেন।"]]],
  ["on-cloud-nine", "EN", "On cloud nine", "Extremely happy", "খুশিতে আকাশে ওড়া", "BEGINNER", "emotions",
    [["After the results came out, I was on cloud nine.", "ফল বের হওয়ার পর আমি খুশিতে আকাশে উড়ছিলাম।"]]],
  ["under-the-weather", "EN", "Under the weather", "Feeling slightly ill", "শরীরটা একটু খারাপ", "BEGINNER", "emotions",
    [["I'm feeling a bit under the weather today.", "আজ শরীরটা একটু খারাপ লাগছে।"]]],
  ["pull-someones-leg", "EN", "Pull someone's leg", "To joke with someone by telling them something untrue", "কারো সাথে মজা করা; ঠাট্টা করা", "BEGINNER", "emotions",
    [["Relax, I'm only trying to pull your leg.", "শান্ত হও, আমি শুধু তোমার সাথে মজা করছিলাম।"]]],
  ["bite-the-bullet", "EN", "Bite the bullet", "To face something painful or difficult bravely", "কষ্টকর কিছু সাহসের সাথে মেনে নেওয়া", "INTERMEDIATE", "work-money",
    [["I hate the dentist, but I'll bite the bullet and go.", "ডেন্টিস্ট আমার একদম অপছন্দ, তবু সাহস করে যাবো।"]],
    { pronunciation: "/baɪt ðə ˈbʊlɪt/", origin: "Soldiers were given a bullet to bite on during surgery without anaesthetic." }],
  ["break-the-ice", "EN", "Break the ice", "To start a conversation in an awkward situation", "অস্বস্তি কাটিয়ে আলাপ শুরু করা", "BEGINNER", "work-money",
    [["He told a funny story to break the ice at the meeting.", "মিটিংয়ের অস্বস্তি কাটাতে সে একটা মজার গল্প বলল।"]]],
  ["call-it-a-day", "EN", "Call it a day", "To stop working for the day", "দিনের কাজ শেষ করা", "BEGINNER", "work-money",
    [["We've done enough for now — let's call it a day.", "আজকের মতো যথেষ্ট হয়েছে — চলো কাজ শেষ করি।"]]],
  ["cost-an-arm-and-a-leg", "EN", "Cost an arm and a leg", "To be very expensive", "অনেক দামি হওয়া", "INTERMEDIATE", "work-money",
    [["That new phone must cost an arm and a leg.", "ওই নতুন ফোনটার দাম নিশ্চয়ই আকাশছোঁয়া।"]]],
  ["the-ball-is-in-your-court", "EN", "The ball is in your court", "It is your turn to decide or act", "এবার সিদ্ধান্ত তোমার হাতে", "INTERMEDIATE", "work-money",
    [["I've made my offer; the ball is in your court now.", "আমি প্রস্তাব দিয়েছি; এবার সিদ্ধান্ত তোমার।"]]],
  ["bring-home-the-bacon", "EN", "Bring home the bacon", "To earn money to support a family", "সংসারের জন্য রোজগার করা", "ADVANCED", "work-money",
    [["Both of them work hard to bring home the bacon.", "সংসার চালাতে দুজনেই খুব খাটে।"]]],
  ["once-in-a-blue-moon", "EN", "Once in a blue moon", "Very rarely", "কালেভদ্রে; খুব কম", "BEGINNER", "time",
    [["My cousin visits us once in a blue moon.", "আমার কাজিন কালেভদ্রে আমাদের বাসায় আসে।"]],
    { equivalent: "dumurer-phul", origin: "A 'blue moon' is a rare second full moon in one calendar month." }],
  ["in-the-nick-of-time", "EN", "In the nick of time", "Just in time; at the last possible moment", "একেবারে শেষ মুহূর্তে", "INTERMEDIATE", "time",
    [["We reached the station in the nick of time.", "আমরা একদম শেষ মুহূর্তে স্টেশনে পৌঁছালাম।"]]],
  ["against-the-clock", "EN", "Against the clock", "Rushing to finish before a deadline", "সময়ের সাথে পাল্লা দিয়ে", "INTERMEDIATE", "time",
    [["The team worked against the clock to finish the report.", "রিপোর্ট শেষ করতে দলটা সময়ের সাথে পাল্লা দিয়ে কাজ করল।"]]],
  ["burn-the-midnight-oil", "EN", "Burn the midnight oil", "To work or study late into the night", "রাত জেগে কাজ বা পড়াশোনা করা", "INTERMEDIATE", "time",
    [["Before the exam, she had to burn the midnight oil.", "পরীক্ষার আগে তাকে রাত জেগে পড়তে হয়েছিল।"]]],
  ["piece-of-cake", "EN", "Piece of cake", "Something very easy", "খুব সহজ কাজ", "BEGINNER", "food",
    [["The test was a piece of cake.", "পরীক্ষাটা একদম পানির মতো সহজ ছিল।"]], { equivalent: "jolbot-torolong" }],
  ["spill-the-beans", "EN", "Spill the beans", "To reveal a secret", "গোপন কথা ফাঁস করে দেওয়া", "INTERMEDIATE", "food",
    [["Don't spill the beans about the surprise party!", "সারপ্রাইজ পার্টির কথা ফাঁস করে দিও না!"]], { equivalent: "hate-hari-bhanga" }],
  ["cry-over-spilt-milk", "EN", "Cry over spilt milk", "To be upset about something that cannot be changed", "যা হয়ে গেছে তা নিয়ে আফসোস করা", "INTERMEDIATE", "food",
    [["The match is lost; there's no use trying to cry over spilt milk.", "ম্যাচ তো হেরেই গেছি; এখন আফসোস করে লাভ নেই।"]]],
  ["count-your-chickens", "EN", "Count your chickens before they hatch", "To plan on something good before it happens", "পাওয়ার আগেই আশা করে বসে থাকা", "ADVANCED", "food",
    [["Don't count your chickens before they hatch — wait for the offer letter.", "অফার লেটার আসা পর্যন্ত অপেক্ষা করো — আগে থেকে আশা করে বসে থেকো না।"]],
    { type: "PROVERB", equivalent: "gachhe-kanthal" }],
  ["raining-cats-and-dogs", "EN", "Raining cats and dogs", "Raining very heavily", "মুষলধারে বৃষ্টি হওয়া", "BEGINNER", "animals",
    [["Take an umbrella — it's raining cats and dogs.", "ছাতা নাও — মুষলধারে বৃষ্টি হচ্ছে।"]]],
  ["let-the-cat-out-of-the-bag", "EN", "Let the cat out of the bag", "To reveal a secret by mistake", "ভুল করে গোপন কথা বলে ফেলা", "INTERMEDIATE", "animals",
    [["My brother let the cat out of the bag about the gift.", "আমার ভাই ভুল করে উপহারের কথাটা বলে ফেলল।"]], { equivalent: "hate-hari-bhanga" }],
  ["the-elephant-in-the-room", "EN", "The elephant in the room", "An obvious problem that nobody wants to talk about", "সবাই জানে কিন্তু কেউ বলে না এমন সমস্যা", "ADVANCED", "animals",
    [["The budget cut was the elephant in the room.", "বাজেট কমানোটাই ছিল সেই সমস্যা, যা নিয়ে কেউ মুখ খুলছিল না।"]]],
  ["kill-two-birds-with-one-stone", "EN", "Kill two birds with one stone", "To achieve two things with one action", "এক কাজে দুই উদ্দেশ্য পূরণ করা", "BEGINNER", "animals",
    [["I'll visit the bank on my way to work and kill two birds with one stone.", "অফিস যাওয়ার পথে ব্যাংকে গিয়ে এক ঢিলে দুই পাখি মারবো।"]], { equivalent: "ek-dhile-dui-pakhi" }],
  ["crocodile-tears", "EN", "Crocodile tears", "Insincere sadness", "লোক দেখানো কান্না; মায়াকান্না", "INTERMEDIATE", "animals",
    [["He shed crocodile tears at the farewell.", "বিদায় অনুষ্ঠানে সে মায়াকান্না কাঁদল।"]], { equivalent: "kumirer-kanna" }],
  ["a-wolf-in-sheeps-clothing", "EN", "A wolf in sheep's clothing", "A dangerous person who pretends to be harmless", "ভালো মানুষ সেজে থাকা ধূর্ত লোক", "ADVANCED", "animals",
    [["Be careful — that smooth talker is a wolf in sheep's clothing.", "সাবধান — মিষ্টি কথার ওই লোকটা আসলে ভিজে বিড়াল।"]], { equivalent: "bhije-beral" }],
  ["hit-the-nail-on-the-head", "EN", "Hit the nail on the head", "To describe exactly what is causing a problem", "একদম ঠিক কথাটা বলা", "INTERMEDIATE", "exam-favourites",
    [["You hit the nail on the head with that comment.", "তোমার মন্তব্যটা একদম ঠিক জায়গায় লেগেছে।"]]],
  ["a-blessing-in-disguise", "EN", "A blessing in disguise", "Something good that seemed bad at first", "শাপে বর", "INTERMEDIATE", "exam-favourites",
    [["Missing the bus was a blessing in disguise.", "বাস মিস করাটা আসলে শাপে বর হয়েছিল।"]], { equivalent: "shape-bor" }],
  ["a-storm-in-a-teacup", "EN", "A storm in a teacup", "A lot of fuss about something small", "তুচ্ছ বিষয় নিয়ে হইচই", "ADVANCED", "exam-favourites",
    [["Their argument was just a storm in a teacup.", "ওদের ঝগড়াটা ছিল তুচ্ছ ব্যাপার নিয়ে হইচই।"]], { equivalent: "tilke-tal" }],
  ["beat-around-the-bush", "EN", "Beat around the bush", "To avoid saying what you mean", "আসল কথা না বলে ঘুরিয়ে বলা", "INTERMEDIATE", "exam-favourites",
    [["Stop trying to beat around the bush and tell me the truth.", "ঘুরিয়ে না বলে সত্যিটা বলো।"]]],

  // ---- Bangla বাগধারা ----------------------------------------------------------------------
  ["dumurer-phul", "BN", "ডুমুরের ফুল", "Something rarely seen", "অদৃশ্য বস্তু; যা কালেভদ্রে দেখা যায়", "BEGINNER", "exam-favourites",
    [["আজকাল তুমি তো ডুমুরের ফুল হয়ে গেছো!", "These days you are hardly ever seen!"]], { equivalent: "once-in-a-blue-moon" }],
  ["chokher-bali", "BN", "চোখের বালি", "Someone you can't stand", "চক্ষুশূল; বিরক্তিকর ব্যক্তি", "INTERMEDIATE", "emotions",
    [["নতুন প্রতিবেশী তার চোখের বালি হয়ে উঠেছে।", "The new neighbour has become an eyesore to her."]]],
  ["mathay-akash", "BN", "মাথায় আকাশ ভেঙে পড়া", "Sudden great trouble", "হঠাৎ ভীষণ বিপদে পড়া", "BEGINNER", "emotions",
    [["চাকরি হারিয়ে তার মাথায় আকাশ ভেঙে পড়ল।", "Losing his job, he felt the sky had fallen on him."]]],
  ["ahlade-atkhana", "BN", "আহ্লাদে আটখানা", "Overjoyed", "খুব খুশি; আনন্দে আত্মহারা", "BEGINNER", "emotions",
    [["পুরস্কার পেয়ে খোকা আহ্লাদে আটখানা।", "The boy was overjoyed to get the prize."]], { equivalent: "over-the-moon" }],
  ["akash-kusum", "BN", "আকাশ কুসুম", "Impossible fantasy", "অসম্ভব কল্পনা", "BEGINNER", "exam-favourites",
    [["আকাশ কুসুম কল্পনা ছেড়ে কাজে মন দাও।", "Stop daydreaming and focus on your work."]]],
  ["jolbot-torolong", "BN", "জলবৎ তরলং", "Very easy", "খুব সহজ; পানির মতো সহজ", "INTERMEDIATE", "exam-favourites",
    [["অঙ্কটা আমার কাছে জলবৎ তরলং।", "This sum is very easy for me."]], { equivalent: "piece-of-cake" }],
  ["hate-hari-bhanga", "BN", "হাটে হাঁড়ি ভাঙা", "To reveal a secret in public", "গোপন কথা প্রকাশ করে দেওয়া", "INTERMEDIATE", "exam-favourites",
    [["রাগের মাথায় সে হাটে হাঁড়ি ভেঙে দিল।", "In anger, he revealed the secret to everyone."]], { equivalent: "spill-the-beans" }],
  ["shape-bor", "BN", "শাপে বর", "A blessing in disguise", "অনিষ্ট থেকে ইষ্ট লাভ", "INTERMEDIATE", "exam-favourites",
    [["ট্রেন ফেল করাটা তার জন্য শাপে বর হলো।", "Missing the train turned out to be a blessing for him."]], { equivalent: "a-blessing-in-disguise" }],
  ["ek-dhile-dui-pakhi", "BN", "এক ঢিলে দুই পাখি মারা", "To achieve two goals with one action", "এক কাজে দুই উদ্দেশ্য সাধন", "BEGINNER", "animals",
    [["বাজারে গিয়ে বন্ধুর সাথেও দেখা হলো — এক ঢিলে দুই পাখি মারা।", "I shopped and met a friend too — two birds with one stone."]], { equivalent: "kill-two-birds-with-one-stone" }],
  ["tilke-tal", "BN", "তিলকে তাল করা", "To make a mountain out of a molehill", "সামান্য বিষয়কে বড় করে তোলা", "INTERMEDIATE", "exam-favourites",
    [["সামান্য ব্যাপারে তিলকে তাল করো না।", "Don't make a big deal out of a small matter."]], { equivalent: "a-storm-in-a-teacup" }],
  ["kumirer-kanna", "BN", "কুমিরের কান্না", "Crocodile tears", "মায়াকান্না; লোক দেখানো দুঃখ", "BEGINNER", "animals",
    [["তার কুমিরের কান্নায় কেউ ভোলেনি।", "Nobody was fooled by his fake tears."]], { equivalent: "crocodile-tears" }],
  ["kupomonduk", "BN", "কূপমণ্ডূক", "A person with a narrow outlook", "সীমিত জ্ঞানসম্পন্ন ব্যক্তি; ঘরকুনো", "ADVANCED", "exam-favourites",
    [["কূপমণ্ডূক হয়ে থেকো না, দুনিয়াটা দেখো।", "Don't stay narrow-minded; see the world."]]],
  ["adar-byapari", "BN", "আদার ব্যাপারী জাহাজের খবর", "Meddling in matters beyond one's concern", "নিজের সাধ্যের বাইরের বিষয়ে মাথা ঘামানো", "ADVANCED", "work-money",
    [["ছোট দোকান চালাও, আবার শেয়ার বাজারের খবর! আদার ব্যাপারী জাহাজের খবর।", "You run a small shop yet worry about the stock market!"]], { type: "PROVERB" }],
  ["gobore-podmofool", "BN", "গোবরে পদ্মফুল", "A gem found in a humble place", "নিচু পরিবেশে মহৎ ব্যক্তির জন্ম", "INTERMEDIATE", "exam-favourites",
    [["গরিব ঘরের ছেলেটা গোবরে পদ্মফুল।", "That boy from a poor home is a real gem."]]],
  ["aleyar-alo", "BN", "আলেয়ার আলো", "A false hope; an illusion", "মরীচিকা; বিভ্রান্তিকর আশা", "ADVANCED", "exam-favourites",
    [["সহজে বড়লোক হওয়ার স্বপ্ন আলেয়ার আলো।", "The dream of getting rich quickly is an illusion."]]],
  ["ghorer-shotru", "BN", "ঘরের শত্রু বিভীষণ", "A traitor within", "যে আপনজন শত্রুর সাথে হাত মেলায়", "ADVANCED", "exam-favourites",
    [["দলের খবর ফাঁস করল নিজেদেরই একজন — ঘরের শত্রু বিভীষণ।", "One of our own leaked the team's plans — a traitor within."]]],
  ["gachhe-kanthal", "BN", "গাছে কাঁঠাল গোঁফে তেল", "Counting chickens before they hatch", "পাওয়ার আগেই আশা করা", "INTERMEDIATE", "food",
    [["চাকরি হয়নি, এখনই গাড়ি কেনার প্ল্যান! গাছে কাঁঠাল গোঁফে তেল।", "No job yet, already planning a car!"]], { type: "PROVERB", equivalent: "count-your-chickens" }],
  ["kolur-bolod", "BN", "কলুর বলদ", "Someone who toils without reward", "একটানা খেটে যাওয়া লোক", "INTERMEDIATE", "animals",
    [["সারাদিন খেটেও সে কলুর বলদই থেকে গেল।", "Working all day, he remained an unrewarded drudge."]]],
  ["sonar-horin", "BN", "সোনার হরিণ", "Something desirable but out of reach", "আকাঙ্ক্ষিত কিন্তু দুর্লভ বস্তু", "INTERMEDIATE", "animals",
    [["সরকারি চাকরি এখন সোনার হরিণ।", "A government job is now a golden deer — hard to catch."]]],
  ["bhije-beral", "BN", "ভিজে বিড়াল", "A wolf in sheep's clothing", "ভালো মানুষ সাজা ধূর্ত লোক", "INTERMEDIATE", "animals",
    [["দেখতে ভিজে বিড়াল, কিন্তু ভেতরে ভীষণ চালাক।", "Looks innocent, but very cunning inside."]], { equivalent: "a-wolf-in-sheeps-clothing" }],
  ["kaktaliyo", "BN", "কাকতালীয়", "Pure coincidence", "আকস্মিক ঘটনা; হঠাৎ মিলে যাওয়া", "BEGINNER", "animals",
    [["আমাদের দেখা হওয়াটা নিছক কাকতালীয়।", "Our meeting was pure coincidence."]]],
  ["omabossar-chand", "BN", "অমাবস্যার চাঁদ", "A rare sight", "দুর্লভ বস্তু; কালেভদ্রে দেখা", "BEGINNER", "time",
    [["তুমি তো অমাবস্যার চাঁদ, কখনো দেখাই পাই না।", "You're such a rare sight; I never see you."]]],
  ["okal-kushmando", "BN", "অকাল কুষ্মাণ্ড", "A good-for-nothing", "অপদার্থ; অকর্মণ্য", "INTERMEDIATE", "work-money",
    [["ছেলেটা পড়াশোনা না করে অকাল কুষ্মাণ্ড হয়ে আছে।", "Without studying, the boy has become a good-for-nothing."]]],
  ["panta-bhate-ghi", "BN", "পান্তা ভাতে ঘি", "Wasteful extravagance", "অপচয়; অনাবশ্যক বিলাসিতা", "INTERMEDIATE", "food",
    [["এত সাধারণ অনুষ্ঠানে এত খরচ — পান্তা ভাতে ঘি।", "Spending so much on a simple event is a waste."]]],
  ["dhorake-sora", "BN", "ধরাকে সরা জ্ঞান করা", "To be arrogant", "অহংকারে সবাইকে তুচ্ছ মনে করা", "ADVANCED", "emotions",
    [["টাকা হওয়ার পর সে ধরাকে সরা জ্ঞান করে।", "After getting rich, he looks down on everyone."]]],
];

export const ITEMS: MockItem[] = ROWS.map(([slug, lang, text, meaningEn, meaningBn, difficulty, category, examples, extra], i) => ({
  id: `itm_${String(i + 1).padStart(3, "0")}`,
  slug,
  lang,
  type: extra?.type ?? "IDIOM",
  text,
  meaningEn,
  meaningBn,
  difficulty,
  category,
  pronunciation: extra?.pronunciation ?? null,
  explanation: extra?.explanation ?? null,
  origin: extra?.origin ?? null,
  examples: examples.map(([sentence, translation]) => ({ sentence, translation })),
  equivalent: extra?.equivalent,
}));

export interface MockExam {
  id: string;
  slug: string;
  titleEn: string;
  titleBn: string;
  descriptionEn: string;
  descriptionBn: string;
  track: Track;
  difficulty: Difficulty;
  durationMin: number;
  passPercent: number;
  questionCount: number;
  maxAttempts: number | null;
  participants: number;
  weekly?: boolean;
  popular?: boolean;
}

export const EXAMS: MockExam[] = [
  {
    id: "exm_sprint48", slug: "idiom-sprint-48", titleEn: "Idiom Sprint #48", titleBn: "ইডিয়ম স্প্রিন্ট #৪৮",
    descriptionEn: "This week's challenge: 20 mixed questions in 10 minutes.", descriptionBn: "এই সপ্তাহের চ্যালেঞ্জ: ১০ মিনিটে ২০টা মিক্সড প্রশ্ন।",
    track: "MIXED", difficulty: "INTERMEDIATE", durationMin: 10, passPercent: 60, questionCount: 20, maxAttempts: 1, participants: 1284, weekly: true,
  },
  {
    id: "exm_en_set1", slug: "common-english-idioms-set-1", titleEn: "Common English Idioms — Set 1", titleBn: "কমন ইংলিশ ইডিয়ম — সেট ১",
    descriptionEn: "The everyday idioms you hear in offices, films and IELTS speaking.", descriptionBn: "অফিস, সিনেমা আর IELTS স্পিকিংয়ে রোজ শোনা ইডিয়মগুলো।",
    track: "ENGLISH", difficulty: "INTERMEDIATE", durationMin: 15, passPercent: 60, questionCount: 30, maxAttempts: null, participants: 3420, popular: true,
  },
  {
    id: "exm_bn_model3", slug: "bagdhara-model-test-03", titleEn: "Bagdhara Model Test — 03", titleBn: "বাগধারা মডেল টেস্ট — ০৩",
    descriptionEn: "Frequently asked বাগধারা from BCS, bank and admission exams.", descriptionBn: "বিসিএস, ব্যাংক আর ভর্তি পরীক্ষায় বারবার আসা বাগধারা।",
    track: "BANGLA", difficulty: "ADVANCED", durationMin: 15, passPercent: 60, questionCount: 30, maxAttempts: null, participants: 5210, popular: true,
  },
  {
    id: "exm_starter", slug: "starter-quiz", titleEn: "Starter Quiz: Feelings", titleBn: "স্টার্টার কুইজ: অনুভূতি",
    descriptionEn: "A gentle first test with the most common idioms about feelings.", descriptionBn: "অনুভূতি নিয়ে সবচেয়ে চেনা ইডিয়ম দিয়ে সহজ প্রথম পরীক্ষা।",
    track: "ENGLISH", difficulty: "BEGINNER", durationMin: 8, passPercent: 50, questionCount: 15, maxAttempts: null, participants: 980,
  },
];

export interface MockMission {
  id: string;
  slug: string;
  titleEn: string;
  titleBn: string;
  descriptionEn: string;
  descriptionBn: string;
  durationDays: number;
  track: Track;
  difficulty: Difficulty;
  graceDays: number;
  xpReward: number;
  joinedCount: number;
  completionRate: number;
  badge: { code: string; nameEn: string; nameBn: string; icon: string };
  dayThemes: [string, string][];
  popular?: boolean;
}

export const MISSIONS: MockMission[] = [
  {
    id: "msn_en_starter", slug: "7-day-english-starter", titleEn: "7-Day English Starter", titleBn: "৭ দিনের ইংলিশ স্টার্টার",
    descriptionEn: "Seventy everyday English idioms in a week — ten a day, with review and a final test.",
    descriptionBn: "এক সপ্তাহে রোজকার ৭০টা ইংলিশ ইডিয়ম — দিনে ১০টা, সাথে রিভিউ আর ফাইনাল টেস্ট।",
    durationDays: 7, track: "ENGLISH", difficulty: "BEGINNER", graceDays: 2, xpReward: 300, joinedCount: 12400, completionRate: 64,
    badge: { code: "first_mission", nameEn: "First mission", nameBn: "প্রথম মিশন", icon: "flag" },
    dayThemes: [["Feelings & moods", "অনুভূতি ও মেজাজ"], ["Work & money", "কাজ ও টাকা"], ["Time", "সময়"], ["Food idioms", "খাবারের ইডিয়ম"], ["Animals", "প্রাণী"], ["Exam favourites", "পরীক্ষায় আসে"], ["Final test", "ফাইনাল টেস্ট"]],
    popular: true,
  },
  {
    id: "msn_bn_15", slug: "15-day-bagdhara-challenge", titleEn: "15-Day Bagdhara Challenge", titleBn: "১৫ দিনের বাগধারা চ্যালেঞ্জ",
    descriptionEn: "150 বাগধারা that keep appearing in BCS, bank and admission tests.",
    descriptionBn: "বিসিএস, ব্যাংক আর ভর্তি পরীক্ষায় বারবার আসা ১৫০টা বাগধারা।",
    durationDays: 15, track: "BANGLA", difficulty: "INTERMEDIATE", graceDays: 2, xpReward: 600, joinedCount: 8200, completionRate: 71,
    badge: { code: "bagdhara_bisharod", nameEn: "Bagdhara expert", nameBn: "বাগধারা বিশারদ", icon: "award" },
    dayThemes: Array.from({ length: 15 }, (_, i) => (i === 14 ? ["Final test", "ফাইনাল টেস্ট"] : [`Set ${i + 1}`, `সেট ${i + 1}`])) as [string, string][],
    popular: true,
  },
  {
    id: "msn_bridge", slug: "idioms-bagdhara-bridge", titleEn: "Idioms ⇄ Bagdhara Bridge", titleBn: "ইডিয়ম ⇄ বাগধারা ব্রিজ",
    descriptionEn: "Seventy pairs: each English idiom next to the বাগধারা that means the same.",
    descriptionBn: "৭০ জোড়া: প্রতিটা ইংলিশ ইডিয়মের পাশে একই অর্থের বাগধারা।",
    durationDays: 7, track: "MIXED", difficulty: "INTERMEDIATE", graceDays: 2, xpReward: 300, joinedCount: 3100, completionRate: 58,
    badge: { code: "bridge_builder", nameEn: "Bridge builder", nameBn: "সেতুবন্ধ", icon: "swap" },
    dayThemes: [["Happy & sad", "খুশি ও দুঃখ"], ["Secrets", "গোপন কথা"], ["Rare things", "দুর্লভ জিনিস"], ["Easy & hard", "সহজ ও কঠিন"], ["People", "মানুষ"], ["Luck", "ভাগ্য"], ["Final test", "ফাইনাল টেস্ট"]],
  },
  {
    id: "msn_ielts", slug: "15-day-ielts-idioms", titleEn: "15-Day IELTS Idioms", titleBn: "১৫ দিনের IELTS ইডিয়ম",
    descriptionEn: "120 idioms that lift your IELTS speaking band, with model answers.",
    descriptionBn: "IELTS স্পিকিংয়ে ব্যান্ড বাড়ানোর ১২০টা ইডিয়ম, সাথে মডেল উত্তর।",
    durationDays: 15, track: "ENGLISH", difficulty: "ADVANCED", graceDays: 2, xpReward: 600, joinedCount: 5600, completionRate: 52,
    badge: { code: "ielts_ready", nameEn: "IELTS ready", nameBn: "IELTS রেডি", icon: "cap" },
    dayThemes: Array.from({ length: 15 }, (_, i) => (i === 14 ? ["Final test", "ফাইনাল টেস্ট"] : [`Topic ${i + 1}`, `টপিক ${i + 1}`])) as [string, string][],
  },
  {
    id: "msn_everyday", slug: "7-day-everyday-idioms", titleEn: "7-Day Everyday Idioms", titleBn: "৭ দিনের রোজকার ইডিয়ম",
    descriptionEn: "The idioms you hear every day, in seven short days.",
    descriptionBn: "রোজ শোনা ইডিয়মগুলো, সাত দিনে।",
    durationDays: 7, track: "ENGLISH", difficulty: "INTERMEDIATE", graceDays: 2, xpReward: 300, joinedCount: 6900, completionRate: 66,
    badge: { code: "seven_day_streak", nameEn: "7-day streak", nameBn: "৭ দিনের স্ট্রিক", icon: "flame" },
    dayThemes: [["Feelings", "অনুভূতি"], ["Office", "অফিস"], ["Time", "সময়"], ["Food", "খাবার"], ["Animals", "প্রাণী"], ["Review", "রিভিউ"], ["Final test", "ফাইনাল টেস্ট"]],
  },
];

export const BADGES = [
  { id: "bdg_1", code: "seven_day_streak", nameEn: "7-day streak", nameBn: "৭ দিনের স্ট্রিক", icon: "flame", descriptionEn: "Practise 7 days in a row", descriptionBn: "টানা ৭ দিন প্র্যাকটিস করো", earned: true },
  { id: "bdg_2", code: "first_mission", nameEn: "First mission", nameBn: "প্রথম মিশন", icon: "flag", descriptionEn: "Finish your first mission", descriptionBn: "প্রথম মিশন শেষ করো", earned: true },
  { id: "bdg_3", code: "bridge_builder", nameEn: "Bridge builder", nameBn: "সেতুবন্ধ", icon: "swap", descriptionEn: "Learn 20 equivalent pairs", descriptionBn: "২০ জোড়া সমার্থক শেখো", earned: true },
  { id: "bdg_4", code: "perfect_exam", nameEn: "Perfect exam", nameBn: "ফুল মার্কস", icon: "star", descriptionEn: "Score 100% in an exam", descriptionBn: "কোনো পরীক্ষায় ১০০% পাও", earned: true },
  { id: "bdg_5", code: "speedster", nameEn: "Speedster", nameBn: "স্পিডস্টার", icon: "zap", descriptionEn: "Finish a HARD session with no timeouts", descriptionBn: "কঠিন লেভেলে একটাও টাইমআউট ছাড়া শেষ করো", earned: true },
  { id: "bdg_6", code: "night_owl", nameEn: "Night owl", nameBn: "রাতজাগা", icon: "moon", descriptionEn: "Practise after 11 PM", descriptionBn: "রাত ১১টার পরে প্র্যাকটিস করো", earned: true },
  { id: "bdg_7", code: "memory_master", nameEn: "Memory master", nameBn: "মেমোরি মাস্টার", icon: "layers", descriptionEn: "Master 50 items", descriptionBn: "৫০টা আইটেম আয়ত্তে আনো", earned: true },
  { id: "bdg_8", code: "full_week", nameEn: "100% week", nameBn: "১০০% সপ্তাহ", icon: "target", descriptionEn: "Hit your goal every day for a week", descriptionBn: "এক সপ্তাহ রোজ লক্ষ্য পূরণ করো", earned: true },
  { id: "bdg_9", code: "fifteen_day_hero", nameEn: "15-day hero", nameBn: "১৫ দিনের হিরো", icon: "trophy", descriptionEn: "Finish a 15-day mission", descriptionBn: "একটা ১৫ দিনের মিশন শেষ করো", earned: false },
  { id: "bdg_10", code: "bagdhara_bisharod", nameEn: "Bagdhara expert", nameBn: "বাগধারা বিশারদ", icon: "award", descriptionEn: "Finish the 15-Day Bagdhara Challenge", descriptionBn: "১৫ দিনের বাগধারা চ্যালেঞ্জ শেষ করো", earned: false },
  { id: "bdg_11", code: "early_bird", nameEn: "Early bird", nameBn: "ভোরের পাখি", icon: "sun", descriptionEn: "Practise before 7 AM", descriptionBn: "সকাল ৭টার আগে প্র্যাকটিস করো", earned: false },
  { id: "bdg_12", code: "bookworm", nameEn: "Bookworm", nameBn: "বইপোকা", icon: "book", descriptionEn: "Open 100 items in the library", descriptionBn: "লাইব্রেরিতে ১০০টা আইটেম খোলো", earned: false },
];

export const PEOPLE = [
  "Nusrat J.", "Tanvir A.", "Farhana K.", "Arif H.", "Sadia R.", "Imran C.", "Mehjabin S.", "Rakib M.", "Ayesha T.", "Shuvo D.",
  "Lamia F.", "Hasan B.", "Priya S.", "Zubair N.", "Tania I.", "Fahim U.", "Sumaiya P.", "Nafis O.", "Rumana L.", "Jahid E.",
];
