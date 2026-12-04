/**
 * Static mock content: categories, idioms / বাগধারা (real meanings), exams, missions, badges, certificates.
 * Mutable per-user state (progress, sessions, attempts) lives in ./store.ts.
 */
import type { Category, Difficulty, ItemType, Lang, Track } from "../types";

export type SeedItem = {
  id: string; slug: string; lang: Lang; type: ItemType; text: string;
  meaningEn: string; meaningBn: string; difficulty: Difficulty; category: string;
  example: string; translation: string; eq: string[]; pron?: string; explanation?: string; origin?: string;
};

export const CATEGORIES: Omit<Category, "itemCount" | "learnedCount" | "masteredCount">[] = [
  { id: "cat-emotions", slug: "emotions", nameEn: "Emotions", nameBn: "আবেগ", icon: "smile", sortOrder: 1 },
  { id: "cat-work", slug: "work-money", nameEn: "Work & money", nameBn: "কাজ ও টাকা", icon: "briefcase", sortOrder: 2 },
  { id: "cat-time", slug: "time", nameEn: "Time", nameBn: "সময়", icon: "clock", sortOrder: 3 },
  { id: "cat-food", slug: "food", nameEn: "Food", nameBn: "খাবার", icon: "utensils", sortOrder: 4 },
  { id: "cat-animals", slug: "animals", nameEn: "Animals", nameBn: "প্রাণী", icon: "paw", sortOrder: 5 },
  { id: "cat-exam", slug: "exam-favourites", nameEn: "Exam favourites", nameBn: "পরীক্ষায় আসে", icon: "cap", sortOrder: 6 },
];
export const CATEGORY_COLOR: Record<string, string> = {
  emotions: "orange", "work-money": "blue", time: "purple", food: "pink", animals: "brand", "exam-favourites": "indigo",
};

type Row = [slug: string, type: ItemType, text: string, en: string, bn: string, d: "B" | "I" | "A", cat: string, ex: string, tr: string, eq?: string];
const D = { B: "BEGINNER", I: "INTERMEDIATE", A: "ADVANCED" } as const;

const EN: Row[] = [
  ["once-in-a-blue-moon", "IDIOM", "Once in a blue moon", "Very rarely", "কালেভদ্রে; খুব কম ঘটে এমন", "B", "time", "I only eat fast food once in a blue moon.", "আমি কালেভদ্রে ফাস্ট ফুড খাই।", "dumurer-ful,amabossar-chand"],
  ["over-the-moon", "IDIOM", "Over the moon", "Extremely happy", "আনন্দে আত্মহারা; ভীষণ খুশি", "B", "emotions", "She was over the moon when she got the job.", "চাকরিটা পেয়ে সে আনন্দে আত্মহারা।", "ahlade-atkhana"],
  ["down-in-the-dumps", "IDIOM", "Down in the dumps", "Feeling sad or low", "মন খারাপ; বিষণ্ণ", "B", "emotions", "He's been down in the dumps since his team lost.", "দল হারার পর থেকে ওর মন খারাপ।"],
  ["hot-under-the-collar", "IDIOM", "Hot under the collar", "Angry or irritated", "রেগে আগুন; বিরক্ত", "I", "emotions", "He got hot under the collar when someone cut the queue.", "কেউ লাইন ভাঙায় সে রেগে আগুন হয়ে গেল।", "tele-begune-jwole-otha"],
  ["bite-the-bullet", "IDIOM", "Bite the bullet", "To face something unpleasant with courage", "কঠিন কিছু সাহস করে মেনে নেওয়া", "I", "work-money", "I hate the dentist, but I'll bite the bullet and go.", "দাঁতের ডাক্তার ভালো লাগে না, তবু সাহস করে যাব।"],
  ["a-piece-of-cake", "IDIOM", "A piece of cake", "Very easy", "খুবই সহজ কাজ", "B", "food", "The test was a piece of cake.", "পরীক্ষাটা খুবই সহজ ছিল।", "jolbot-torolong"],
  ["under-the-weather", "IDIOM", "Under the weather", "Slightly ill", "শরীরটা একটু খারাপ", "B", "emotions", "I'm feeling a bit under the weather today.", "আজ শরীরটা একটু খারাপ লাগছে।"],
  ["spill-the-beans", "IDIOM", "Spill the beans", "To reveal a secret", "গোপন কথা ফাঁস করে দেওয়া", "I", "food", "Who spilled the beans about the surprise party?", "সারপ্রাইজ পার্টির কথা কে ফাঁস করল?", "hate-hari-bhanga"],
  ["hit-the-nail-on-the-head", "IDIOM", "Hit the nail on the head", "To describe exactly what is right", "একদম ঠিক কথাটা বলা", "I", "work-money", "You hit the nail on the head with that answer.", "তুমি একদম ঠিক কথাটাই বলেছ।"],
  ["break-the-ice", "IDIOM", "Break the ice", "To make people feel relaxed at first meeting", "প্রথম আলাপের জড়তা কাটানো", "B", "work-money", "He told a joke to break the ice.", "জড়তা কাটাতে সে একটা কৌতুক বলল।"],
  ["cost-an-arm-and-a-leg", "IDIOM", "Cost an arm and a leg", "To be very expensive", "আকাশছোঁয়া দাম", "B", "work-money", "That phone cost an arm and a leg.", "ফোনটার দাম আকাশছোঁয়া।"],
  ["the-ball-is-in-your-court", "IDIOM", "The ball is in your court", "It is your decision now", "এবার সিদ্ধান্ত তোমার হাতে", "I", "work-money", "I've made my offer; the ball is in your court.", "আমি প্রস্তাব দিয়েছি, এবার সিদ্ধান্ত তোমার।"],
  ["call-it-a-day", "IDIOM", "Call it a day", "To stop working for now", "আজকের মতো কাজ শেষ করা", "B", "time", "We're tired, let's call it a day.", "আমরা ক্লান্ত, আজকের মতো শেষ করি।"],
  ["in-the-red", "IDIOM", "In the red", "Losing money; in debt", "লোকসানে; ঋণে ডুবে", "I", "work-money", "The shop has been in the red for months.", "দোকানটা কয়েক মাস ধরে লোকসানে চলছে।"],
  ["better-late-than-never", "PROVERB", "Better late than never", "Doing it late is better than not at all", "একেবারে না হওয়ার চেয়ে দেরিতে হওয়া ভালো", "B", "time", "You finally called — better late than never!", "অবশেষে ফোন করলে — না করার চেয়ে ভালো!"],
  ["in-the-nick-of-time", "IDIOM", "In the nick of time", "Just in time", "একেবারে শেষ মুহূর্তে", "I", "time", "We reached the station in the nick of time.", "আমরা একেবারে শেষ মুহূর্তে স্টেশনে পৌঁছালাম।"],
  ["a-blessing-in-disguise", "IDIOM", "A blessing in disguise", "Something good that first seemed bad", "আপাত খারাপের মধ্যে লুকানো ভালো", "I", "emotions", "Missing that bus was a blessing in disguise.", "বাসটা মিস করাটা শাপে বর হয়েছিল।", "shape-bor"],
  ["add-fuel-to-the-fire", "IDIOM", "Add fuel to the fire", "To make a bad situation worse", "ঝামেলা আরও বাড়িয়ে দেওয়া", "I", "exam-favourites", "His rude reply only added fuel to the fire.", "তার রূঢ় উত্তর আগুনে ঘি ঢালল।", "agune-ghi-dhala"],
  ["burn-the-midnight-oil", "IDIOM", "Burn the midnight oil", "To work or study late into the night", "রাত জেগে পড়া বা কাজ করা", "I", "time", "She burned the midnight oil before the exam.", "পরীক্ষার আগে সে রাত জেগে পড়েছে।"],
  ["once-bitten-twice-shy", "PROVERB", "Once bitten, twice shy", "After a bad experience you become careful", "একবার ঠকলে মানুষ সাবধান হয়ে যায়", "A", "animals", "He won't lend money again — once bitten, twice shy.", "আর টাকা ধার দেবে না — ঘর পোড়া গরু সিঁদুরে মেঘ দেখলে ডরায়।", "ghor-pora-goru"],
  ["kill-two-birds-with-one-stone", "IDIOM", "Kill two birds with one stone", "To achieve two things with one action", "এক কাজে দুই উদ্দেশ্য সাধন", "B", "animals", "I'll visit my aunt and shop there — two birds with one stone.", "খালার বাসায় গিয়ে বাজারও সারব — এক ঢিলে দুই পাখি।", "ek-dhile-dui-pakhi"],
  ["let-the-cat-out-of-the-bag", "IDIOM", "Let the cat out of the bag", "To reveal a secret by mistake", "ভুল করে গোপন কথা বলে ফেলা", "I", "animals", "My brother let the cat out of the bag about the gift.", "ভাই ভুল করে উপহারের কথা বলে ফেলল।", "hate-hari-bhanga"],
  ["pie-in-the-sky", "IDIOM", "Pie in the sky", "An unrealistic hope or plan", "অবাস্তব কল্পনা", "I", "food", "His plan to get rich quick is pie in the sky.", "রাতারাতি ধনী হওয়ার পরিকল্পনা আকাশকুসুম কল্পনা।", "akash-kusum"],
  ["icing-on-the-cake", "IDIOM", "Icing on the cake", "Something that makes a good thing even better", "ভালোর ওপর আরও ভালো", "B", "food", "Winning the prize was the icing on the cake.", "পুরস্কার জেতাটা ছিল সোনায় সোহাগা।", "sonay-sohaga"],
  ["crocodile-tears", "IDIOM", "Crocodile tears", "Fake sadness", "মায়াকান্না; মেকি দুঃখ", "I", "animals", "Don't trust his crocodile tears.", "ওর মায়াকান্নায় বিশ্বাস কোরো না।", "macher-mayer-putroshok"],
  ["a-stitch-in-time-saves-nine", "PROVERB", "A stitch in time saves nine", "Fixing a problem early saves more work later", "সময়ের কাজ সময়ে করলে পরে ঝামেলা কম", "A", "time", "Fix the leak now — a stitch in time saves nine.", "ফুটোটা এখনই সারাও — সময়ের এক ফোঁড়, অসময়ের দশ ফোঁড়।", "somoyer-ek-phor"],
  ["when-pigs-fly", "IDIOM", "When pigs fly", "Never; something that will not happen", "কখনোই না; অসম্ভব", "B", "animals", "He'll clean his room when pigs fly.", "সে নিজের ঘর গোছাবে? কখনোই না!", "kanthaler-amsotto"],
  ["a-wolf-in-sheeps-clothing", "IDIOM", "A wolf in sheep's clothing", "A dangerous person who looks harmless", "নিরীহের ছদ্মবেশে ধূর্ত লোক", "A", "animals", "That friendly salesman was a wolf in sheep's clothing.", "ওই মিষ্টি বিক্রেতা আসলে ভিজে বিড়াল।", "bhije-biral"],
  ["hit-the-books", "IDIOM", "Hit the books", "To study hard", "মন দিয়ে পড়তে বসা", "B", "exam-favourites", "Exams are next week, time to hit the books.", "সামনের সপ্তাহে পরীক্ষা, এবার পড়তে বসতে হবে।"],
  ["beat-around-the-bush", "IDIOM", "Beat around the bush", "To avoid saying something directly", "ঘুরিয়ে-পেঁচিয়ে কথা বলা", "I", "exam-favourites", "Stop beating around the bush and tell me.", "ঘুরিয়ে-পেঁচিয়ে না বলে সোজা বলো।"],
  ["go-the-extra-mile", "IDIOM", "Go the extra mile", "To do more than what is expected", "প্রত্যাশার চেয়ে বেশি চেষ্টা করা", "B", "work-money", "Good teachers always go the extra mile.", "ভালো শিক্ষকেরা সবসময় বাড়তি চেষ্টা করেন।"],
  ["cut-corners", "IDIOM", "Cut corners", "To do something cheaply or carelessly", "ফাঁকি দিয়ে কাজ সারা", "I", "work-money", "Don't cut corners on safety.", "নিরাপত্তার ব্যাপারে ফাঁকি দিয়ো না।"],
  ["the-last-straw", "IDIOM", "The last straw", "The final problem that makes you lose patience", "ধৈর্যের শেষ সীমা", "A", "emotions", "Being late again was the last straw.", "আবার দেরি করাটাই ছিল ধৈর্যের শেষ সীমা।"],
  ["a-frog-in-a-well", "PHRASE", "A frog in a well", "A person with a narrow view of the world", "সংকীর্ণ জ্ঞানের মানুষ", "A", "animals", "Travel so you don't stay a frog in a well.", "ঘুরে বেড়াও, কূপমণ্ডূক হয়ে থেকো না।", "kupomonduk"],
  ["a-cock-and-bull-story", "IDIOM", "A cock-and-bull story", "An unbelievable, made-up story", "আজগুবি গল্প", "A", "exam-favourites", "He told us a cock-and-bull story about the dog eating his homework.", "কুকুরে হোমওয়ার্ক খেয়েছে — এ তো আষাঢ়ে গল্প।", "ashare-golpo"],
];

const BN: Row[] = [
  ["dumurer-ful", "IDIOM", "ডুমুরের ফুল", "Something rarely or never seen", "যা কখনো দেখা যায় না; দুর্লভ বস্তু", "B", "time", "আজকাল তোমার দেখা পাওয়া যেন ডুমুরের ফুল।", "These days you are as rare as a fig flower.", "once-in-a-blue-moon"],
  ["ahlade-atkhana", "IDIOM", "আহ্লাদে আটখানা", "Overjoyed", "অত্যন্ত আনন্দিত", "B", "emotions", "ফল শুনে মেয়েটা আহ্লাদে আটখানা।", "The girl was overjoyed to hear the result.", "over-the-moon"],
  ["chokher-bali", "IDIOM", "চোখের বালি", "A person one cannot stand; an eyesore", "চক্ষুশূল; অপ্রিয় ব্যক্তি", "I", "emotions", "নতুন ম্যানেজার এখন সবার চোখের বালি।", "The new manager is now everyone's eyesore."],
  ["mathay-akash-bhenge-pora", "IDIOM", "মাথায় আকাশ ভেঙে পড়া", "To be struck by sudden disaster", "হঠাৎ ভীষণ বিপদে পড়া", "B", "emotions", "চাকরি হারিয়ে তার মাথায় আকাশ ভেঙে পড়ল।", "Losing his job, the sky fell on his head."],
  ["akash-kusum", "IDIOM", "আকাশ কুসুম", "An impossible fancy; a castle in the air", "অসম্ভব কল্পনা", "I", "exam-favourites", "রাতারাতি কোটিপতি হওয়ার স্বপ্ন আকাশ কুসুম কল্পনা।", "Dreaming of becoming rich overnight is pie in the sky.", "pie-in-the-sky"],
  ["ek-dhile-dui-pakhi", "IDIOM", "এক ঢিলে দুই পাখি মারা", "To achieve two aims with one action", "এক উপায়ে দুই কাজ সারা", "B", "animals", "অফিসের পথে বাজার সেরে সে এক ঢিলে দুই পাখি মারল।", "Shopping on the way to office, he killed two birds with one stone.", "kill-two-birds-with-one-stone"],
  ["shape-bor", "IDIOM", "শাপে বর", "A blessing in disguise", "অনিষ্ট থেকে ইষ্ট লাভ", "I", "exam-favourites", "ট্রেন ফেল করাটা তার জন্য শাপে বর হলো।", "Missing the train turned out to be a blessing in disguise.", "a-blessing-in-disguise"],
  ["agune-ghi-dhala", "IDIOM", "আগুনে ঘি ঢালা", "To add fuel to the fire", "রাগ বা উত্তেজনা আরও বাড়িয়ে দেওয়া", "I", "exam-favourites", "তোমার কথাটা আগুনে ঘি ঢালার মতো হলো।", "Your remark just added fuel to the fire.", "add-fuel-to-the-fire"],
  ["ghor-pora-goru", "PROVERB", "ঘর পোড়া গরু সিঁদুরে মেঘ দেখলে ডরায়", "Once bitten, twice shy", "একবার বিপদে পড়লে সামান্য আশঙ্কাতেও ভয় পাওয়া", "A", "animals", "আবার ঠকার ভয়ে সে চুক্তিতে সই করল না — ঘর পোড়া গরু সিঁদুরে মেঘ দেখলে ডরায়।", "Afraid of being cheated again, he didn't sign — once bitten, twice shy.", "once-bitten-twice-shy"],
  ["hate-hari-bhanga", "IDIOM", "হাটে হাঁড়ি ভাঙা", "To reveal a secret in public", "গোপন কথা সবার সামনে ফাঁস করা", "I", "exam-favourites", "রাগের মাথায় সে হাটে হাঁড়ি ভেঙে দিল।", "In anger he spilled the beans in front of everyone.", "spill-the-beans,let-the-cat-out-of-the-bag"],
  ["jolbot-torolong", "IDIOM", "জলবৎ তরলং", "Very easy; crystal clear", "অত্যন্ত সহজ", "B", "exam-favourites", "অঙ্কটা আমার কাছে জলবৎ তরলং।", "This sum is a piece of cake for me.", "a-piece-of-cake"],
  ["kupomonduk", "IDIOM", "কূপমণ্ডূক", "A narrow-minded person; a frog in a well", "সীমিত জ্ঞানের মানুষ; ঘরকুনো", "A", "animals", "বই না পড়লে মানুষ কূপমণ্ডূক হয়ে থাকে।", "Without reading, people stay frogs in a well.", "a-frog-in-a-well"],
  ["oronne-rodon", "IDIOM", "অরণ্যে রোদন", "A futile plea; crying in the wilderness", "নিষ্ফল আবেদন", "A", "exam-favourites", "কর্তৃপক্ষের কাছে অভিযোগ করা অরণ্যে রোদন মাত্র।", "Complaining to the authority is a cry in the wilderness."],
  ["kanthaler-amsotto", "IDIOM", "কাঁঠালের আমসত্ত্ব", "Something impossible", "অসম্ভব বস্তু", "A", "food", "অলস ছেলের কাছে ভালো ফল আশা করা কাঁঠালের আমসত্ত্ব।", "Expecting good results from a lazy boy is impossible.", "when-pigs-fly"],
  ["bhije-biral", "IDIOM", "ভিজে বিড়াল", "A sly person who looks innocent", "নিরীহ সেজে থাকা ধূর্ত ব্যক্তি", "I", "animals", "ওকে দেখে ভিজে বিড়াল মনে হলেও সে খুব চালাক।", "He looks innocent but is very cunning.", "a-wolf-in-sheeps-clothing"],
  ["sonay-sohaga", "IDIOM", "সোনায় সোহাগা", "A perfect match; icing on the cake", "উপযুক্ত মিলন; ভালোর সাথে আরও ভালো", "B", "food", "ভালো চাকরির সাথে ভালো বস — একেবারে সোনায় সোহাগা।", "A good job and a good boss — icing on the cake.", "icing-on-the-cake"],
  ["gobore-poddoful", "IDIOM", "গোবরে পদ্মফুল", "A gem born in humble surroundings", "নিচু পরিবেশে মহৎ মানুষের জন্ম", "I", "exam-favourites", "বস্তির ছেলেটি বৃত্তি পেয়েছে — সত্যিই গোবরে পদ্মফুল।", "The boy from the slum won a scholarship — a lotus in the mud."],
  ["amabossar-chand", "IDIOM", "অমাবস্যার চাঁদ", "Someone rarely seen", "দুর্লভ বস্তু; যাকে কদাচিৎ দেখা যায়", "B", "time", "বিয়ের পর বন্ধুটা অমাবস্যার চাঁদ হয়ে গেছে।", "After marriage, my friend is seen once in a blue moon.", "once-in-a-blue-moon"],
  ["kolur-bolod", "IDIOM", "কলুর বলদ", "Someone who toils without reward", "যে শুধু খেটে মরে কিন্তু ফল পায় না", "I", "work-money", "সারা দিন খেটেও সে কলুর বলদই রয়ে গেল।", "Working all day, he remained a drudge."],
  ["payabhari", "IDIOM", "পায়াভারী", "Arrogant; puffed up", "অহংকারী", "I", "emotions", "প্রমোশন পেয়ে তার পায়াভারী হয়েছে।", "The promotion has made him arrogant."],
  ["macher-mayer-putroshok", "IDIOM", "মাছের মায়ের পুত্রশোক", "Crocodile tears", "মেকি দুঃখ প্রকাশ", "A", "animals", "শত্রুর বিপদে তার দুঃখ মাছের মায়ের পুত্রশোক।", "His grief at his rival's trouble is crocodile tears.", "crocodile-tears"],
  ["somoyer-ek-phor", "PROVERB", "সময়ের এক ফোঁড়, অসময়ের দশ ফোঁড়", "A stitch in time saves nine", "সময়ের কাজ সময়ে না করলে পরে অনেক বেশি খাটতে হয়", "A", "time", "এখনই পড়া শুরু করো — সময়ের এক ফোঁড়, অসময়ের দশ ফোঁড়।", "Start studying now — a stitch in time saves nine.", "a-stitch-in-time-saves-nine"],
  ["tele-begune-jwole-otha", "IDIOM", "তেলে-বেগুনে জ্বলে ওঠা", "To flare up in anger", "হঠাৎ ভীষণ রেগে ওঠা", "B", "food", "কথাটা শুনেই তিনি তেলে-বেগুনে জ্বলে উঠলেন।", "Hearing that, he got hot under the collar.", "hot-under-the-collar"],
  ["hater-panch", "IDIOM", "হাতের পাঁচ", "One's last resort", "শেষ সম্বল", "I", "work-money", "এই জমিটুকুই এখন তার হাতের পাঁচ।", "This bit of land is now his last resort."],
  ["takar-kumir", "IDIOM", "টাকার কুমির", "A very rich person", "অত্যন্ত ধনী ব্যক্তি", "B", "work-money", "পাড়ার ওই ব্যবসায়ী একজন টাকার কুমির।", "That trader in our area is rolling in money."],
  ["kaktaliyo", "IDIOM", "কাকতালীয়", "A coincidence", "আকস্মিক যোগাযোগ; ঘটনাচক্রে মিলে যাওয়া", "B", "animals", "আমাদের দুজনের একই দিনে জন্ম — নিছক কাকতালীয়।", "We were born on the same day — pure coincidence."],
  ["ghora-dingiye-ghas-khawa", "IDIOM", "ঘোড়া ডিঙিয়ে ঘাস খাওয়া", "To bypass the proper order", "নিয়ম ভেঙে বা মধ্যবর্তীকে এড়িয়ে কাজ করা", "A", "animals", "ম্যানেজারকে না জানিয়ে এমডির কাছে যাওয়া মানে ঘোড়া ডিঙিয়ে ঘাস খাওয়া।", "Going to the MD without telling the manager is bypassing the order."],
  ["ashare-golpo", "IDIOM", "আষাঢ়ে গল্প", "A cock-and-bull story", "আজগুবি গল্প", "B", "exam-favourites", "ভূত দেখার আষাঢ়ে গল্প কেউ বিশ্বাস করল না।", "Nobody believed his cock-and-bull ghost story.", "a-cock-and-bull-story"],
];

const PRON: Record<string, string> = {
  "once-in-a-blue-moon": "/wʌns ɪn ə bluː muːn/",
  "over-the-moon": "/ˈoʊvər ðə muːn/",
  "bite-the-bullet": "/baɪt ðə ˈbʊlɪt/",
};
const EXPLAIN: Record<string, [string, string?]> = {
  "once-in-a-blue-moon": ["A “blue moon” is the rare second full moon in one calendar month — it happens about every 2–3 years.", "First recorded in the 1820s."],
  "over-the-moon": ["Used when you are so happy you feel you could jump over the moon.", "From the nursery rhyme “Hey Diddle Diddle” (the cow jumped over the moon)."],
  "bite-the-bullet": ["Accept something unpleasant because you can't avoid it.", "Soldiers were said to bite a bullet during surgery without anaesthetic."],
};

function build(rows: Row[], lang: Lang, prefix: string): SeedItem[] {
  return rows.map((r, i) => ({
    id: `${prefix}${String(i + 1).padStart(2, "0")}`,
    slug: r[0], lang, type: r[1], text: r[2], meaningEn: r[3], meaningBn: r[4], difficulty: D[r[5]], category: r[6],
    example: r[7], translation: r[8], eq: r[9] ? r[9].split(",") : [],
    pron: PRON[r[0]], explanation: EXPLAIN[r[0]]?.[0], origin: EXPLAIN[r[0]]?.[1],
  }));
}

export const ITEMS: SeedItem[] = [...build(EN, "EN", "en"), ...build(BN, "BN", "bn")];
export const ITEM_BY_SLUG = new Map(ITEMS.map((i) => [i.slug, i]));
export const ITEM_BY_ID = new Map(ITEMS.map((i) => [i.id, i]));

export const trackLangs = (t: Track): Lang[] => (t === "ENGLISH" ? ["EN"] : t === "BANGLA" ? ["BN"] : ["EN", "BN"]);

// ---------------------------------------------------------------------------
// Exams
// ---------------------------------------------------------------------------
export type SeedExam = {
  id: string; slug: string; titleEn: string; titleBn: string; descriptionEn: string; descriptionBn: string;
  track: Track; difficulty: Difficulty; durationMin: number; passPercent: number; isFree: boolean; maxAttempts: number | null;
  questionCount: number; participants: number;
};
export const EXAMS: SeedExam[] = [
  { id: "ex-weekly", slug: "weekly-challenge", titleEn: "Weekly Challenge", titleBn: "সাপ্তাহিক চ্যালেঞ্জ", descriptionEn: "30 mixed questions from English idioms and বাগধারা. New every Friday.", descriptionBn: "ইংলিশ ইডিয়ম আর বাগধারা মিলিয়ে ৩০টা প্রশ্ন। প্রতি শুক্রবার নতুন।", track: "MIXED", difficulty: "INTERMEDIATE", durationMin: 15, passPercent: 60, isFree: true, maxAttempts: 3, questionCount: 30, participants: 1284 },
  { id: "ex-en-beg", slug: "english-idioms-beginner", titleEn: "English Idioms · Beginner", titleBn: "ইংলিশ ইডিয়ম · শুরু", descriptionEn: "Everyday idioms you hear in films and offices.", descriptionBn: "সিনেমা আর অফিসে রোজ শোনা ইডিয়ম।", track: "ENGLISH", difficulty: "BEGINNER", durationMin: 10, passPercent: 60, isFree: true, maxAttempts: null, questionCount: 20, participants: 3120 },
  { id: "ex-bn-mid", slug: "bagdhara-intermediate", titleEn: "Bangla Bagdhara · Intermediate", titleBn: "বাগধারা · মাঝারি", descriptionEn: "Classic বাগধারা from SSC and HSC papers.", descriptionBn: "এসএসসি-এইচএসসির প্রশ্নে আসা বাগধারা।", track: "BANGLA", difficulty: "INTERMEDIATE", durationMin: 12, passPercent: 60, isFree: true, maxAttempts: null, questionCount: 20, participants: 1876 },
  { id: "ex-bcs", slug: "bcs-favourites", titleEn: "BCS Favourites", titleBn: "বিসিএস প্রিয় প্রশ্ন", descriptionEn: "Idioms and বাগধারা that keep coming back in BCS preliminary.", descriptionBn: "বিসিএস প্রিলিতে বারবার আসা ইডিয়ম আর বাগধারা।", track: "MIXED", difficulty: "ADVANCED", durationMin: 20, passPercent: 70, isFree: false, maxAttempts: 2, questionCount: 25, participants: 642 },
  { id: "ex-starter-final", slug: "english-starter-final", titleEn: "7-Day Starter · Final exam", titleBn: "৭ দিনের স্টার্টার · ফাইনাল", descriptionEn: "The final exam of the 7-Day English Starter mission.", descriptionBn: "৭ দিনের ইংলিশ স্টার্টার মিশনের ফাইনাল পরীক্ষা।", track: "ENGLISH", difficulty: "BEGINNER", durationMin: 10, passPercent: 60, isFree: true, maxAttempts: null, questionCount: 15, participants: 905 },
];

// ---------------------------------------------------------------------------
// Badges
// ---------------------------------------------------------------------------
export const BADGES = [
  { id: "bd-first", code: "FIRST_STEP", nameEn: "First step", nameBn: "প্রথম পা", icon: "sparkles", descriptionEn: "Finish your first practice", descriptionBn: "প্রথম প্র্যাকটিস শেষ করো", earnedAt: "2026-10-02T14:00:00.000Z" },
  { id: "bd-streak7", code: "STREAK_7", nameEn: "7-day streak", nameBn: "৭ দিনের স্ট্রিক", icon: "flame", descriptionEn: "Learn 7 days in a row", descriptionBn: "টানা ৭ দিন শেখো", earnedAt: "2026-11-29T15:00:00.000Z" },
  { id: "bd-sharp", code: "SHARP_SHOOTER", nameEn: "Sharp shooter", nameBn: "নিখুঁত নিশানা", icon: "target", descriptionEn: "10 correct in a row", descriptionBn: "টানা ১০টা ঠিক", earnedAt: "2026-11-12T10:00:00.000Z" },
  { id: "bd-mission", code: "MISSION_DONE", nameEn: "Mission complete", nameBn: "মিশন জয়ী", icon: "trophy", descriptionEn: "Complete any mission", descriptionBn: "যেকোনো একটা মিশন শেষ করো", earnedAt: "2026-12-03T12:00:00.000Z" },
  { id: "bd-exam", code: "EXAM_PASS", nameEn: "Exam passed", nameBn: "পরীক্ষায় পাস", icon: "cap", descriptionEn: "Pass any exam", descriptionBn: "যেকোনো পরীক্ষায় পাস করো", earnedAt: "2026-11-20T09:00:00.000Z" },
  { id: "bd-100", code: "HUNDRED_ITEMS", nameEn: "Century", nameBn: "সেঞ্চুরি", icon: "book", descriptionEn: "Learn 100 items", descriptionBn: "১০০টা ইডিয়ম শেখো", earnedAt: null },
  { id: "bd-streak30", code: "STREAK_30", nameEn: "30-day streak", nameBn: "৩০ দিনের স্ট্রিক", icon: "flame", descriptionEn: "Learn 30 days in a row", descriptionBn: "টানা ৩০ দিন শেখো", earnedAt: null },
  { id: "bd-bilingual", code: "BILINGUAL", nameEn: "Bilingual", nameBn: "দুই ভাষার ওস্তাদ", icon: "globe", descriptionEn: "Master 20 English–Bangla pairs", descriptionBn: "২০টা ইংলিশ-বাংলা জোড়া আয়ত্ত করো", earnedAt: null },
  { id: "bd-top10", code: "TOP_10", nameEn: "Top 10", nameBn: "সেরা ১০", icon: "award", descriptionEn: "Finish in the top 10 of a weekly challenge", descriptionBn: "সাপ্তাহিক চ্যালেঞ্জে সেরা ১০-এ থাকো", earnedAt: null },
] as const;

// ---------------------------------------------------------------------------
// Missions
// ---------------------------------------------------------------------------
export type SeedTask = { type: "LEARN_ITEMS" | "PRACTICE" | "QUIZ" | "REVIEW" | "EXAM"; titleEn: string; titleBn: string; targetCount: number; examSlug?: string };
export type SeedMission = {
  id: string; slug: string; titleEn: string; titleBn: string; descriptionEn: string; descriptionBn: string;
  durationDays: number; track: Track; difficulty: Difficulty; graceDays: number; xpReward: number; badgeId: string | null;
  itemCount: number; joinedCount: number; completionRate: number;
  dayTitles: [string, string][];
};
export const MISSIONS: SeedMission[] = [
  {
    id: "ms-en7", slug: "7-day-english-starter", titleEn: "7-Day English Starter", titleBn: "৭ দিনের ইংলিশ স্টার্টার",
    descriptionEn: "Ten everyday idioms a day, a quick quiz and a final exam. Finish to earn a shareable certificate.",
    descriptionBn: "রোজ ১০টা কাজের ইডিয়ম, ছোট কুইজ আর শেষে ফাইনাল পরীক্ষা। শেষ করলেই শেয়ার করার মতো সার্টিফিকেট।",
    durationDays: 7, track: "ENGLISH", difficulty: "BEGINNER", graceDays: 1, xpReward: 300, badgeId: "bd-mission", itemCount: 70, joinedCount: 4210, completionRate: 64,
    dayTitles: [["Feelings", "অনুভূতি"], ["At work", "অফিসে"], ["Time", "সময়"], ["Food idioms", "খাবারের ইডিয়ম"], ["Animals", "প্রাণী"], ["Money", "টাকাপয়সা"], ["Final exam", "ফাইনাল পরীক্ষা"]],
  },
  {
    id: "ms-bn7", slug: "7-day-bagdhara", titleEn: "7 Days of Bagdhara", titleBn: "৭ দিনের বাগধারা",
    descriptionEn: "The বাগধারা that appear most in board exams, ten a day.", descriptionBn: "বোর্ড পরীক্ষায় সবচেয়ে বেশি আসা বাগধারা, রোজ ১০টা করে।",
    durationDays: 7, track: "BANGLA", difficulty: "INTERMEDIATE", graceDays: 1, xpReward: 300, badgeId: "bd-mission", itemCount: 70, joinedCount: 2380, completionRate: 58,
    dayTitles: [["Feelings", "অনুভূতি"], ["People", "মানুষ"], ["Animals", "প্রাণী"], ["Food", "খাবার"], ["Rare things", "দুর্লভ"], ["Proverbs", "প্রবাদ"], ["Final exam", "ফাইনাল পরীক্ষা"]],
  },
  {
    id: "ms-mix14", slug: "14-day-mixed-master", titleEn: "14-Day Mixed Master", titleBn: "১৪ দিনের মিক্সড মাস্টার",
    descriptionEn: "Learn English idioms side by side with their Bangla equivalents.", descriptionBn: "ইংলিশ ইডিয়ম আর তার বাংলা জোড়া একসাথে শেখো।",
    durationDays: 14, track: "MIXED", difficulty: "INTERMEDIATE", graceDays: 2, xpReward: 600, badgeId: "bd-bilingual", itemCount: 140, joinedCount: 1105, completionRate: 41,
    dayTitles: Array.from({ length: 14 }, (_, i) => (i === 13 ? ["Final exam", "ফাইনাল পরীক্ষা"] : [`Pairs ${i + 1}`, `জোড়া ${i + 1}`])) as [string, string][],
  },
  {
    id: "ms-pro30", slug: "30-day-idiom-pro", titleEn: "30-Day Idiom Pro", titleBn: "৩০ দিনের ইডিয়ম প্রো",
    descriptionEn: "300 advanced idioms for IELTS, BCS and job interviews.", descriptionBn: "আইইএলটিএস, বিসিএস আর চাকরির ইন্টারভিউয়ের জন্য ৩০০টা অ্যাডভান্সড ইডিয়ম।",
    durationDays: 30, track: "ENGLISH", difficulty: "ADVANCED", graceDays: 3, xpReward: 1500, badgeId: null, itemCount: 300, joinedCount: 512, completionRate: 22,
    dayTitles: Array.from({ length: 30 }, (_, i) => (i === 29 ? ["Final exam", "ফাইনাল পরীক্ষা"] : [`Day ${i + 1}`, `দিন ${i + 1}`])) as [string, string][],
  },
];

export function missionTasks(m: SeedMission, day: number): SeedTask[] {
  if (day === m.durationDays) {
    return [
      { type: "REVIEW", titleEn: "Review 10 cards", titleBn: "১০টা কার্ড রিভিউ", targetCount: 10 },
      { type: "EXAM", titleEn: "Final exam", titleBn: "ফাইনাল পরীক্ষা", targetCount: 1, examSlug: m.track === "ENGLISH" ? "english-starter-final" : "weekly-challenge" },
    ];
  }
  return [
    { type: "LEARN_ITEMS", titleEn: "Learn 10 new idioms", titleBn: "১০টা নতুন ইডিয়ম শেখো", targetCount: 10 },
    { type: "QUIZ", titleEn: "Quiz: 10 questions", titleBn: "কুইজ: ১০টা প্রশ্ন", targetCount: 10 },
    { type: "REVIEW", titleEn: "Review 5 cards", titleBn: "৫টা কার্ড রিভিউ", targetCount: 5 },
  ];
}

// ---------------------------------------------------------------------------
// People (leaderboards, admin users)
// ---------------------------------------------------------------------------
export const PEOPLE = [
  ["Nusrat Jahan", "nusrat@example.com", 4820, "BANGLA"], ["Tanvir Ahmed", "tanvir@example.com", 4310, "ENGLISH"],
  ["Farhana Akter", "farhana@example.com", 3960, "MIXED"], ["Sabbir Hossain", "sabbir@example.com", 3505, "ENGLISH"],
  ["Mim Chowdhury", "mim@example.com", 2990, "MIXED"], ["Arif Rahman", "arif@example.com", 2410, "ENGLISH"],
  ["Sadia Islam", "sadia@example.com", 1990, "BANGLA"], ["Imran Kabir", "imran@example.com", 1620, "ENGLISH"],
  ["Jannat Ara", "jannat@example.com", 1480, "MIXED"], ["Rafiq Mia", "rafiq@example.com", 1210, "BANGLA"],
  ["Tasnim Noor", "tasnim@example.com", 990, "ENGLISH"], ["Shakil Khan", "shakil@example.com", 640, "MIXED"],
] as const;
