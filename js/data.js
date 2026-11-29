/* Cesta pohybu – data. Struktura volně podle Human Movement Studies (Marcello Palozzo):
   Široká cesta = Řízení pohybu, Pohybová inteligence, Pohybová kapacita
   Hluboká cesta = 6 oborů (Fyzická připravenost, Atletika, Akrobacie, Tanec, Boj, Vnitřní práce) */
(function (root) {
  const PILLARS = {
    control: { name: 'Řízení pohybu', short: 'Řízení', color: '#4aa8e8', soft: '#dff0fc', desc: 'Koordinační schopnosti – rovnováha, rytmus, orientace, reakce.' },
    intel:   { name: 'Pohybová inteligence', short: 'Inteligence', color: '#f0a43a', soft: '#fdf0dc', desc: 'Šest základních pohybových chování, ze kterých skládáš pohybová řešení.' },
    cap:     { name: 'Pohybová kapacita', short: 'Kapacita', color: '#4fbf86', soft: '#dff5ea', desc: 'Síla, kondice, mobilita, stabilita a pružnost.' },
    deep:    { name: 'Hluboká cesta', short: 'Hluboká', color: '#9b6be0', soft: '#efe6fb', desc: 'Šest oborů, které uplatňují širokou cestu v praxi.' },
  };

  // Široká cesta – pořadí = pořadí odemykání (cenové stupně)
  const WIDE = [
    { id: 'loko',  name: 'Lokomoce',          pillar: 'intel',   icon: '🚶', tag: 'chůze, běh, lezení, plazení' },
    { id: 'rovn',  name: 'Rovnováha',         pillar: 'control', icon: '🤸', tag: 'stoj na jedné noze, kladinka' },
    { id: 'mobi',  name: 'Mobilita',          pillar: 'cap',     icon: '🧘', tag: 'aktivní rozsah pohybu v kloubech' },
    { id: 'mani',  name: 'Manipulace',        pillar: 'intel',   icon: '🏐', tag: 'házení, chytání, kopání, driblink' },
    { id: 'rytm',  name: 'Rytmus',            pillar: 'control', icon: '🥁', tag: 'pohyb v tempu a do hudby' },
    { id: 'stab',  name: 'Stabilita',         pillar: 'cap',     icon: '🧱', tag: 'pevný střed těla' },
    { id: 'prech', name: 'Přechody',          pillar: 'intel',   icon: '🔄', tag: 'ze země do stoje, převaly' },
    { id: 'orie',  name: 'Orientace v prostoru', pillar: 'control', icon: '🧭', tag: 'vím, kde je moje tělo' },
    { id: 'sila',  name: 'Síla',              pillar: 'cap',     icon: '💪', tag: 'přítahy, dřepy, kliky' },
    { id: 'orga',  name: 'Organizace těla',   pillar: 'intel',   icon: '🌀', tag: 'měnit tvar těla podle úkolu' },
    { id: 'reak',  name: 'Reakce',            pillar: 'control', icon: '⚡', tag: 'rychlá odpověď na podnět' },
    { id: 'kond',  name: 'Kondice',           pillar: 'cap',     icon: '❤️', tag: 'vytrvalost srdce a plic' },
    { id: 'dosa',  name: 'Dosahování',        pillar: 'intel',   icon: '🖐️', tag: 'poslat záměr do bodu v prostoru' },
    { id: 'pren',  name: 'Přenos sil',        pillar: 'intel',   icon: '🎯', tag: 'síla z nohou přes trup do ruky' },
    { id: 'pruz',  name: 'Pružnost',          pillar: 'cap',     icon: '🦘', tag: 'šlachy jako pružiny, skoky' },
  ];

  // Hluboká cesta – každý obor uplatňuje dvě disciplíny široké cesty
  const DEEP = [
    { id: 'pripr', name: 'Fyzická připravenost', icon: '🏋️', req: ['sila', 'kond'], tag: 'tělo připravené na kvalitní výkon' },
    { id: 'atle',  name: 'Atletika',             icon: '🏃', req: ['loko', 'pruz'], tag: 'zdatnost v přemisťování prostorem' },
    { id: 'akro',  name: 'Akrobacie',            icon: '🙃', req: ['orga', 'mobi'], tag: 'měnit konfiguraci těla v prostoru' },
    { id: 'tanec', name: 'Tanec',                icon: '💃', req: ['rytm', 'prech'], tag: 'pohyb jako komunikace a výraz' },
    { id: 'boj',   name: 'Boj',                  icon: '🥋', req: ['reak', 'pren'], tag: 'férové měření sil s partnerem' },
    { id: 'vnitr', name: 'Vnitřní práce',        icon: '🌬️', req: ['rovn', 'orie'], tag: 'dech, vnímání a pozornost' },
  ];
  DEEP.forEach(d => d.pillar = 'deep');

  // Jednorázová vylepšení (tréninkové pomůcky a návyky)
  // type: tap (násobí ťuknutí), tapPct (+% příjmu/s za ťuknutí), pillar, all, offline (+h), auto (ťuknutí/s), flow
  const UPGRADES = [
    { id: 'u_rozc',  name: 'Rozcvička',            icon: '🔥', cost: 40,     req: ['loko', 3],  fx: { tap: 2 },              text: 'Ťuknutí ×2' },
    { id: 'u_svih',  name: 'Švihadlo',              icon: '➰', cost: 600,    req: ['rovn', 5],  fx: { pillar: ['control', 2] }, text: 'Řízení pohybu ×2' },
    { id: 'u_denik', name: 'Tréninkový deník',      icon: '📓', cost: 2500,   req: ['mobi', 5],  fx: { tapPct: 0.03 },        text: 'Ťuknutí +3 % příjmu za sekundu' },
    { id: 'u_hry',   name: 'Pohybové hry',          icon: '🎲', cost: 1.2e4,  req: ['mani', 10], fx: { pillar: ['intel', 2] },  text: 'Pohybová inteligence ×2' },
    { id: 'u_kruh',  name: 'Kruhový trénink',       icon: '⭕', cost: 6e4,    req: ['stab', 5],  fx: { pillar: ['cap', 2] },    text: 'Pohybová kapacita ×2' },
    { id: 'u_voda',  name: 'Pitný režim',           icon: '💧', cost: 3e5,    req: ['prech', 5], fx: { all: 1.5 },            text: 'Vše ×1,5' },
    { id: 'u_spank', name: 'Kvalitní spánek',       icon: '🌙', cost: 1.5e6,  req: ['orie', 5],  fx: { offline: 2, all: 1.25 }, text: 'Offline limit +2 h, vše ×1,25' },
    { id: 'u_partak',name: 'Parťák na trénink',     icon: '🤝', cost: 6e6,    req: ['sila', 5],  fx: { auto: 1 },             text: 'Automaticky 1 ťuknutí za sekundu' },
    { id: 'u_flow',  name: 'Soustředění',           icon: '🎧', cost: 3e7,    req: ['orga', 5],  fx: { flow: 1 },             text: 'Flow vydrží 2× déle a sílí víc' },
    { id: 'u_mic',   name: 'Míčové hry',            icon: '⚽', cost: 1.5e8,  req: ['reak', 10], fx: { pillar: ['intel', 3] },  text: 'Pohybová inteligence ×3' },
    { id: 'u_deska', name: 'Balanční deska',        icon: '🛹', cost: 8e8,    req: ['kond', 10], fx: { pillar: ['control', 3] }, text: 'Řízení pohybu ×3' },
    { id: 'u_gumy',  name: 'Odporové gumy',         icon: '🎗️', cost: 4e9,    req: ['dosa', 10], fx: { pillar: ['cap', 3] },    text: 'Pohybová kapacita ×3' },
    { id: 'u_rezim', name: 'Pravidelný režim',      icon: '⏰', cost: 2e10,   req: ['pren', 10], fx: { offline: 2, all: 1.5 }, text: 'Offline limit +2 h, vše ×1,5' },
    { id: 'u_trener',name: 'Zkušený trenér',        icon: '🧑‍🏫', cost: 1e11, req: ['pruz', 10], fx: { all: 2 },              text: 'Vše ×2' },
    { id: 'u_mentor',name: 'Mentor oboru',          icon: '🧭', cost: 1e12,   req: ['deep', 1],  fx: { pillar: ['deep', 2] },   text: 'Hluboká cesta ×2' },
    { id: 'u_krouz', name: 'Školní kroužek',        icon: '🏫', cost: 1e13,   req: ['deep', 2],  fx: { all: 2, auto: 2 },     text: 'Vše ×2, +2 ťuknutí/s' },
    { id: 'u_kemp',  name: 'Letní soustředění',     icon: '⛺', cost: 2e14,   req: ['deep', 3],  fx: { pillar: ['control', 5] }, text: 'Řízení pohybu ×5' },
    { id: 'u_komun', name: 'Komunita praktiků',     icon: '👥', cost: 4e15,   req: ['deep', 4],  fx: { pillar: ['intel', 5] },  text: 'Pohybová inteligence ×5' },
    { id: 'u_labor', name: 'Pohybová laboratoř',    icon: '🔬', cost: 8e16,   req: ['deep', 5],  fx: { pillar: ['cap', 5] },    text: 'Pohybová kapacita ×5' },
    { id: 'u_cesta', name: 'Celoživotní cesta',     icon: '🌳', cost: 2e18,   req: ['deep', 6],  fx: { all: 3, pillar: ['deep', 3] }, text: 'Vše ×3, hluboká cesta ×3' },
  ];

  // Karty Atlasu pohybu. a[0] je vždy správná odpověď (v kvízu se míchá).
  const F = (id, icon, title, text, q, a) => ({ id, icon, title, text, q, a });
  const FACTS = [
    F('hms', '🌳', 'Široká a hluboká cesta',
      'Hra je inspirovaná pohybovou školou Marcella Palozza (Human Movement Studies). Široká cesta rozvíjí všestranný základ: řízení pohybu, pohybovou inteligenci a pohybovou kapacitu. Hluboká cesta tento základ uplatňuje v konkrétních oborech, třeba v akrobacii nebo tanci.',
      'Co rozvíjí široká cesta?', ['Všestranný pohybový základ', 'Jen jeden vybraný sport', 'Hlavně rychlost běhu']),
    // Lokomoce
    F('loko1', '🚶', 'Lokomoce', 'Lokomoce je přesun z místa na místo: chůze, běh, lezení, plazení, skoky nebo plavání. Malé děti se ji učí postupně – nejdřív se přetáčejí, plazí a lezou po čtyřech, teprve potom chodí.',
      'Co z toho je lokomoce?', ['Lezení po čtyřech', 'Držení míče v rukou', 'Výdrž ve stoji']),
    F('loko2', '🏃', 'Běh má fázi letu', 'Při chůzi je vždy aspoň jedna noha na zemi. Při běhu přibude fáze letu, kdy se země nedotýká ani jedna noha. Proto je běh náročnější na sílu, pružnost i rovnováhu.',
      'Čím se běh liší od chůze?', ['Má fázi letu', 'Ruce se nehýbou', 'Došlap je vždy na patu']),
    // Rovnováha
    F('rovn1', '👂', 'Rovnováha a vnitřní ucho', 'Rovnováhu hlídá ústrojí ve vnitřním uchu spolu se zrakem a čidly ve svalech a kloubech. Mozek tyto informace neustále skládá dohromady. Zkus stát na jedné noze se zavřenýma očima – je to těžší, protože chybí zrak.',
      'Kde je ústrojí rovnováhy?', ['Ve vnitřním uchu', 'V žaludku', 'V kolenou']),
    F('rovn2', '🪵', 'Rovnováha se dá trénovat', 'Kdo pravidelně zkouší stoj na jedné noze, kladinku nebo slackline, zlepšuje rovnováhu. Tělo se naučí rychleji opravovat drobné výkyvy, a to snižuje riziko pádů.',
      'Jak se zlepšuje rovnováha?', ['Pravidelným tréninkem', 'Jen věkem, trénink nepomáhá', 'Dlouhým sezením']),
    // Mobilita
    F('mobi1', '🧘', 'Mobilita není jen ohebnost', 'Ohebnost je rozsah, kam se kloub dostane. Mobilita znamená, že tento rozsah umíš i aktivně ovládat vlastní silou. Proto je dobré se nejen protahovat, ale i posilovat v celém rozsahu pohybu.',
      'Co přidává mobilita k ohebnosti?', ['Ovládání rozsahu vlastní silou', 'Větší svaly', 'Rychlejší dech']),
    F('mobi2', '🦴', 'Klouby mají rády pohyb', 'Kloubní chrupavka nemá vlastní cévy. Živiny dostává z kloubní tekutiny a pohyb pomáhá, aby se k ní dostaly. Proto kloubům prospívá pravidelný pohyb v celém rozsahu.',
      'Odkud dostává chrupavka živiny?', ['Z kloubní tekutiny', 'Z vlastních cév', 'Z kůže']),
    // Manipulace
    F('mani1', '🏐', 'Manipulace s předměty', 'Házení, chytání, kopání, odbíjení nebo driblink jsou manipulační dovednosti. Trénují spolupráci oka a ruky (nebo nohy) a učí tě odhadovat rychlost a dráhu letu míče.',
      'Co je manipulační dovednost?', ['Chytání míče', 'Stoj na jedné noze', 'Plazení']),
    F('mani2', '🤲', 'Zkus i slabší stranu', 'Když házíš nebo kopeš i slabší rukou či nohou, mozek se učí nové pohybové programy a tělo se zatěžuje vyváženěji. Hodí se to v každé míčové hře.',
      'Proč trénovat i slabší stranu?', ['Tělo se zatěžuje vyváženěji', 'Silnější strana zeslábne', 'Nemá to žádný význam']),
    // Rytmus
    F('rytm1', '🥁', 'Rytmická schopnost', 'Rytmus je jedna z koordinačních schopností: umět sladit pohyb s hudbou nebo s tempem. Pomáhá při tanci, skákání přes švihadlo i při rozběhu na skok do dálky.',
      'Kde se uplatní rytmus?', ['V rozběhu na skok do dálky', 'Jen v hudební výchově', 'Nikde ve sportu']),
    F('rytm2', '🎵', 'Mozek předvídá dobu', 'Když tleskáš nebo tančíš do rytmu, mozek odhaduje, kdy přijde další doba, a pohyb načasuje dopředu. Proto se nám do hudby často hýbe snadněji a plynuleji.',
      'Co dělá mozek při pohybu do rytmu?', ['Předvídá další dobu', 'Vypne sluch', 'Zpomalí srdce na nulu']),
    // Stabilita
    F('stab1', '🧱', 'Pevný střed těla', 'Svaly trupu – břišní, zádové a hluboké svaly kolem páteře – drží tělo pevné, když se hýbou ruce a nohy. Pevný střed pomáhá přenášet sílu a chrání záda.',
      'K čemu je pevný střed těla?', ['Pomáhá přenášet sílu', 'Zpomaluje běh', 'Nijak nesouvisí s pohybem']),
    F('stab2', '🎈', 'Stabilita není ztuhlost', 'Dobrá stabilita znamená umět se v pravou chvíli zpevnit a zase povolit. Proto se trénuje nejen výdrží v prkně, ale i pohybem: lezením po čtyřech nebo nošením předmětů.',
      'Co znamená dobrá stabilita?', ['Zpevnit a povolit v pravou chvíli', 'Být pořád ztuhlý', 'Nehýbat se']),
    // Přechody
    F('prech1', '🔄', 'Přechody mezi polohami', 'Vstát ze země, převalit se, dostat se z kleku do stoje – to jsou přechody. Kdo umí snadno vstát ze země bez opory rukou, využívá sílu, mobilitu i koordinaci najednou.',
      'Co je přechod?', ['Vstávání ze země do stoje', 'Hod míčem', 'Výdech']),
    F('prech2', '🌊', 'Plynulost pohybu', 'Čím víc přechodů znáš, tím plynuleji se pohybuješ. Tanečníci, gymnasté i judisté trénují, jak pohyby spojit bez zbytečných zastávek.',
      'Kdo trénuje plynulé přechody?', ['Tanečníci, gymnasté i judisté', 'Nikdo', 'Jen šachisté']),
    // Orientace
    F('orie1', '🧭', 'Orientace v prostoru', 'Prostorová orientace je schopnost vnímat, kde jsi vůči okolí – při saltu, v brance nebo v plné tělocvičně. Spolupracuje na ní zrak, rovnováha a vnímání vlastního těla.',
      'Co spolupracuje na orientaci v prostoru?', ['Zrak, rovnováha a vnímání těla', 'Jen čich', 'Jen paměť']),
    F('orie2', '👃', 'Propriocepce', 'Ve svalech, šlachách a kloubech jsou čidla, která mozku hlásí polohu a pohyb těla. Díky nim se trefíš prstem na nos i se zavřenýma očima. Tomuto vnímání se říká propriocepce.',
      'Co je propriocepce?', ['Vnímání polohy vlastního těla', 'Druh běhu', 'Nemoc kloubů']),
    // Síla
    F('sila1', '💪', 'Jak sílí svaly', 'Když svaly zatížíš víc, než jsou zvyklé, tělo se přizpůsobí. Nejdřív se zlepší hlavně spolupráce nervů a svalů, později mohou zesílit i samotné svaly. Proto jsou první pokroky tak rychlé.',
      'Proč jsou první pokroky v posilování rychlé?', ['Zlepší se spolupráce nervů a svalů', 'Svaly přes noc zdvojnásobí', 'Kosti se prodlouží']),
    F('sila2', '🧒', 'Posilování a děti', 'Přiměřené posilování s vlastní vahou nebo lehkou zátěží pod dohledem je pro děti a dospívající bezpečné a prospěšné. Nejdůležitější je správná technika a postupné přidávání.',
      'Co je u posilování nejdůležitější?', ['Správná technika a postupnost', 'Co nejtěžší váha hned', 'Cvičit co nejrychleji']),
    // Organizace těla
    F('orga1', '🌀', 'Organizace těla', 'Organizace těla znamená měnit tvar těla podle úkolu: sbalit se do klubíčka při kotoulu, natáhnout se při skoku do vody nebo se zpevnit ve stojce.',
      'Co je organizace těla?', ['Měnit tvar těla podle úkolu', 'Uklízení šatny', 'Počítání kroků']),
    F('orga2', '⛸️', 'Sbal se a roztočíš se', 'Když se při otáčení sbalíš, točíš se rychleji. Když se natáhneš, rotace se zpomalí. Využívají to krasobruslaři při piruetách i skokani do vody.',
      'Co se stane, když se při rotaci sbalíš?', ['Točíš se rychleji', 'Točíš se pomaleji', 'Rotace se zastaví']),
    // Reakce
    F('reak1', '⏱️', 'Reakční doba', 'Na startovní výstřel reaguje vrcholový sprinter zhruba za 0,12–0,18 sekundy. Pravidla atletiky berou reakci rychlejší než 0,1 sekundy jako chybný start.',
      'Jaká reakce je v atletice chybný start?', ['Rychlejší než 0,1 s', 'Pomalejší než 1 s', 'Přesně 0,5 s']),
    F('reak2', '👀', 'Předvídání ve hře', 'V míčových hrách nerozhoduje jen rychlost reakce, ale i předvídání. Zkušený hráč čte pohyb soupeře a začne reagovat dřív. Tohle se zlepšuje hlavně hraním.',
      'Jak zkušený hráč reaguje dřív?', ['Předvídá pohyb soupeře', 'Zavře oči', 'Stojí na místě']),
    // Kondice
    F('kond1', '❤️', 'Srdce je sval', 'Při vytrvalostním pohybu posílá srdce do svalů víc krve s kyslíkem. Pravidelným tréninkem se stane výkonnějším, a proto v klidu bije pomaleji.',
      'Co se děje s klidovým tepem trénovaného člověka?', ['Bývá pomalejší', 'Bývá rychlejší', 'Zastaví se']),
    F('kond2', '🕐', '60 minut denně', 'Světová zdravotnická organizace doporučuje dětem a dospívajícím v průměru aspoň 60 minut středně až vysoce intenzivního pohybu denně. Počítá se i cesta na kole nebo hra venku.',
      'Kolik pohybu denně doporučuje WHO dětem?', ['Aspoň 60 minut', '5 minut', '6 hodin']),
    // Dosahování
    F('dosa1', '🖐️', 'Dosahování', 'Natáhnout se pro předmět, chytit se madla, sáhnout po míči – tělo „pošle záměr“ do bodu v prostoru a dosáhne ho. Mozek přitom pohyb naplánuje dřív, než se ruka pohne.',
      'Kdy mozek plánuje pohyb ruky?', ['Dřív, než se ruka pohne', 'Až po pohybu', 'Vůbec']),
    F('dosa2', '🎯', 'Oko vede ruku', 'Při chytání a dosahování se oči obvykle podívají na cíl dřív, než se k němu pohne ruka. Trénink chytání tak trénuje i spolupráci zraku s pohybem.',
      'Co se obvykle pohne k cíli dřív?', ['Oči', 'Ruka', 'Noha']),
    // Přenos sil
    F('pren1', '🔗', 'Kinetický řetězec', 'Při hodu začíná síla v nohou, přes kyčle a trup se přenáší do ramene a ruky. Tomu se říká kinetický řetězec. Kdo hází jen paží, hodí méně daleko.',
      'Kde začíná síla při dobrém hodu?', ['V nohou', 'V prstech', 'V hlavě']),
    F('pren2', '⬆️', 'Akce a reakce', 'Když se odrazíš, tlačíš do země a země tlačí zpátky stejně velkou silou – to je 3. Newtonův zákon. Čím lépe sílu nasměruješ, tím dál nebo výš doskočíš.',
      'Který zákon vysvětluje odraz od země?', ['3. Newtonův zákon (akce a reakce)', 'Zákon zachování hmoty', 'Pythagorova věta']),
    // Pružnost
    F('pruz1', '🦘', 'Šlachy jako pružiny', 'Šlachy, třeba Achillova, se při doskoku napnou a uloží energii jako pružina. Při odrazu ji vrátí. Díky tomu je běh a skákání úspornější.',
      'Co dělá Achillova šlacha při běhu?', ['Ukládá a vrací energii', 'Nic, jen drží kost', 'Tvoří krev']),
    F('pruz2', '🦴', 'Skákání posiluje kosti', 'Kosti reagují na nárazy a zátěž tím, že zesílí. Skákání a běhání v dětství a dospívání pomáhá vybudovat pevné kosti na celý život.',
      'Jak kosti reagují na skákání?', ['Zesílí', 'Zeslábnou', 'Nijak']),
    // Hluboká cesta
    F('pripr1', '🏋️', 'Fyzická připravenost', 'Fyzická připravenost optimalizuje tělo pro kvalitní výkon. Síla, vytrvalost a mobilita jsou základ, na kterém stojí učení náročnějších dovedností.',
      'K čemu slouží fyzická připravenost?', ['Připraví tělo na kvalitní výkon', 'Nahradí spánek', 'Je jen pro dospělé']),
    F('pripr2', '📈', 'Superkompenzace', 'Po tréninku je tělo chvíli unavené. Během odpočinku se zotaví a přizpůsobí tak, že příště zvládne o kousek víc. Proto se musí trénink a odpočinek střídat.',
      'Kdy se tělo po tréninku zlepšuje?', ['Během odpočinku', 'Jen během cvičení', 'Nikdy']),
    F('atle1', '🏃', 'Atletika', 'V Palozzově pojetí atletika znamená zdatnost v přemisťování prostorem: běh, skoky, práce nohou, lezení i plavání.',
      'Co patří do atletiky v tomto pojetí?', ['Běh, skoky, lezení i plavání', 'Jen vrh koulí', 'Jen šachy']),
    F('atle2', '👟', 'Rychlost běhu', 'Rychlost běhu je délka kroku krát frekvence kroků. Sprinteři proto trénují sílu odrazu (delší krok) i rychlé střídání nohou (vyšší frekvence).',
      'Z čeho se skládá rychlost běhu?', ['Z délky a frekvence kroků', 'Z barvy tretr', 'Jen z výšky postavy']),
    F('akro1', '🙃', 'Akrobacie', 'Akrobacie učí měnit konfiguraci těla v prostoru: kotouly, stojky, hvězdy, salta. Vždy se začíná bezpečnými základy a jde se po malých krocích.',
      'Jak se začíná s akrobacií?', ['Bezpečnými základy po malých krocích', 'Rovnou saltem', 'Bez rozcvičení']),
    F('akro2', '🤚', 'Stojka se řídí prsty', 'Ve stojce nesou váhu ruce a ramena. Rovnováhu jemně doladíš tlakem prstů a dlaní do země – podobně jako ve stoji to dělají chodidla.',
      'Čím se ve stojce dolaďuje rovnováha?', ['Tlakem prstů a dlaní', 'Dýcháním nosem', 'Pohybem uší']),
    F('tanec1', '💃', 'Tanec', 'Tanec je pohyb, kterým komunikuješ s prostorem, hudbou a ostatními lidmi. Spojuje rytmus, koordinaci, paměť i emoce.',
      'Co tanec spojuje?', ['Rytmus, koordinaci, paměť i emoce', 'Jen sílu paží', 'Jen rychlost']),
    F('tanec2', '🧠', 'Motorické učení', 'Novou dovednost se učíš ve fázích: nejdřív hrubě a s přemýšlením, opakováním se zpřesní a nakonec zautomatizuje. Pak na ni nemusíš myslet – jako na naučenou choreografii.',
      'Co se stane s dovedností po dlouhém opakování?', ['Zautomatizuje se', 'Zapomene se', 'Zhorší se']),
    F('boj1', '🥋', 'Boj a fair play', 'Úpolové hry, přetlačování nebo judo učí pracovat s partnerem: zjistit, kde má sílu, a využít ji. Základem je respekt, jasná pravidla a bezpečí.',
      'Co je v úpolech základ?', ['Respekt, pravidla a bezpečí', 'Vyhrát za každou cenu', 'Bojovat bez pravidel']),
    F('boj2', '🛡️', 'Nejdřív se nauč padat', 'Judisté se nejdřív učí padat. Správný pád rozloží náraz na větší plochu těla a chrání hlavu. Hodí se to i mimo tatami, třeba na kole nebo na ledě.',
      'Co dělá správný pád?', ['Rozloží náraz a chrání hlavu', 'Zvětší náraz', 'Nic']),
    F('vnitr1', '🌬️', 'Vnitřní práce', 'Vnitřní práce je kultivace vnímání vlastního těla, dechu a pozornosti. Patří sem dýchání, uvolnění a soustředění.',
      'Co patří k vnitřní práci?', ['Dech, uvolnění a pozornost', 'Sprint na 100 m', 'Hod oštěpem']),
    F('vnitr2', '😮‍💨', 'Dlouhý výdech zklidní', 'Pomalý a dlouhý výdech podporuje tu část nervové soustavy, která tělo zklidňuje. Pár pomalých nádechů a delších výdechů proto pomáhá před testem nebo závodem.',
      'Co pomáhá zklidnit se před závodem?', ['Pomalý a dlouhý výdech', 'Rychlé mělké dýchání', 'Zadržet dech na minutu']),
    // Systémové karty
    F('spanek', '🌙', 'Spánek a regenerace', 'Ve spánku si tělo opravuje svaly a mozek ukládá, co ses naučil – včetně nových pohybů. Dospívajícím se doporučuje spát zhruba 8–10 hodin denně.',
      'Kolik spánku se doporučuje dospívajícím?', ['Zhruba 8–10 hodin', '4 hodiny', '15 hodin']),
    F('sezona', '🗓️', 'Periodizace', 'Sportovci plánují trénink v cyklech. Po náročné sezóně přichází odpočinek a pak nový cyklus, který začíná z vyšší úrovně. Tomu se říká periodizace.',
      'Jak se jmenuje plánování tréninku v cyklech?', ['Periodizace', 'Fotosyntéza', 'Kalibrace']),
    F('skola', '📚', 'Pohyb pomáhá i hlavě', 'Pravidelný pohyb podporuje pozornost a náladu. Krátká pohybová přestávka mezi učením pomáhá se zase soustředit.',
      'Jak pomáhá pohybová přestávka?', ['Pomáhá se znovu soustředit', 'Zhoršuje pozornost', 'Nijak']),
    F('cviceni', '🔁', 'Častěji a kratší', 'Pro učení nové dovednosti je lepší trénovat častěji v kratších blocích než jednou dlouho. Mozek má mezi tréninky čas si pohyb uložit.',
      'Jak se nová dovednost učí nejlépe?', ['Častěji v kratších blocích', 'Jednou za rok dlouho', 'Jen v hlavě']),
  ];

  const RANKS = ['Začátečník', 'Nadšenec', 'Praktik', 'Pokročilý praktik', 'Učitel pohybu', 'Mistr pohybu', 'Velmistr pohybu'];

  root.CPD = { PILLARS, WIDE, DEEP, UPGRADES, FACTS, RANKS };
})(typeof window !== 'undefined' ? window : globalThis);
