export const SITE_URL = "https://fairodds.vercel.app";
export const SITE_NAME = "FairOdds";

export interface RouteSeo {
  path: string;
  title: string;
  description: string;
  heading: string;
}

export const ROUTES: readonly RouteSeo[] = [
  {
    path: "/",
    title: "Калкулатор за марж и справедливи коефициенти — FairOdds",
    description: "Премахнете маржа от спортните коефициенти и изчислете справедливи коефициенти с FairOdds. Анализирайте пазара по няколко метода.",
    heading: "Калкулатор за марж",
  },
  {
    path: "/kalkulator/stoynost",
    title: "Калкулатор за EV и Kelly — търсач на стойност",
    description: "Сравнете личната си вероятност с пазарната, изчислете EV и намерете подходящ размер на залога по Kelly с FairOdds.",
    heading: "Търсач на стойност",
  },
  {
    path: "/sravnenie",
    title: "Сравнение на коефициенти между букмейкъри",
    description: "Сравнете коефициентите от различни букмейкъри и открийте най-добрата цена за всеки изход на пазара.",
    heading: "Сравнение на книги",
  },
  {
    path: "/kalkulator/kombiniran-zalog",
    title: "Калкулатор за комбиниран залог",
    description: "Изчислете общия коефициент, потенциалната печалба и риска при комбиниран залог с няколко селекции.",
    heading: "Комбиниран залог",
  },
  {
    path: "/prosledyavane",
    title: "Проследяване на залози",
    description: "Записвайте залозите си, следете резултатите и преглеждайте представянето си с локален дневник във FairOdds.",
    heading: "Проследяване",
  },
  {
    path: "/model",
    title: "Модел за прогнозна вероятност",
    description: "Използвайте модела за прогнозна вероятност на FairOdds, за да сравнявате очакванията си с пазарните коефициенти.",
    heading: "Модел прогноза",
  },
  {
    path: "/dnevnik",
    title: "Дневен лист с анализи",
    description: "Организирайте дневния си анализ на спортни събития и прехвърляйте избрани коефициенти към инструментите на FairOdds.",
    heading: "Дневен лист",
  },
  {
    path: "/kontakt",
    title: "Контакт — FairOdds",
    description: "Свържете се с екипа на FairOdds за въпроси, предложения и сигнали за проблеми с инструмента.",
    heading: "Контакт",
  },
  {
    path: "/poveritelnost",
    title: "Поверителност и бисквитки — FairOdds",
    description: "Прочетете как FairOdds съхранява данните локално в браузъра и какви технологии използва за работата на инструмента.",
    heading: "Поверителност",
  },
];

export const NOT_FOUND_SEO: RouteSeo = {
  path: "*",
  title: "Страницата не е намерена — FairOdds",
  description: "Тази страница не съществува. Върнете се към FairOdds и изберете инструмент за анализ на коефициенти.",
  heading: "Страницата не е намерена",
};

export const toolRoutes = ROUTES.slice(0, 7);
