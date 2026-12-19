export type ReportLanguage = "en" | "hi";

export type ScaleStatus = "green" | "yellow" | "red";

/*
 * Questions 0-6 are habits to avoid: answering "No" is the healthy choice.
 * Questions 7-20 are habits to adopt: answering "Yes" is the healthy choice.
 *
 * When the answer is not the healthy choice, the question's impact decides
 * whether it is a moderate (yellow) or high-priority (red) concern.
 */
const QUESTION_IMPACT: ("high" | "moderate")[] = [
  "high",    // deep fried foods
  "high",    // processed / packaged food
  "moderate", // confectionery
  "high",    // carbonated drinks
  "moderate", // caffeinated drinks
  "moderate", // red meat
  "high",    // alcohol
  "high",    // vegetables
  "moderate", // fruits
  "moderate", // cereals
  "moderate", // pulses
  "moderate", // dairy
  "moderate", // oils and fats
  "moderate", // sugars in moderation
  "high",    // daily activity
  "moderate", // sun exposure
  "high",    // healthy body weight
  "moderate", // water
  "high",    // stress and sleep
  "high",    // addiction
  "moderate", // meal times
];

const FOCUS_TIPS: Record<ReportLanguage, string[]> = {
  en: [
    "Limit deep fried snacks to occasional.",
    "Choose fresh foods over packaged snacks.",
    "Keep sweets and chocolates to small portions.",
    "Replace carbonated drinks with water or buttermilk.",
    "Keep tea and coffee moderate; go easy on sugar.",
    "Reduce red meat and add more plant protein.",
    "Avoid alcohol; ask for support if you need it.",
    "Add seasonal vegetables to every meal.",
    "Eat one seasonal fruit daily.",
    "Choose whole grains and millets over refined cereals.",
    "Include pulses, beans and sprouts daily.",
    "Include curd or buttermilk regularly.",
    "Cook with little oil; prefer steaming or boiling.",
    "Keep jaggery, honey and dried fruit in moderation.",
    "Walk, exercise or practise yoga for 30 minutes daily.",
    "Get a few minutes of morning sun safely.",
    "Work steadily towards a healthy body weight.",
    "Drink adequate water through the day.",
    "Prioritise sleep and simple stress-care habits.",
    "Stay away from tobacco, alcohol and excess screen time.",
    "Fix meal times and avoid overeating.",
  ],
  hi: [
    "डीप फ्राइड स्नैक्स सीमित मात्रा में रखें।",
    "पैकेज्ड स्नैक्स की जगह ताज़ा भोजन चुनें।",
    "मिठाई और चॉकलेट थोड़ी मात्रा में रखें।",
    "कार्बोनेटेड ड्रिंक्स की जगह पानी या छाछ लें।",
    "चाय और कॉफी संयमित रखें; चीनी कम करें।",
    "रेड मीट कम करें और पौधे से प्रोटीन बढ़ाएँ।",
    "शराब से बचें; ज़रूरत हो तो सहायता माँगें।",
    "हर भोजन में मौसमी सब्ज़ियाँ जोड़ें।",
    "रोज़ एक मौसमी फल खाएँ।",
    "रिफाइंड अनाज की जगह साबुत अनाज और मिलेट चुनें।",
    "रोज़ दालें, बीन्स और अंकुरित अनाज शामिल करें।",
    "नियमित रूप से दही या छाछ शामिल करें।",
    "कम तेल में पकाएँ; भाप या उबालना पसंद करें।",
    "गुड़, शहद और सूखे फल संयमित मात्रा में लें।",
    "रोज़ 30 मिनट टहलें, व्यायाम या योग करें।",
    "सुरक्षित रूप से सुबह कुछ मिनट धूप लें।",
    "स्वस्थ शरीर वज़न की ओर निरंतर कदम बढ़ाएँ।",
    "दिन भर पर्याप्त पानी पिएँ।",
    "नींद और सरल तनाव-राहत आदतों को प्राथमिकता दें।",
    "तम्बाकू, शराब और अधिक स्क्रीन समय से दूर रहें।",
    "भोजन का समय निश्चित रखें और अधिक भोजन से बचें।",
  ],
};

const COPY = {
  en: {
    green: "Healthy habits",
    yellow: "Moderate risk",
    red: "High priority",
    section: "Lifestyle Assessment",
    overall: "Overall Score",
    celebration: (count: number) =>
      `You are already following ${count} healthy habits. Keep them going.`,
    focus: "Focus Areas",
    welcomeTitle: "Welcome to a healthier you!",
    welcome:
      "Small, steady steps make the biggest difference. We are glad you took this first step — keep going, and our team is here to support you whenever you are ready.",
  },
  hi: {
    green: "स्वस्थ आदतें",
    yellow: "मध्यम जोखिम",
    red: "प्राथमिकता वाला",
    section: "जीवनशैली मूल्यांकन",
    overall: "कुल स्कोर",
    celebration: (count: number) =>
      `आप पहले से ही ${count} स्वस्थ आदतें अपना रहे हैं। इसे जारी रखें।`,
    focus: "ध्यान देने वाले क्षेत्र",
    welcomeTitle: "एक स्वस्थ आप की ओर स्वागत है!",
    welcome:
      "छोटे, निरंतर कदम सबसे बड़ा अंतर लाते हैं। हमें खुशी है कि आपने यह पहला कदम उठाया — आगे बढ़ते रहें, और जब भी आप तैयार हों हमारी टीम आपके साथ है।",
  },
} as const;

const BAND = {
  en: {
    green: "Strong lifestyle habits",
    yellow: "Building better habits",
    red: "Needs attention",
  },
  hi: {
    green: "मज़बूत जीवनशैली आदतें",
    yellow: "बेहतर आदतें बनाते हुए",
    red: "ध्यान देने की आवश्यकता",
  },
} as const;

export function getAnswerStatus(index: number, value: number): ScaleStatus {
  const healthy = index < 7 ? value === 0 : value === 1;
  if (healthy) return "green";
  return QUESTION_IMPACT[index] === "high" ? "red" : "yellow";
}

export function countScales(answers: number[]) {
  const counts = { green: 0, yellow: 0, red: 0 };
  for (let index = 0; index < 21; index += 1) {
    counts[getAnswerStatus(index, answers[index] ?? 0)] += 1;
  }
  return counts;
}

export function getScoreBand(score: number, language: ReportLanguage) {
  if (score >= 15) return { status: "green" as const, label: BAND[language].green };
  if (score >= 8) return { status: "yellow" as const, label: BAND[language].yellow };
  return { status: "red" as const, label: BAND[language].red };
}

export function getWelcomeTitle(language: ReportLanguage) {
  return COPY[language].welcomeTitle;
}

export function getWelcomeMessage(language: ReportLanguage) {
  return COPY[language].welcome;
}

/** Lines appended to the shared text report (WhatsApp / copy). */
export function getLifestyleReportLines(
  answers: number[] | null | undefined,
  language: ReportLanguage,
): string[] {
  if (!answers || answers.length !== 21) return [];

  const values = answers.map((value) => (value ? 1 : 0));
  const counts = countScales(values);
  const score = values.reduce<number>((sum, value) => sum + value, 0);
  const band = getScoreBand(score, language);
  const text = COPY[language];
  const emoji = { green: "🟢", yellow: "🟡", red: "🔴" };

  const focus = values
    .map((value, index) => ({ index, status: getAnswerStatus(index, value) }))
    .filter((item) => item.status !== "green")
    .sort((a, b) => {
      const rank = { red: 0, yellow: 1, green: 2 };
      return rank[a.status] - rank[b.status];
    })
    .slice(0, 5);

  return [
    "",
    text.section,
    `- ${text.overall}: ${score}/21 — ${emoji[band.status]} ${band.label}`,
    `- ${emoji.green} ${text.green}: ${counts.green}/21`,
    `- ${emoji.yellow} ${text.yellow}: ${counts.yellow}/21`,
    `- ${emoji.red} ${text.red}: ${counts.red}/21`,
    "",
    text.celebration(counts.green),
    "",
    text.focus,
    ...focus.map((item) => `- ${FOCUS_TIPS[language][item.index]}`),
    "",
    text.welcomeTitle,
    text.welcome,
  ];
}
