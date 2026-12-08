/**
 * i18n.ts — преводи BG/EN и useLanguage hook.
 *
 * Стратегия: плосък key→string речник за всеки език. Прост useState hook
 * запазва избора в localStorage. Не е необходимо тежка зависимост като
 * react-intl или i18next — за този мащаб е достатъчно.
 */

export type Lang = "bg" | "en";

const STORAGE_KEY_LANG = "fairodds.lang";

export const LANGS: { id: Lang; label: string }[] = [
  { id: "bg", label: "БГ" },
  { id: "en", label: "EN" },
];

type Dict = Record<string, string>;

const BG: Dict = {
  // App
  "app.badge.tool": "Инструмент за залагащи",
  "app.aria_toggle_lang": "Смяна на езика",
  "app.aria_toggle_theme": "Смяна на тема",
  "app.aria_lang_bg": "Български",
  "app.aria_lang_en": "English",
  "app.aria_theme_light": "Светла тема",
  "app.aria_theme_dark": "Тъмна тема",
  "app.subtitle":
    "Виж вероятностите, които букмейкърът залага в коефициентите си. Премахни маржа му и разбери как той всъщност оценява всяка среща — преди да заложиш.",
  "app.share": "Сподели линк",
  "app.share.copied": "Линкът е в клипборда",
  "app.copy": "Копирай",
  "app.clear": "Изчисти",
  "app.shared_link": "Споделен линк",

  // Tabs
  "tab.calculator": "Калкулатор за марж",
  "tab.value": "Търсач на стойност",
  "tab.compare": "Сравнение на книги",
  "tab.accumulator": "Комбиниран залог",

  // Common
  "common.outcome": "Изход",
  "common.odds": "Коефициент",
  "common.amount": "Сума",
  "common.stake": "Залог",
  "common.bankroll": "Банка",
  "common.currency": "€",
  "common.add": "Добави",
  "common.remove": "Премахни",
  "common.method": "Метод",
  "common.export_csv": "Експорт CSV",
  "common.print": "Print/PDF",
  "common.no_data": "Няма данни за анализ.",
  "common.enter_odds": "Въведи валидни коефициенти за всички изходи, за да видиш анализа.",

  // Calculator tab
  "calc.title": "Въведи коефициентите",
  "calc.subtitle":
    "Всички възможни изходи и техните коефициенти. Приемат се и точка, и запетая (1.90 = 1,90).",
  "calc.active_book": "Коя книга редактираш",
  "calc.book": "Книга",
  "calc.book_no_name": "Без име",
  "calc.commission": "Комисия на обмена (%)",
  "calc.errors_count": "полета с грешка. Поправи ги, за да видиш анализа — невалидните стойности не се отхвърлят тихо.",
  "calc.there_are": "Има",
  "calc.there_are_plural": "Имат",
  "calc.margin_title": "Марж на букмейкъра",
  "calc.commission_label": "комисионна",
  "calc.implied_sum": "Сума на вероятностите",
  "calc.margin_low": "Нисък марж — добре",
  "calc.margin_medium": "Среден марж",
  "calc.margin_high": "Висок марж",
  "calc.fair_title": "Справедливи коефициенти",
  "calc.fair_subtitle": "Оценката на букмейкъра без неговия марж — не „истинска вероятност“.",
  "calc.fair_prob": "оценка без марж",
  "calc.net": "нетно",
  "calc.three_methods_title": "Трите метода",
  "calc.three_methods_subtitle": "Няма един „правилен“ начин — виж разликата преди да решиш.",
  "calc.spread_warning_big":
    "Това е значимо — избери метода, който е най-близък до допусканията ти, и не преценявай разлики под 1 п.п. като сигнал.",
  "calc.spread_warning_small":
    "Разликата е под 1 п.п. — практически не влияе на решението.",
  "calc.methods_diverge_at": "Методите се разминават с до",
  "calc.at_outcome": "при",
  "calc.points_pp": "п.п.",

  // Value tab
  "value.title": "Твоята оценка спрямо пазара",
  "value.subtitle":
    "Въведи вероятността, която даваш на всеки изход. Инструментът я сравнява с no-vig оценката на букмейкъра и с консенсуса между книгите.",
  "value.user_prob": "Твоята оценка (%)",
  "value.market": "Пазар (без марж)",
  "value.consensus": "Консенсус",
  "value.edge": "Edge",
  "value.ev_unit": "EV/единица",
  "value.kelly": "Kelly",
  "value.kelly_stake": "препоръчителен залог",
  "value.has_value": "Има стойност",
  "value.no_value": "Няма стойност",
  "value.any_value": "Има поне един изход с положителна стойност — сравни с най-добрата цена от другите книги.",
  "value.no_value_yet": "Въведи своите оценки, за да видиш дали имаш edge спрямо пазара.",
  "value.your_estimate": "Твоята оценка",
  "value.asian_title": "Симулатор на азиатски линии",
  "value.asian_diff": "Разлика (diff)",
  "value.asian_line": "Линия",
  "value.asian_settle": "Изплащане",
  "value.profit": "Печалба",
  "value.returned": "Върнато обратно",
  "value.no_value_short": "не се залага",
  "value.break_even": "Break-even",
  "value.expected": "Очаквано",

  // Compare tab
  "compare.title": "Сравнение на книгите",
  "compare.subtitle":
    "Въведи коефициентите на всеки букмейкър за едни и същи изходи. Инструментът премахва маржа на всяка книга поотделно и показва колко се разминават.",
  "compare.add_book": "Добави книга",
  "compare.best_price": "Най-добра цена",
  "compare.book": "Книга",
  "compare.deviation": "Отклонение",
  "compare.consensus": "Консенсус",
  "compare.margin": "Марж",
  "compare.skipped": "Пропуснати книги",
  "compare.no_skipped": "Няма пропуснати книги.",
  "compare.summary": "Сводка",

  // Accumulator tab
  "acc.title": "Комбиниран залог (Accumulator)",
  "acc.subtitle":
    "Въведи отделните селекции. Калкулаторът смята общия коефициент, вероятността всички да спечелят и потенциалната печалба.",
  "acc.leg": "Селекция",
  "acc.selection_name": "Име на селекцията",
  "acc.total_odds": "Общ коефициент",
  "acc.implied_prob": "Вероятност за успех",
  "acc.potential_return": "Потенциална печалба",
  "acc.profit": "Нетна печалба",
  "acc.add_leg": "Добави селекция",
  "acc.each_way": "Each-way (двойна шанс)",
  "acc.each_way_fraction": "Дял от коефициента",
  "acc.each_way_places": "Места за плащане",
  "acc.combined_implied": "Сбор вероятности",
  "acc.combined_fair": "Сбор твои оценки",
  "acc.no_legs": "Добави поне 2 селекции, за да видиш изчисленията.",
  "acc.ev_per_unit": "EV/единица",

  // Footer
  "footer.tagline": "FairOdds · Инструмент за анализ на коефициенти. Залагайте отговорно.",
  "footer.disclaimer":
    "Инструментът не прави залози и не дава инвестиционна препоръка. Решението и отговорността остават изцяло твои.",
  "footer.how_works": "Как работи?",
  "footer.how_1":
    "Букмейкърите вграждат маржа (комисионната си) в коефициентите. Ако сумираш имплицитните вероятности на всички изходи, ще получиш над 100% — разликата е печалбата на букмейкъра.",
  "footer.how_2":
    "Калкулаторът премахва този марж и показва справедливите коефициенти — това е пазарна оценка, изведена от коефициентите след премахване на изчисления марж. Тя не е „истинска вероятност“: е модел на пазара, срещу който можеш да сравниш своята собствена оценка.",
  "footer.how_3":
    "Има три начина да се премахне маржът — мултипликативен, power и Shin. При фаворит разликата между тях може да достигне 3–4 процентни пункта, затова винаги се показват и трите.",
  "footer.how_4":
    "Стойност има само ако ти и пазарът се разминавате. Затова сравнението между книгите е по-полезно от абсолютната „правилна“ вероятност — търси изход, при който най-добрата цена е изцяло над консенсуса.",

  // Presets
  "preset.1x2": "1X2 (футбол)",
  "preset.double_chance": "Двойна победа (2 изхода)",
  "preset.tennis": "Тенис (2 изхода)",
  "preset.asian_handicap": "Азиатски хендикап",
  "preset.ou25": "Over/Under 2.5 голове",
  "preset.btts": "И двете отбора да отбележат",
  "preset.strong_favorite": "Силен фаворит (1.35/4.20/8.50)",

  // Баскетбол пресети
  "preset.basketball_ml": "Баскетбол: Победител",
  "preset.basketball_spread": "Баскетбол: Спред (-5.5)",
  "preset.basketball_total": "Баскетбол: Тотал 185.5",

  // Тенис пресети (допълнителни)
  "preset.tennis_set": "Тенис: Победител в сет",
  "preset.tennis_games": "Тенис: Геймове O/U 22.5",

  // Хандбал пресети
  "preset.handball_ml": "Хандбал: Победител",
  "preset.handball_hcp": "Хандбал: Хандикап (-3.5)",
  "preset.handball_total": "Хандбал: Тотал 55.5",

  // Outcome names
  "outcome.home": "Домакин",
  "outcome.draw": "Равен",
  "outcome.away": "Гост",
  "outcome.home_or_draw": "Домакин или равен",
  "outcome.player1": "Играч 1",
  "outcome.player2": "Играч 2",
  "outcome.over": "Над",
  "outcome.under": "Под",
  "outcome.yes": "Да",
  "outcome.no": "Не",

  // === Нови стрингове за отчета от разделите 3-16 ===

  // 3. Ясен EV резултатен блок
  "ev.positive_title": "ПОТЕНЦИАЛНА СТОЙНОСТ",
  "ev.negative_title": "НЯМА ПОЛОЖИТЕЛНО ПРЕДИМСТВО",
  "ev.weak_title": "НЕУБЕДИТЕЛНА РАЗЛИКА",
  "ev.no_data_title": "ЛИПСВАТ ДАННИ",
  "ev.best_odds": "Най-добър коефициент",
  "ev.your_prob": "Ваша вероятност",
  "ev.market_prob": "Пазарна no-vig вероятност",
  "ev.implied_prob": "Имплицитна вероятност",
  "ev.diff_pp": "Разлика",
  "ev.break_even": "Break-even вероятност",
  "ev.kelly_fraction_label": "от банката",
  "ev.positive_text": "Въведената вероятност е над пазарната оценка — това е потенциален edge. Провери го срещу най-добрата цена от другите книги.",
  "ev.negative_text": "Въведената вероятност е под пазарната оценка. По този коефициент няма математическо предимство.",
  "ev.weak_text": "Разликата е под 1 процентен пункт — прекалено малка, за да бъде сигнал. Не се залага само на такъв edge.",
  "ev.no_data_text": "Въведи валидни коефициенти и твоята оценка, за да видиш EV блока.",

  // 4. Дефиниции
  "def.break_even": "Break-even probability е минималната вероятност, необходима за коефицента да няма отрицателна очаквана стойност.",
  "def.ev": "EV е очакваната стойност при въведената вероятност. Положителното EV не е гаранция за печалба от конкретния залог.",
  "def.novig": "No-vig вероятност е пазарна оценка след премахване на изчисления марж. Това не е обективна или „истинска“ вероятност.",
  "def.fair_odds": "Коефициент без изчисления марж — изведен от съответната no-vig вероятност.",
  "def.implied": "Имплицитната вероятност е 1 / коефициент — това, което букмейкърът залага в цената, включително маржа.",

  // 5. Kelly
  "kelly.tooltip": "Kelly е модел за размера на залога, а не прогноза за изхода. Ако въведената вероятност е неправилна, препоръчителният размер също ще бъде неправилен.",
  "kelly.warning": "Въведената вероятност е субективна. Използвайте консервативен дял от Kelly (1/4 или 1/2).",
  "kelly.negative_warning": "При отрицателно EV не се залага — Kelly връща 0.",
  "kelly.full_warning": "Пълният Kelly е чувствителен към грешки в оценката. Препоръчваме 1/4 Kelly по подразбиране.",
  "kelly.fraction.full": "Пълен",
  "kelly.fraction.half": "Половин",
  "kelly.fraction.quarter": "Четвърт",
  "kelly.fraction_label": "Дял от пълния Kelly",

  // 6. Проверка на вероятностите
  "prob.sum_over": "Въведените вероятности са общо",
  "prob.normalize_btn": "Нормализирай до 100%",
  "prob.normalized_msg": "Нормализирах вероятностите до 100%.",
  "prob.sum_ok": "Сумата на вероятностите е 100%.",
  "prob.empty_msg": "Въведи вероятности за всички изходи, за да провериш сумата.",

  // 7. Калкулатор за марж — допълнения
  "calc.event_name": "Име на събитието",
  "calc.event_placeholder": "напр. Реал Мадрид — Барселона",
  "calc.bookmaker": "Букмейкър",
  "calc.bookmaker_placeholder": "напр. Bet365, William Hill",
  "calc.margin_visual": "Визуализация на маржа",
  "calc.implied_total": "Обща имплицитна вероятност",
  "calc.calc_margin": "Изчислен марж",
  "calc.error_odds_low": "коефициентът трябва да е по-голям от 1.00",
  "calc.copy_result": "Копирай резултата",
  "calc.copied": "Резултатът е копиран",
  "calc.enter_probs_directly": "Директно въвеждане на вероятности",

  // 8. Сравнение на книги
  "compare.bookmaker": "Букмейкър",
  "compare.bookmaker_default_prefix": "Букмейкър",
  "compare.add_bookmaker": "Добави букмейкър",
  "compare.sort_by_best": "Сортирай по най-добър коефициент",
  "compare.copy_comparison": "Копирай сравнението",
  "compare.consensus_warning": "Консенсусът между две книги не е независима прогноза. Ако книгите използват сходни пазарни източници, грешката може да бъде обща.",
  "compare.time_label": "Час на коефициентите",
  "compare.time_placeholder": "напр. 19:30",
  "compare.diff_vs_consensus": "Разлика спрямо консенсуса",
  "compare.mark_best": "Най-добра цена",
  "compare.missing_warning": "Липсва коефициент за един от изходите.",

  // 11. Сподели линк
  "share.success": "Линкът е копиран.",
  "share.failure": "Копирането не бе възможно. Копирайте линка ръчно.",
  "share.description": "Сподели въведените коефициенти и настройки чрез линк.",
  "share.includes": "Линкът съдържа: режим, коефициенти, имена, метод, банка, дял Kelly, твоите вероятности и сравнението.",

  // 13. Мобилен изглед
  "mobile.view_as_cards": "Карти",
  "mobile.view_as_table": "Таблица",

  // 15. FAQ
  "faq.title": "Често задавани въпроси",
  "faq.q1": "Какво е маржът на букмейкъра?",
  "faq.a1": "Маржът е разликата между сумата на имплицитните вероятности и 100%. Той е вграден в коефициентите и представлява математическото предимство на пазара.",
  "faq.q2": "Какво означава no-vig вероятност?",
  "faq.a2": "Това е оценка на вероятността след премахване на изчисления марж. Тя не е гарантирана истинска вероятност — е модел на пазара.",
  "faq.q3": "Какво е EV?",
  "faq.a3": "EV е очакваната стойност при въведена лична вероятност. Положителното EV не означава, че конкретният залог непременно ще спечели.",
  "faq.q4": "Какво е Kelly?",
  "faq.a4": "Kelly е математически модел за размера на залога спрямо банката. При грешна лична оценка на вероятността резултатът на Kelly също може да бъде неправилен.",
  "faq.q5": "Защо различните методи дават различни резултати?",
  "faq.a5": "Методите разпределят маржа по различен начин. Това е причината да се показват няколко метода, а не само един резултат.",
  "faq.q6": "Мога ли да използвам инструмента като прогноза?",
  "faq.a6": "FairOdds не предсказва резултати. Той сравнява въведени коефициенти и вероятности. Качеството на анализа зависи от качеството на въведената лична оценка.",

  // 16. Отговорно залагане
  "resp.title": "Отговорно залагане",
  "resp.text": "Не увеличавайте залозите, за да компенсирате загуби. Kelly е математически модел, а не гаранция за печалба. Използвайте само средства, които можете да си позволите да загубите. Ако залагането създава проблеми, потърсете помощ от организации като begambleaware.org или националната гореща линия.",
  "resp.help_link": "Помощ за проблемно залагане",

  // 9. По-прецизен Shin текст (в odds.ts hints + tooltips)
  "method.shin.hint_v2": "Shin е един от подходите за премахване на маржа, предназначен да отчете различно разпределение на маржа при пазари с три изхода.",
  "method.tooltip.general": "Методът променя начина, по който се разпределя маржът. Вижте разликите между методите, вместо да приемате един от тях като абсолютна истина.",

  // 12. Начален избор
  "start.title": "Какво искаш да направиш?",
  "start.subtitle": "Избери режим според задачата си. Можеш да сменяш режима по всяко време.",
  "start.option_calc": "Премахни маржа",
  "start.option_calc_desc": "Виж справедливите коефициенти без комисионната на букмейкъра.",
  "start.option_value": "Провери стойност",
  "start.option_value_desc": "Сравни твоята оценка с пазара — имаш ли edge?",
  "start.option_compare": "Сравни букмейкъри",
  "start.option_compare_desc": "Виж коя книга предлага най-добра цена за всеки изход.",
  "start.option_acc": "Комбинирай залог",
  "start.option_acc_desc": "Сметни общия коефициент и потенциалната печалба на accumulator.",

  // === v1.2 нови стрингове ===

  // Арбитраж (surebets)
  "arb.title": "Арбитражна възможност (Surebet)",
  "arb.detected": "Открита е арбитражна възможност!",
  "arb.none": "Няма открита арбитражна възможност.",
  "arb.profit_per_100": "Печалба на 100 € залог",
  "arb.stake_distribution": "Разпределение на залога",
  "arb.total_stake": "Общ залог",
  "arb.total_return": "Гарантирана възвръщаемост",
  "arb.guaranteed_profit": "Гарантирана печалба",
  "arb.explanation": "Арбитраж възниква, когато сборът от най-добрите коефициенти за всички изходи (1/когато) е под 1.0. Залагайки правилно на всеки изход, печелиш независимо от резултата.",
  "arb.warning": "Арбитражните ситуации са редки и обикновено изискват акаунти в множество букмейкъри. Провери лимитите и таксите за теглене преди залагане.",

  // Margin visualization bar
  "calc.margin_bar_label": "Размер на маржа",
  "calc.margin_low_zone": "Нисък (< 5%)",
  "calc.margin_medium_zone": "Среден (5-8%)",
  "calc.margin_high_zone": "Висок (> 8%)",

  // Notes
  "notes.label": "Бележка към анализа",
  "notes.placeholder": "Добави бележка (напр. 'Шампионска лига финал, форма на отборите')...",

  // JSON export
  "common.export_json": "Експорт JSON",
  "common.copied_to_clipboard": "Копирано в клипборда",

  // Sort
  "compare.sort_button": "Сортирай по най-добър",

  // Mobile compare view toggle
  "compare.view_toggle": "Изглед",

  // === deploy-2 фикс: пълен превод + нови функции ===

  // Generic invalid
  "common.invalid": "невалиден",
  "common.selection": "Селекция",
  "common.outcome_n_pattern": "Изход", // prefix за "Изход N"
  "common.book_n_pattern": "Книга", // prefix за "Книга N"
  "common.bookmaker_n_pattern": "Букмейкър", // prefix за "Букмейкър N"

  // Accumulator специфични (fix 4.1, 4.4, 4.5)
  "acc.enter_provs_for_ev": "Въведи своите оценки за вероятностите на всички селекции, за да видиш EV.",
  "acc.warning_independence": "Изчислената вероятност на комбинирания залог предполага независимост между селекциите. При свързани пазари (напр. победа на отбор и над определен брой точки за същия отбор) реалната вероятност може да бъде различна.",
  "acc.total_payout": "Общо изплащане",
  "acc.total_payout_desc": "Включва първоначалния залог.",
  "acc.net_profit_desc": "Общо изплащане минус залога.",

  // Minimum EV threshold (fix 4.3)
  "ev.threshold_label": "Минимално EV за сигнал",
  "ev.threshold_help": "Под този праг EV блокът показва „неубедителна разлика“.",

  // Better Shin wording (fix раздел 8)
  "footer.how_2_v2": "Калкулаторът премахва този марж и показва справедливите коефициенти — това е пазарна оценка, изведена от коефициентите след премахване на изчисления марж. Тя не е „истинска вероятност“: е модел на пазара, срещу който можеш да сравниш своята собствена оценка.",
  "method.shin.hint_v3": "Shin е пазарна оценка, изведена от коефициентите след премахване на изчисления марж. Не е универсално най-точен без емпирична проверка върху конкретни пазари.",

  // === v2.0: История на изчисленията ===
  "history.title": "История на анализите",
  "history.button": "История",
  "history.save": "Запази анализа",
  "history.saved": "Анализът е запазен",
  "history.empty": "Все още няма запазени анализи. Натисни „Запази анализа“ в който и да е таб, за да съхраниш текущото състояние.",
  "history.clear_all": "Изтрий историята",
  "history.clear_confirm": "Сигурни ли сте, че искате да изтриете всички запазени анализи? Това действие не може да бъде отменено.",
  "history.clear_done": "Историята е изтрита",
  "history.load": "Зареди",
  "history.delete": "Изтрий",
  "history.delete_confirm": "Изтрий този анализ?",
  "history.close": "Затвори",
  "history.event": "Събитие",
  "history.no_event": "(без име)",
  "history.mode": "Режим",
  "history.date": "Дата",
  "history.metrics": "Метрики",
  "history.actions": "Действия",
  "history.max_reached": "Достигнат е максимум 50 записа. Най-старите ще се премахват автоматично.",
  "history.notes_label": "Бележка",
  "history.loaded": "Анализът е зареден",

  // === v2.0: Bet Tracker (проследяване на залози) ===
  "bet.tab": "Проследяване",
  "bet.title": "Проследяване на залози",
  "bet.subtitle": "Записвай своите залози, маркирай резултатите и виж ROI, yield и win rate.",
  "bet.add": "Добави залог",
  "bet.empty": "Все още няма записани залози. Добави първия си залог, за да започнеш да следиш статистиката си.",
  "bet.date": "Дата",
  "bet.event": "Събитие",
  "bet.sport": "Спорт",
  "bet.market": "Пазар",
  "bet.selection": "Селекция",
  "bet.odds": "Коефициент",
  "bet.stake": "Залог (€)",
  "bet.status": "Статус",
  "bet.returned": "Върнато",
  "bet.profit": "Печалба",
  "bet.notes": "Бележка",
  "bet.bookmaker": "Букмейкър",
  "bet.actions": "Действия",
  "bet.save": "Запази",
  "bet.cancel": "Отказ",
  "bet.delete": "Изтрий",
  "bet.delete_confirm": "Изтрий този залог?",
  "bet.clear_all": "Изтрий всички",
  "bet.clear_confirm": "Сигурни ли сте, че искате да изтриете всички залози? Това действие не може да бъде отменено.",
  "bet.clear_done": "Залозите са изтрити",

  // Статуси
  "bet.status.pending": "Чакащ",
  "bet.status.won": "Печалба",
  "bet.status.lost": "Загуба",
  "bet.void_count_label": "Отменени",

  // === Нови стрингове за редакция + EV + импорт/експорт + филтри ===
  "bet.edit": "Редактирай",
  "bet.edit_bet": "Редакция на залог",
  "bet.update": "Обнови",
  "bet.my_probability": "Лична вероятност (%)",
  "bet.my_probability_placeholder": "напр. 55",
  "bet.ev_label": "EV",
  "bet.avg_ev": "Среден EV",
  "bet.mean_profit": "Средно на залог",
  "bet.avg_stake": "Среден залог",
  "bet.yield_pct": "Yield",
  "bet.filter_status": "Статус",
  "bet.filter_sport": "Спорт",
  "bet.filter_bookmaker": "Букмейкър",
  "bet.filter_all": "Всички",
  "bet.export_json": "Експорт JSON",
  "bet.import_json": "Импорт JSON",
  "bet.import_json_success": "Импортирани {n} записа",
  "bet.import_json_error": "Грешка при импорт: невалиден JSON файл",
  "bet.no_ev": "—",

  // === Модел прогноза (Поасонов модел) ===
  "poisson.tab": "Модел прогноза",
  "poisson.title": "Поасонов модел за футбол",
  "poisson.subtitle": "Въведи средните голове на отборите и лигата. Моделът пресмята вероятности за всички пазари и точни резултати.",
  "poisson.home_scored": "Вкарани у дома",
  "poisson.home_conceded": "Допуснати у дома",
  "poisson.away_scored": "Вкарани като гост",
  "poisson.away_conceded": "Допуснати като гост",
  "poisson.league_avg_home": "Средно голове в лигата (дом)",
  "poisson.league_avg_away": "Средно голове в лигата (гост)",
  "poisson.home_advantage": "Корекция за домакинство",
  "poisson.league_presets": "Бърз избор",
  "poisson.league_bulgaria": "България (1.35/1.10)",
  "poisson.league_england": "Англия (1.55/1.20)",
  "poisson.league_spain": "Испания (1.45/1.15)",
  "poisson.league_italy": "Италия (1.30/1.10)",
  "poisson.league_germany": "Германия (1.60/1.25)",
  "poisson.strengths": "Сили на отборите",
  "poisson.home_attack": "Атака домакин",
  "poisson.home_defense": "Защита домакин",
  "poisson.away_attack": "Атака гост",
  "poisson.away_defense": "Защита гост",
  "poisson.expected_goals": "Очаквани голове",
  "poisson.lambda_home": "λ домакин",
  "poisson.lambda_away": "λ гост",
  "poisson.score_matrix": "Матрица на точни резултати",
  "poisson.probabilities": "Вероятности и fair коефициенти",
  "poisson.market_odds": "Коефициент",
  "poisson.ev": "EV",
  "poisson.add_to_tracker": "Добави в дневника",
  "poisson.added_to_tracker": "Добавено в дневника",
  "poisson.market_home": "1 (Домакин)",
  "poisson.market_draw": "X (Равен)",
  "poisson.market_away": "2 (Гост)",
  "poisson.market_over15": "Над 1.5",
  "poisson.market_under15": "Под 1.5",
  "poisson.market_over25": "Над 2.5",
  "poisson.market_under25": "Под 2.5",
  "poisson.market_over35": "Над 3.5",
  "poisson.market_under35": "Под 3.5",
  "poisson.market_btts_yes": "BTTS: Да",
  "poisson.market_btts_no": "BTTS: Не",
  "poisson.top_scores": "Топ 5 най-вероятни резултата",
  "poisson.score": "Резултат",
  "poisson.probability": "Вероятност",
  "poisson.fair_odds": "Fair коеф.",
  "poisson.warning": "Моделът е опростен и не отчита контузии, мотивация, състав и форма. Вероятностите са оценка, не гаранция. 18+",
  "poisson.no_data": "Въведи средните голове, за да видиш прогнозата.",
  "poisson.compute": "Пресметни",

  // Спортове
  "bet.sport.football": "Футбол",
  "bet.sport.basketball": "Баскетбол",
  "bet.sport.tennis": "Тенис",
  "bet.sport.handball": "Хандбал",
  "bet.sport.volleyball": "Волейбол",
  "bet.sport.esports": "ESports",
  "bet.sport.horse": "Конни",
  "bet.sport.other": "Друг",

  // Dashboard
  "bet.dashboard": "Статистика",
  "bet.total_bets": "Общо залози",
  "bet.settled": "Settled",
  "bet.pending_count": "Чакащи",
  "bet.won_count": "Печеливши",
  "bet.lost_count": "Загубени",
  "bet.total_staked": "Общо заложено",
  "bet.total_returned": "Общо върнато",
  "bet.profit_loss": "Печалба/Загуба",
  "bet.roi": "ROI",
  "bet.win_rate": "Win rate",
  "bet.avg_odds": "Среден коефициент",
  "bet.yield": "Yield/залог",
  "bet.no_settled": "Все още няма settle-нати залози. Маркирай резултатите, за да видиш статистиката.",

  // CSV Import
  "common.import_csv": "Импортирай коефициенти от CSV файл",
  "common.import_csv_btn": "Импортирай CSV",
  "common.import_csv_help": "Формат: Изход,Коефициент (напр. Домакин,2.10)",

  // CLV Tracking (Closing Line Value)
  "bet.closing_odds": "Затварящ коефициент",
  "bet.closing_odds_placeholder": "коефициент при затваряне на пазара",
  "bet.clv": "CLV",
  "bet.clv_desc": "Closing Line Value — сравнение между твоя коефициент и затварящия. Положително CLV = по-добра цена от пазара при затваряне.",
  "bet.avg_clv": "Среден CLV",
  "bet.positive_clv_rate": "% положителен CLV",
};

const EN: Dict = {
  // App
  "app.badge.tool": "Bettor's tool",
  "app.aria_toggle_lang": "Toggle language",
  "app.aria_toggle_theme": "Toggle theme",
  "app.aria_lang_bg": "Bulgarian",
  "app.aria_lang_en": "English",
  "app.aria_theme_light": "Light theme",
  "app.aria_theme_dark": "Dark theme",
  "app.subtitle":
    "See the probabilities the bookmaker bakes into their odds. Strip their margin and learn how they actually price each event — before you bet.",
  "app.share": "Share link",
  "app.share.copied": "Link copied to clipboard",
  "app.copy": "Copy",
  "app.clear": "Reset",
  "app.shared_link": "Shared link",

  // Tabs
  "tab.calculator": "Margin Calculator",
  "tab.value": "Value Finder",
  "tab.compare": "Book Comparison",
  "tab.accumulator": "Accumulator",

  // Common
  "common.outcome": "Outcome",
  "common.odds": "Odds",
  "common.amount": "Amount",
  "common.stake": "Stake",
  "common.bankroll": "Bankroll",
  "common.currency": "€",
  "common.add": "Add",
  "common.remove": "Remove",
  "common.method": "Method",
  "common.export_csv": "Export CSV",
  "common.print": "Print/PDF",
  "common.no_data": "No data to analyze yet.",
  "common.enter_odds": "Enter valid odds for all outcomes to see the analysis.",

  // Calculator tab
  "calc.title": "Enter the odds",
  "calc.subtitle":
    "All possible outcomes and their odds. Both dot and comma are accepted (1.90 = 1,90).",
  "calc.active_book": "Which book are you editing",
  "calc.book": "Book",
  "calc.book_no_name": "Untitled",
  "calc.commission": "Exchange commission (%)",
  "calc.errors_count": "fields with errors. Fix them to see the analysis — invalid values are not silently dropped.",
  "calc.there_are": "There is",
  "calc.there_are_plural": "There are",
  "calc.margin_title": "Bookmaker margin",
  "calc.commission_label": "commission",
  "calc.implied_sum": "Sum of probabilities",
  "calc.margin_low": "Low margin — good",
  "calc.margin_medium": "Medium margin",
  "calc.margin_high": "High margin",
  "calc.fair_title": "Fair odds",
  "calc.fair_subtitle":
    "The bookmaker's estimate without their margin — not a \"true probability\".",
  "calc.fair_prob": "no-margin estimate",
  "calc.net": "net",
  "calc.three_methods_title": "Three methods",
  "calc.three_methods_subtitle":
    "No single \"right\" way — see the difference before deciding.",
  "calc.spread_warning_big":
    "This is meaningful — pick the method closest to your assumptions, and don't treat sub-1 pp differences as a signal.",
  "calc.spread_warning_small":
    "Spread is under 1 pp — practically doesn't affect the decision.",
  "calc.methods_diverge_at": "Methods diverge by up to",
  "calc.at_outcome": "at",
  "calc.points_pp": "pp",

  // Value tab
  "value.title": "Your estimate vs. the market",
  "value.subtitle":
    "Enter the probability you assign to each outcome. The tool compares it to the bookmaker's no-vig estimate and to the consensus across books.",
  "value.user_prob": "Your estimate (%)",
  "value.market": "Market (no margin)",
  "value.consensus": "Consensus",
  "value.edge": "Edge",
  "value.ev_unit": "EV/unit",
  "value.kelly": "Kelly",
  "value.kelly_stake": "suggested stake",
  "value.has_value": "Has value",
  "value.no_value": "No value",
  "value.any_value":
    "At least one outcome has positive value — compare with the best price from other books.",
  "value.no_value_yet": "Enter your estimates to see whether you have an edge vs. the market.",
  "value.your_estimate": "Your estimate",
  "value.asian_title": "Asian line simulator",
  "value.asian_diff": "Difference (diff)",
  "value.asian_line": "Line",
  "value.asian_settle": "Settlement",
  "value.profit": "Profit",
  "value.returned": "Returned",
  "value.no_value_short": "no bet",
  "value.break_even": "Break-even",
  "value.expected": "Expected",

  // Compare tab
  "compare.title": "Compare books",
  "compare.subtitle":
    "Enter each bookmaker's odds for the same outcomes. The tool removes each book's margin separately and shows how they disagree.",
  "compare.add_book": "Add book",
  "compare.best_price": "Best price",
  "compare.book": "Book",
  "compare.deviation": "Deviation",
  "compare.consensus": "Consensus",
  "compare.margin": "Margin",
  "compare.skipped": "Skipped books",
  "compare.no_skipped": "No skipped books.",
  "compare.summary": "Summary",

  // Accumulator tab
  "acc.title": "Accumulator (parlay)",
  "acc.subtitle":
    "Enter each leg. The calculator computes the combined odds, the probability all legs win, and the potential return.",
  "acc.leg": "Leg",
  "acc.selection_name": "Selection name",
  "acc.total_odds": "Total odds",
  "acc.implied_prob": "Win probability",
  "acc.potential_return": "Potential return",
  "acc.profit": "Net profit",
  "acc.add_leg": "Add leg",
  "acc.each_way": "Each-way",
  "acc.each_way_fraction": "Fraction of odds",
  "acc.each_way_places": "Places paid",
  "acc.combined_implied": "Implied sum",
  "acc.combined_fair": "Your-estimate sum",
  "acc.no_legs": "Add at least 2 legs to see calculations.",
  "acc.ev_per_unit": "EV/unit",

  // Footer
  "footer.tagline":
    "FairOdds · Odds analysis tool. Please gamble responsibly.",
  "footer.disclaimer":
    "This tool does not place bets and is not investment advice. The decision and responsibility are entirely yours.",
  "footer.how_works": "How does it work?",
  "footer.how_1":
    "Bookmakers bake a margin (their commission) into the odds. If you sum the implied probabilities of all outcomes you get over 100% — the difference is the bookmaker's profit.",
  "footer.how_2":
    "The calculator strips that margin and shows fair odds — the bookmaker's estimate of each event without the margin. This is not a \"true probability\": it's a market model you can compare your own estimate against.",
  "footer.how_3":
    "There are three ways to remove the margin — multiplicative, power and Shin. For a favorite the difference can reach 3–4 percentage points, so all three are always shown.",
  "footer.how_4":
    "Value exists only when you and the market disagree. That's why comparing books is more useful than the absolute \"right\" probability — look for an outcome where the best price is entirely above the consensus.",

  // Presets
  "preset.1x2": "1X2 (football)",
  "preset.double_chance": "Double chance (2 outcomes)",
  "preset.tennis": "Tennis (2 outcomes)",
  "preset.asian_handicap": "Asian handicap",
  "preset.ou25": "Over/Under 2.5 goals",
  "preset.btts": "Both teams to score",
  "preset.strong_favorite": "Strong favorite (1.35/4.20/8.50)",

  // Basketball presets
  "preset.basketball_ml": "Basketball: Moneyline",
  "preset.basketball_spread": "Basketball: Spread (-5.5)",
  "preset.basketball_total": "Basketball: Total 185.5",

  // Tennis presets (additional)
  "preset.tennis_set": "Tennis: Set winner",
  "preset.tennis_games": "Tennis: Games O/U 22.5",

  // Handball presets
  "preset.handball_ml": "Handball: Winner",
  "preset.handball_hcp": "Handball: Handicap (-3.5)",
  "preset.handball_total": "Handball: Total 55.5",

  // Outcome names
  "outcome.home": "Home",
  "outcome.draw": "Draw",
  "outcome.away": "Away",
  "outcome.home_or_draw": "Home or draw",
  "outcome.player1": "Player 1",
  "outcome.player2": "Player 2",
  "outcome.over": "Over",
  "outcome.under": "Under",
  "outcome.yes": "Yes",
  "outcome.no": "No",

  // === New strings for report sections 3-16 ===

  // 3. Clear EV result block
  "ev.positive_title": "POTENTIAL VALUE",
  "ev.negative_title": "NO POSITIVE EDGE",
  "ev.weak_title": "WEAK DIFFERENCE",
  "ev.no_data_title": "MISSING DATA",
  "ev.best_odds": "Best odds",
  "ev.your_prob": "Your probability",
  "ev.market_prob": "Market no-vig probability",
  "ev.implied_prob": "Implied probability",
  "ev.diff_pp": "Difference",
  "ev.break_even": "Break-even probability",
  "ev.kelly_fraction_label": "of bankroll",
  "ev.positive_text": "Your estimate is above the market — this is a potential edge. Cross-check against the best price from other books.",
  "ev.negative_text": "Your estimate is below the market. No mathematical edge at this price.",
  "ev.weak_text": "Difference is below 1 percentage point — too small to be a signal. Don't bet solely on such edge.",
  "ev.no_data_text": "Enter valid odds and your estimate to see the EV block.",

  // 4. Definitions
  "def.break_even": "Break-even probability is the minimum probability required for the odds to have non-negative expected value.",
  "def.ev": "EV is the expected value given your input probability. Positive EV is not a guarantee of winning the specific bet.",
  "def.novig": "No-vig probability is a market estimate after removing the computed margin. It is not an objective or \"true\" probability.",
  "def.fair_odds": "Odds without the computed margin — derived from the corresponding no-vig probability.",
  "def.implied": "Implied probability is 1 / odds — what the bookmaker prices into the bet, including margin.",

  // 5. Kelly
  "kelly.tooltip": "Kelly is a staking model, not a prediction of the outcome. If your input probability is wrong, the suggested stake will also be wrong.",
  "kelly.warning": "Your probability is subjective. Use a conservative Kelly fraction (1/4 or 1/2).",
  "kelly.negative_warning": "At negative EV no bet is placed — Kelly returns 0.",
  "kelly.full_warning": "Full Kelly is sensitive to estimation errors. We recommend 1/4 Kelly by default.",
  "kelly.fraction.full": "Full",
  "kelly.fraction.half": "Half",
  "kelly.fraction.quarter": "Quarter",
  "kelly.fraction_label": "Fraction of full Kelly",

  // 6. Probability validation
  "prob.sum_over": "Your probabilities sum to",
  "prob.normalize_btn": "Normalize to 100%",
  "prob.normalized_msg": "Normalized probabilities to 100%.",
  "prob.sum_ok": "Probabilities sum to 100%.",
  "prob.empty_msg": "Enter probabilities for all outcomes to check the sum.",

  // 7. Margin calculator additions
  "calc.event_name": "Event name",
  "calc.event_placeholder": "e.g. Real Madrid — Barcelona",
  "calc.bookmaker": "Bookmaker",
  "calc.bookmaker_placeholder": "e.g. Bet365, William Hill",
  "calc.margin_visual": "Margin visualization",
  "calc.implied_total": "Total implied probability",
  "calc.calc_margin": "Computed margin",
  "calc.error_odds_low": "odds must be greater than 1.00",
  "calc.copy_result": "Copy result",
  "calc.copied": "Result copied",
  "calc.enter_probs_directly": "Enter probabilities directly",

  // 8. Book comparison
  "compare.bookmaker": "Bookmaker",
  "compare.bookmaker_default_prefix": "Bookmaker",
  "compare.add_bookmaker": "Add bookmaker",
  "compare.sort_by_best": "Sort by best odds",
  "compare.copy_comparison": "Copy comparison",
  "compare.consensus_warning": "The consensus between two books is not an independent forecast. If books use similar market sources, the error can be shared.",
  "compare.time_label": "Odds timestamp",
  "compare.time_placeholder": "e.g. 19:30",
  "compare.diff_vs_consensus": "Difference vs. consensus",
  "compare.mark_best": "Best price",
  "compare.missing_warning": "Missing odds for one of the outcomes.",

  // 11. Share link
  "share.success": "Link copied.",
  "share.failure": "Copy failed. Copy the link manually.",
  "share.description": "Share your odds and settings via link.",
  "share.includes": "Link includes: mode, odds, names, method, bankroll, Kelly fraction, your probabilities and comparison.",

  // 13. Mobile view
  "mobile.view_as_cards": "Cards",
  "mobile.view_as_table": "Table",

  // 15. FAQ
  "faq.title": "Frequently asked questions",
  "faq.q1": "What is the bookmaker's margin?",
  "faq.a1": "The margin is the difference between the sum of implied probabilities and 100%. It is built into the odds and represents the market's mathematical edge.",
  "faq.q2": "What does no-vig probability mean?",
  "faq.a2": "It's an estimate of probability after removing the computed margin. It's not a guaranteed true probability — it's a market model.",
  "faq.q3": "What is EV?",
  "faq.a3": "EV is the expected value given your input probability. Positive EV doesn't mean the specific bet will win.",
  "faq.q4": "What is Kelly?",
  "faq.a4": "Kelly is a mathematical model for stake sizing relative to bankroll. With wrong probability estimate, the Kelly result can also be wrong.",
  "faq.q5": "Why do different methods give different results?",
  "faq.a5": "Methods distribute the margin differently. That's why several methods are shown, not just one.",
  "faq.q6": "Can I use the tool as a prediction?",
  "faq.a6": "FairOdds doesn't predict outcomes. It compares entered odds and probabilities. Analysis quality depends on the quality of your input estimate.",

  // 16. Responsible gambling
  "resp.title": "Responsible gambling",
  "resp.text": "Don't increase stakes to recover losses. Kelly is a mathematical model, not a guarantee of profit. Use only money you can afford to lose. If gambling causes problems, seek help from organizations like begambleaware.org or the national helpline.",
  "resp.help_link": "Help for problem gambling",

  // 9. More precise Shin wording
  "method.shin.hint_v2": "Shin is one approach to removing the margin, designed to account for different distribution of margin in three-outcome markets.",
  "method.tooltip.general": "The method changes how the margin is distributed. Look at the differences between methods rather than treating one as absolute truth.",

  // 12. Initial choice
  "start.title": "What do you want to do?",
  "start.subtitle": "Pick a mode for your task. You can switch any time.",
  "start.option_calc": "Remove margin",
  "start.option_calc_desc": "See fair odds without the bookmaker's commission.",
  "start.option_value": "Check value",
  "start.option_value_desc": "Compare your estimate to the market — do you have an edge?",
  "start.option_compare": "Compare bookmakers",
  "start.option_compare_desc": "See which book offers the best price for each outcome.",
  "start.option_acc": "Combine bet",
  "start.option_acc_desc": "Compute combined odds and potential return of an accumulator.",

  // === v1.2 new strings ===

  // Arbitrage (surebets)
  "arb.title": "Arbitrage opportunity (Surebet)",
  "arb.detected": "Arbitrage opportunity detected!",
  "arb.none": "No arbitrage opportunity detected.",
  "arb.profit_per_100": "Profit per €100 stake",
  "arb.stake_distribution": "Stake distribution",
  "arb.total_stake": "Total stake",
  "arb.total_return": "Guaranteed return",
  "arb.guaranteed_profit": "Guaranteed profit",
  "arb.explanation": "Arbitrage occurs when the sum of the best odds for all outcomes (1/best) is below 1.0. By staking correctly on each outcome, you win regardless of the result.",
  "arb.warning": "Arbitrage situations are rare and usually require accounts at multiple bookmakers. Check limits and withdrawal fees before betting.",

  // Margin visualization bar
  "calc.margin_bar_label": "Margin size",
  "calc.margin_low_zone": "Low (< 5%)",
  "calc.margin_medium_zone": "Medium (5-8%)",
  "calc.margin_high_zone": "High (> 8%)",

  // Notes
  "notes.label": "Analysis note",
  "notes.placeholder": "Add a note (e.g. 'Champions League final, team form')...",

  // JSON export
  "common.export_json": "Export JSON",
  "common.copied_to_clipboard": "Copied to clipboard",

  // Sort
  "compare.sort_button": "Sort by best",

  // Mobile compare view toggle
  "compare.view_toggle": "View",

  // === deploy-2 fix: full translation + new features ===

  // Generic invalid
  "common.invalid": "invalid",
  "common.selection": "Selection",
  "common.outcome_n_pattern": "Outcome",
  "common.book_n_pattern": "Book",
  "common.bookmaker_n_pattern": "Bookmaker",

  // Accumulator-specific (fix 4.1, 4.4, 4.5)
  "acc.enter_provs_for_ev": "Enter your probability estimates for all selections to see EV.",
  "acc.warning_independence": "The calculated probability of the accumulator assumes independence between selections. For correlated markets (e.g. team win and over total points for the same team), the real probability may differ.",
  "acc.total_payout": "Total payout",
  "acc.total_payout_desc": "Includes the initial stake.",
  "acc.net_profit_desc": "Total payout minus stake.",

  // Minimum EV threshold (fix 4.3)
  "ev.threshold_label": "Minimum EV for signal",
  "ev.threshold_help": "Below this threshold the EV block shows \"weak difference\".",

  // Better Shin wording (fix section 8)
  "footer.how_2_v2": "The calculator strips that margin and shows fair odds — this is a market estimate derived from the odds after removing the computed margin. It is not a \"true probability\": it's a market model you can compare your own estimate against.",
  "method.shin.hint_v3": "Shin is a market estimate derived from the odds after removing the computed margin. Not universally most accurate without empirical validation on specific markets.",

  // === v2.0: Calculation history ===
  "history.title": "Analysis history",
  "history.button": "History",
  "history.save": "Save analysis",
  "history.saved": "Analysis saved",
  "history.empty": "No saved analyses yet. Press \"Save analysis\" in any tab to store the current state.",
  "history.clear_all": "Clear history",
  "history.clear_confirm": "Are you sure you want to delete all saved analyses? This cannot be undone.",
  "history.clear_done": "History cleared",
  "history.load": "Load",
  "history.delete": "Delete",
  "history.delete_confirm": "Delete this analysis?",
  "history.close": "Close",
  "history.event": "Event",
  "history.no_event": "(unnamed)",
  "history.mode": "Mode",
  "history.date": "Date",
  "history.metrics": "Metrics",
  "history.actions": "Actions",
  "history.max_reached": "Maximum 50 records reached. Oldest will be removed automatically.",
  "history.notes_label": "Note",
  "history.loaded": "Analysis loaded",

  // === v2.0: Bet Tracker ===
  "bet.tab": "Tracking",
  "bet.title": "Bet tracking",
  "bet.subtitle": "Record your bets, mark results and see ROI, yield and win rate.",
  "bet.add": "Add bet",
  "bet.empty": "No bets recorded yet. Add your first bet to start tracking your stats.",
  "bet.date": "Date",
  "bet.event": "Event",
  "bet.sport": "Sport",
  "bet.market": "Market",
  "bet.selection": "Selection",
  "bet.odds": "Odds",
  "bet.stake": "Stake (€)",
  "bet.status": "Status",
  "bet.returned": "Returned",
  "bet.profit": "Profit",
  "bet.notes": "Note",
  "bet.bookmaker": "Bookmaker",
  "bet.actions": "Actions",
  "bet.save": "Save",
  "bet.cancel": "Cancel",
  "bet.delete": "Delete",
  "bet.delete_confirm": "Delete this bet?",
  "bet.clear_all": "Clear all",
  "bet.clear_confirm": "Are you sure you want to delete all bets? This cannot be undone.",
  "bet.clear_done": "Bets cleared",

  "bet.status.pending": "Pending",
  "bet.status.won": "Won",
  "bet.status.lost": "Lost",
  "bet.status.void": "Void",
  "bet.void_count_label": "Voided",

  // === New strings for edit + EV + import/export + filters ===
  "bet.edit": "Edit",
  "bet.edit_bet": "Edit bet",
  "bet.update": "Update",
  "bet.my_probability": "My probability (%)",
  "bet.my_probability_placeholder": "e.g. 55",
  "bet.ev_label": "EV",
  "bet.avg_ev": "Average EV",
  "bet.mean_profit": "Avg per bet",
  "bet.avg_stake": "Average stake",
  "bet.yield_pct": "Yield",
  "bet.filter_status": "Status",
  "bet.filter_sport": "Sport",
  "bet.filter_bookmaker": "Bookmaker",
  "bet.filter_all": "All",
  "bet.export_json": "Export JSON",
  "bet.import_json": "Import JSON",
  "bet.import_json_success": "Imported {n} records",
  "bet.import_json_error": "Import error: invalid JSON file",
  "bet.no_ev": "—",

  // === Poisson model ===
  "poisson.tab": "Prediction model",
  "poisson.title": "Poisson model for football",
  "poisson.subtitle": "Enter the average goals for teams and league. The model computes probabilities for all markets and exact scores.",
  "poisson.home_scored": "Goals scored (home)",
  "poisson.home_conceded": "Goals conceded (home)",
  "poisson.away_scored": "Goals scored (away)",
  "poisson.away_conceded": "Goals conceded (away)",
  "poisson.league_avg_home": "League avg goals (home)",
  "poisson.league_avg_away": "League avg goals (away)",
  "poisson.home_advantage": "Home advantage adjustment",
  "poisson.league_presets": "Quick pick",
  "poisson.league_bulgaria": "Bulgaria (1.35/1.10)",
  "poisson.league_england": "England (1.55/1.20)",
  "poisson.league_spain": "Spain (1.45/1.15)",
  "poisson.league_italy": "Italy (1.30/1.10)",
  "poisson.league_germany": "Germany (1.60/1.25)",
  "poisson.strengths": "Team strengths",
  "poisson.home_attack": "Home attack",
  "poisson.home_defense": "Home defense",
  "poisson.away_attack": "Away attack",
  "poisson.away_defense": "Away defense",
  "poisson.expected_goals": "Expected goals",
  "poisson.lambda_home": "λ home",
  "poisson.lambda_away": "λ away",
  "poisson.score_matrix": "Score matrix",
  "poisson.probabilities": "Probabilities & fair odds",
  "poisson.market_odds": "Odds",
  "poisson.ev": "EV",
  "poisson.add_to_tracker": "Add to tracker",
  "poisson.added_to_tracker": "Added to tracker",
  "poisson.market_home": "1 (Home)",
  "poisson.market_draw": "X (Draw)",
  "poisson.market_away": "2 (Away)",
  "poisson.market_over15": "Over 1.5",
  "poisson.market_under15": "Under 1.5",
  "poisson.market_over25": "Over 2.5",
  "poisson.market_under25": "Under 2.5",
  "poisson.market_over35": "Over 3.5",
  "poisson.market_under35": "Under 3.5",
  "poisson.market_btts_yes": "BTTS: Yes",
  "poisson.market_btts_no": "BTTS: No",
  "poisson.top_scores": "Top 5 most likely scores",
  "poisson.score": "Score",
  "poisson.probability": "Probability",
  "poisson.fair_odds": "Fair odds",
  "poisson.warning": "The model is simplified and does not account for injuries, motivation, lineup and form. Probabilities are an estimate, not a guarantee. 18+",
  "poisson.no_data": "Enter average goals to see the prediction.",
  "poisson.compute": "Compute",

  "bet.sport.football": "Football",
  "bet.sport.basketball": "Basketball",
  "bet.sport.tennis": "Tennis",
  "bet.sport.handball": "Handball",
  "bet.sport.volleyball": "Volleyball",
  "bet.sport.esports": "ESports",
  "bet.sport.horse": "Horse racing",
  "bet.sport.other": "Other",

  "bet.dashboard": "Dashboard",
  "bet.total_bets": "Total bets",
  "bet.settled": "Settled",
  "bet.pending_count": "Pending",
  "bet.won_count": "Won",
  "bet.lost_count": "Lost",
  "bet.total_staked": "Total staked",
  "bet.total_returned": "Total returned",
  "bet.profit_loss": "Profit/Loss",
  "bet.roi": "ROI",
  "bet.win_rate": "Win rate",
  "bet.avg_odds": "Average odds",
  "bet.yield": "Yield/bet",
  "bet.no_settled": "No settled bets yet. Mark results to see statistics.",

  // CSV Import
  "common.import_csv": "Import odds from CSV file",
  "common.import_csv_btn": "Import CSV",
  "common.import_csv_help": "Format: Outcome,Odds (e.g. Home,2.10)",

  // CLV Tracking
  "bet.closing_odds": "Closing odds",
  "bet.closing_odds_placeholder": "odds at market close",
  "bet.clv": "CLV",
  "bet.clv_desc": "Closing Line Value — comparison between your odds and the closing odds. Positive CLV = better price than the market at close.",
  "bet.avg_clv": "Average CLV",
  "bet.positive_clv_rate": "% positive CLV",
};

const DICTS: Record<Lang, Dict> = { bg: BG, en: EN };

/** Връща текущия запазен език или 'bg' по подразбиране. */
export function loadLang(): Lang {
  try {
    if (typeof window === "undefined") return "bg";
    const v = window.localStorage.getItem(STORAGE_KEY_LANG);
    return v === "en" || v === "bg" ? (v as Lang) : "bg";
  } catch {
    return "bg";
  }
}

/** Запазва избрания език. */
export function saveLang(lang: Lang): void {
  try {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(STORAGE_KEY_LANG, lang);
  } catch {
    // private mode и др. — тихо игнорираме
  }
}

/** Връща функцията t за даден език. */
export function makeT(lang: Lang): (key: string) => string {
  const dict = DICTS[lang] ?? BG;
  return (key: string): string => dict[key] ?? key;
}

/**
 * Превежда default имена (Селекция N / Изход N / Книга N / Букмейкър N
 * + Домакин/Равен/Гост/Играч/Фаворит/Аутсайдер/Да/Не/Над/Под)
 * спрямо избрания език. Потребителски въведени имена остават непроменени.
 *
 * Това решава проблема от раздел 4.1 на доклада: при превключване към EN
 * началните стойности оставаха на български.
 */
const DEFAULT_NAME_MAP_BG_TO_EN: Record<string, string> = {
  "Домакин": "Home",
  "Равен": "Draw",
  "Гост": "Away",
  "Домакин или равен": "Home or draw",
  "Играч 1": "Player 1",
  "Играч 2": "Player 2",
  "Над 2.5": "Over 2.5",
  "Под 2.5": "Under 2.5",
  "Фаворит": "Favorite",
  "Аутсайдер 1": "Underdog 1",
  "Аутсайдер 2": "Underdog 2",
  "Аутсайдер 3": "Underdog 3",
  "Да": "Yes",
  "Не": "No",
  "Победител": "Winner",
  "Победа": "Win",
};

export function localizeDefaultName(name: string, lang: Lang): string {
  if (!name) return name;
  if (lang === "bg") return name;

  // 1. Директно съвпадение с речника (Домакин → Home и др.)
  if (DEFAULT_NAME_MAP_BG_TO_EN[name]) {
    return DEFAULT_NAME_MAP_BG_TO_EN[name];
  }

  // 2. Pattern-based translation — за динамични имена като "Над 185.5", "Домакин -5.5" и др.
  const patterns: Array<[RegExp, string]> = [
    // Над/Под с произволна стойност
    [/^Над\s+(.+)$/, "Over $1"],
    [/^Под\s+(.+)$/, "Under $1"],
    // Домакин/Гост с хандикап стойност (напр. "Домакин -5.5", "Гост +0.5")
    [/^Домакин\s+([+-]?[\d.]+)$/, "Home $1"],
    [/^Гост\s+([+-]?[\d.]+)$/, "Away $1"],
    // Играч N (вече е в речника, но за всеки случай)
    [/^Играч (\d+)$/, "Player $1"],
    // Селекция/Изход/Книга/Букмейкър с номер
    [/^Селекция (\d+)$/, "Selection $1"],
    [/^Изход (\d+)$/, "Outcome $1"],
    [/^Книга (\d+)$/, "Book $1"],
    [/^Букмейкър (\d+)$/, "Bookmaker $1"],
    [/^Книга ([A-ZА-Я])$/, "Book $1"],
    // Аутсайдер N (за всеки N)
    [/^Аутсайдер (\d+)$/, "Underdog $1"],
    // Сет N
    [/^Сет (\d+)$/, "Set $1"],
  ];
  for (const [re, replacement] of patterns) {
    const m = name.match(re);
    if (m) {
      return replacement.replace("$1", m[1]);
    }
  }
  // Потребителско име — не се превежда
  return name;
}
