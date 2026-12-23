/**
 * Everyday masala (rulings) shown to visitors, in Bangla and English. Only well-known basics, each with its source;
 * where the schools differ the text follows the Hanafi school and says so.
 * Have the academy's own scholars check every change here before a release.
 */

export type MasalaCategory = "purity" | "prayer" | "fasting" | "daily";

export interface MasalaItem {
  id: string;
  category: MasalaCategory;
  question: { bn: string; en: string };
  answer: { bn: string; en: string };
  source: { bn: string; en: string };
}

export const MASALA_CATEGORIES: { key: MasalaCategory; bn: string; en: string }[] = [
  { key: "purity", bn: "পবিত্রতা", en: "Purity" },
  { key: "prayer", bn: "নামাজ", en: "Prayer" },
  { key: "fasting", bn: "রোজা ও যাকাত", en: "Fasting & Zakat" },
  { key: "daily", bn: "দৈনন্দিন", en: "Daily life" },
];

export const MASALA: MasalaItem[] = [
  {
    id: "wudu-fard",
    category: "purity",
    question: { bn: "ওযুর ফরজ কয়টি?", en: "What are the obligatory acts of wudu?" },
    answer: {
      bn: "ওযুর ফরজ চারটি: ১) পুরো মুখমণ্ডল ধোয়া, ২) দুই হাত কনুইসহ ধোয়া, ৩) মাথা মাসেহ করা (হানাফি মাযহাবে অন্তত চার ভাগের এক ভাগ), ৪) দুই পা টাখনুসহ ধোয়া।",
      en: "Four: 1) washing the whole face, 2) washing both arms including the elbows, 3) wiping the head (at least a quarter of it in the Hanafi school), 4) washing both feet including the ankles.",
    },
    source: { bn: "সূরা আল-মায়িদাহ ৫:৬", en: "Surah Al-Ma'idah 5:6" },
  },
  {
    id: "wudu-break",
    category: "purity",
    question: { bn: "কী কী কারণে ওযু ভেঙে যায়?", en: "What breaks wudu?" },
    answer: {
      bn: "পেশাব-পায়খানার রাস্তা দিয়ে কিছু বের হলে (বায়ু বের হলেও) এবং শুয়ে বা হেলান দিয়ে ঘুমিয়ে গেলে ওযু ভেঙে যায়। হানাফি মাযহাবে শরীর থেকে রক্ত বা পুঁজ বের হয়ে গড়িয়ে পড়লে এবং মুখ ভরে বমি হলেও ওযু ভেঙে যায়।",
      en: "Anything that comes out of the private passages (including wind), and falling asleep lying down or leaning. In the Hanafi school also blood or pus that flows from the body, and a mouthful of vomit.",
    },
    source: { bn: "সহীহ বুখারী ১৩৫ (মূলনীতি); হানাফি ফিকহ", en: "Sahih al-Bukhari 135 (the principle); Hanafi fiqh" },
  },
  {
    id: "ghusl-fard",
    category: "purity",
    question: { bn: "ফরজ গোসলের ফরজ কয়টি?", en: "What are the obligatory acts of ghusl?" },
    answer: {
      bn: "হানাফি মাযহাবে তিনটি: ১) ভালোভাবে কুলি করা, ২) নাকের নরম অংশ পর্যন্ত পানি পৌঁছানো, ৩) পুরো শরীরে এমনভাবে পানি পৌঁছানো যেন কোথাও শুকনো না থাকে।",
      en: "Three in the Hanafi school: 1) rinsing the mouth thoroughly, 2) taking water into the soft part of the nose, 3) washing the whole body so that no part stays dry.",
    },
    source: { bn: "সূরা আল-মায়িদাহ ৫:৬; হানাফি ফিকহ", en: "Surah Al-Ma'idah 5:6; Hanafi fiqh" },
  },
  {
    id: "tayammum",
    category: "purity",
    question: { bn: "তায়াম্মুম কখন ও কীভাবে করতে হয়?", en: "When and how is tayammum done?" },
    answer: {
      bn: "পানি না পেলে, অথবা অসুস্থতার কারণে পানি ব্যবহারে ক্ষতির আশঙ্কা থাকলে তায়াম্মুম করা যায়। পবিত্রতার নিয়ত করে পাক মাটিতে দুই হাত রেখে পুরো মুখ মাসেহ করবেন, এরপর আবার হাত রেখে দুই হাত কনুইসহ মাসেহ করবেন।",
      en: "When there is no water, or when using it would harm someone who is ill. With the intention of purity, place both hands on clean earth and wipe the whole face, then place them again and wipe both arms including the elbows.",
    },
    source: { bn: "সূরা আন-নিসা ৪:৪৩; সূরা আল-মায়িদাহ ৫:৬", en: "Surah An-Nisa 4:43; Surah Al-Ma'idah 5:6" },
  },
  {
    id: "missed-prayer",
    category: "prayer",
    question: { bn: "ঘুমিয়ে বা ভুলে নামাজ ছুটে গেলে কী করব?", en: "What if I miss a prayer by sleeping or forgetting?" },
    answer: {
      bn: "মনে পড়ার বা ঘুম ভাঙার সঙ্গে সঙ্গে নামাজটি কাযা পড়ে নিতে হবে। তখন নামাজের নিষিদ্ধ সময় হলে সেটুকু পার হওয়ার পর পড়বেন।",
      en: "Make it up as soon as you remember or wake up. If that is one of the times when prayer is not allowed, pray it once that time has passed.",
    },
    source: { bn: "সহীহ বুখারী ৫৯৭; সহীহ মুসলিম ৬৮৪", en: "Sahih al-Bukhari 597; Sahih Muslim 684" },
  },
  {
    id: "forbidden-times",
    category: "prayer",
    question: { bn: "কোন কোন সময় নামাজ পড়া নিষেধ?", en: "At which times is prayer not allowed?" },
    answer: {
      bn: "তিন সময়: ১) সূর্য ওঠা শুরু হওয়ার পর থেকে কিছুটা ওপরে ওঠা পর্যন্ত, ২) ঠিক দুপুরে সূর্য মাথার ওপর থাকলে, ৩) সূর্য ডোবার সময়। তবে সেদিনের আসর পড়া না হয়ে থাকলে সূর্য ডোবার সময়ও তা পড়ে নেবেন।",
      en: "Three times: 1) from when the sun begins to rise until it is a little above the horizon, 2) when the sun is at its highest point, 3) while the sun is setting. If you have not yet prayed that day's Asr, still pray it, even as the sun sets.",
    },
    source: { bn: "সহীহ মুসলিম ৮৩১", en: "Sahih Muslim 831" },
  },
  {
    id: "doubt-rakah",
    category: "prayer",
    question: { bn: "নামাজে কত রাকাত হলো সন্দেহ হলে?", en: "What if I am unsure how many rak'ahs I prayed?" },
    answer: {
      bn: "যেদিকে মন বেশি সায় দেয় সে অনুযায়ী পড়বেন। কোনো দিকেই মন না ঝুঁকলে কম সংখ্যাটি ধরে বাকি নামাজ পূর্ণ করবেন। শেষে সাহু সিজদা দেবেন।",
      en: "Go by what you think most likely. If you cannot decide, take the lower number and complete the prayer. Then make the prostration of forgetfulness (sajdah sahw) at the end.",
    },
    source: { bn: "সহীহ বুখারী ৪০১; সহীহ মুসলিম ৫৭১", en: "Sahih al-Bukhari 401; Sahih Muslim 571" },
  },
  {
    id: "traveller",
    category: "prayer",
    question: { bn: "সফরে নামাজ কীভাবে পড়ব?", en: "How do I pray while travelling?" },
    answer: {
      bn: "মুসাফির যোহর, আসর ও এশার চার রাকাত ফরজ দুই রাকাত পড়বেন; ফজর ও মাগরিব কমবে না। হানাফি মাযহাবে প্রায় ৭৮ কিলোমিটার বা তার বেশি দূরে যাওয়ার নিয়তে নিজ এলাকা থেকে বের হলে এবং এক জায়গায় ১৫ দিনের কম থাকার নিয়ত করলে এই বিধান। মুকিম ইমামের পেছনে পড়লে পুরো চার রাকাতই পড়বেন।",
      en: "A traveller prays two rak'ahs instead of four for the fard of Dhuhr, Asr and Isha; Fajr and Maghrib stay the same. In the Hanafi school this applies once you leave your area intending to go about 78 km or more, and while you intend to stay less than 15 days in one place. Behind a resident imam, pray the full four.",
    },
    source: { bn: "সূরা আন-নিসা ৪:১০১; সহীহ মুসলিম ৬৮৬", en: "Surah An-Nisa 4:101; Sahih Muslim 686" },
  },
  {
    id: "jumuah-khutbah",
    category: "prayer",
    question: { bn: "জুমার খুতবার সময় কথা বলা যাবে?", en: "May I talk during the Friday khutbah?" },
    answer: {
      bn: "না। খুতবা চলাকালে চুপ থেকে মনোযোগ দিয়ে শোনা জরুরি। পাশের কাউকে “চুপ করো” বলাও অনর্থক কথার মধ্যে পড়ে।",
      en: "No. Stay silent and listen. Even telling the person next to you to be quiet counts as idle talk.",
    },
    source: { bn: "সহীহ বুখারী ৯৩৪; সহীহ মুসলিম ৮৫১", en: "Sahih al-Bukhari 934; Sahih Muslim 851" },
  },
  {
    id: "fasting-forget",
    category: "fasting",
    question: { bn: "রোজা রেখে ভুলে খেয়ে ফেললে?", en: "What if I eat by mistake while fasting?" },
    answer: {
      bn: "রোজার কথা ভুলে গিয়ে খেলে বা পান করলে রোজা ভাঙে না। মনে পড়ার সঙ্গে সঙ্গে খাওয়া বন্ধ করে রোজা পূর্ণ করবেন।",
      en: "Eating or drinking because you forgot you were fasting does not break the fast. Stop as soon as you remember and complete it.",
    },
    source: { bn: "সহীহ বুখারী ১৯৩৩; সহীহ মুসলিম ১১৫৫", en: "Sahih al-Bukhari 1933; Sahih Muslim 1155" },
  },
  {
    id: "zakat",
    category: "fasting",
    question: { bn: "যাকাত কখন ও কত দিতে হয়?", en: "When is zakat due, and how much?" },
    answer: {
      bn: "নিত্যপ্রয়োজন ও ঋণের অতিরিক্ত সম্পদ নিসাব পরিমাণ হলে এবং তার ওপর এক চান্দ্র বছর পার হলে ২.৫% যাকাত দিতে হয়। নিসাব: সাড়ে সাত ভরি সোনা, অথবা সাড়ে বায়ান্ন ভরি রুপা বা তার সমমূল্যের টাকা ও ব্যবসার পণ্য।",
      en: "Pay 2.5% when your wealth beyond basic needs and debts reaches the nisab and a lunar year has passed. The nisab is 7.5 tola (about 87.5 g) of gold, or 52.5 tola (about 612 g) of silver or its value in money and trade goods.",
    },
    source: { bn: "সুনানে আবু দাউদ ১৫৭৩; হানাফি ফিকহ", en: "Sunan Abi Dawud 1573; Hanafi fiqh" },
  },
  {
    id: "quran-reward",
    category: "daily",
    question: { bn: "কুরআন তেলাওয়াতের সওয়াব কত?", en: "What is the reward for reciting the Qur'an?" },
    answer: {
      bn: "আল্লাহর কিতাবের একটি হরফ পড়লে একটি নেকি, আর প্রতিটি নেকি দশ গুণ। “আলিফ-লাম-মীম” একটি হরফ নয়; আলিফ একটি, লাম একটি ও মীম একটি হরফ।",
      en: "Each letter of the Book of Allah earns one good deed, and each good deed is multiplied by ten. “Alif Lam Meem” is not one letter: alif is a letter, lam is a letter and meem is a letter.",
    },
    source: { bn: "জামে তিরমিযী ২৯১০", en: "Jami' at-Tirmidhi 2910" },
  },
  {
    id: "eating",
    category: "daily",
    question: { bn: "খাওয়ার সুন্নত আদব কী?", en: "What are the sunnah manners of eating?" },
    answer: {
      bn: "“বিসমিল্লাহ” বলে শুরু করা, ডান হাতে খাওয়া এবং নিজের সামনে থেকে খাওয়া।",
      en: "Begin with “Bismillah”, eat with the right hand, and eat from what is in front of you.",
    },
    source: { bn: "সহীহ বুখারী ৫৩৭৬; সহীহ মুসলিম ২০২২", en: "Sahih al-Bukhari 5376; Sahih Muslim 2022" },
  },
];
