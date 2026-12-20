export type Case = {
  name: string;
  workType: string;
  aiPercent: number;
};

type Contact = { label: string; url: string };

type SiteSettings = {
  url: string;
  url2: string;
  brand: string;
  copyrightYear: number;
  sections: { cases: boolean; video: boolean; reviews: boolean; faq: boolean };
  contacts: { telegram: string; vk: string; studio: string; social: Contact[] };
  videoUrl: string;
  cases: Case[];
};

export const site: SiteSettings = {
  url: "https://zakodit.ru",
  url2: "https://закодить.рф",
  brand: "закодить.рф",
  copyrightYear: 2026,
  sections: { cases: false, video: false, reviews: false, faq: true },
  contacts: {
    telegram: "https://t.me/artyom_vkr",
    vk: "",
    studio: "https://ugryumov.com",
    social: [],
  },
  videoUrl: "",
  // Вымышленные записи для разработки. Замени их фактическими кейсами перед публикацией.
  cases: [
    { name: "Анастасия", workType: "ВКР", aiPercent: 48 },
    { name: "Михаил", workType: "Диплом", aiPercent: 63 },
    { name: "Дарья", workType: "Статья", aiPercent: 37 },
    { name: "Александр", workType: "Курсовая", aiPercent: 54 },
    { name: "Екатерина", workType: "Диссертация", aiPercent: 29 },
    { name: "Кирилл", workType: "Реферат", aiPercent: 45 },
    { name: "Софья", workType: "ВКР", aiPercent: 71 },
    { name: "Дмитрий", workType: "Статья", aiPercent: 32 },
    { name: "Мария", workType: "Диплом", aiPercent: 58 },
    { name: "Артём", workType: "Доклад", aiPercent: 40 },
  ],
};
