import type { Localized, Sourced } from '@/components/sourced';

type Month = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

interface Item extends Sourced {
  name: Localized;
  note: Localized;
}

export interface DoneItem extends Item {
  year: number;
  month: Month;
}

/** Oldest first; the page shows them in this order. */
export const done: readonly DoneItem[] = [
  {
    year: 2025,
    month: 10,
    name: { en: 'Light', ru: 'Свет', hy: 'Լույսը' },
    note: {
      en: 'We strung up cables and hung the bulbs. Half of them lit up: a bad switch held back the rest.',
      ru: 'Натянули тросы и повесили лампочки. Загорелась половина: вторую не пускал плохой выключатель.',
      hy: 'Ճոպաններ ձգեցինք ու լամպեր կախեցինք։ Կեսը վառվեց, մյուս կեսին վատ անջատիչն էր խանգարում։',
    },
    sources: [
      'https://t.me/hackthesun/1139', // cables for the lights
      'https://t.me/hackthesun/1485', // bulbs and sockets for two lines
      'https://t.me/hackthesun/1680', // half is on, the bad switch
    ],
  },
  {
    year: 2025,
    month: 11,
    name: {
      en: 'Trenches for the pipes',
      ru: 'Канавы под трубы',
      hy: 'Խրամուղիներ խողովակների համար',
    },
    note: {
      en: 'We paid a lot for the first one, and it came out slightly wrong. We dug part of the next one, for the water, ourselves.',
      ru: 'Первую выкопали нам дорого и не совсем правильно. Следующую, под воду, копали уже и сами.',
      hy: 'Առաջինը մեզ համար թանկ փորեցին ու մի քիչ սխալ։ Հաջորդը՝ ջրի համար, արդեն ինքներս էլ էինք փորում։',
    },
    sources: [
      'https://t.me/hackthesun/1778', // the first trench, for sewage and water
      'https://t.me/hackthesun/5094', // dug for us, expensive and not quite right
      'https://t.me/hackthesun/7754', // digging ourselves
      'https://t.me/hackthesun/10003', // digging up a leaking joint
    ],
  },
  {
    year: 2025,
    month: 11,
    name: { en: 'First tours', ru: 'Первые экскурсии', hy: 'Առաջին էքսկուրսիաները' },
    note: {
      en: 'We invited people to come and see the hangar, and warned them straight away that there was no proper toilet yet.',
      ru: 'Позвали посмотреть ангар и сразу предупредили, что нормального туалета пока нет.',
      hy: 'Հրավիրեցինք անգարը տեսնելու և միանգամից զգուշացրինք, որ նորմալ զուգարան դեռ չկա։',
    },
    sources: [
      'https://t.me/hackthesun/5315', // the invitation for 22 November
    ],
  },
  {
    year: 2025,
    month: 12,
    name: { en: 'Sewage', ru: 'Канализация', hy: 'Կոյուղին' },
    note: {
      en: 'We tested it, then buried it. In that order.',
      ru: 'Испытали, потом закопали. Именно в таком порядке.',
      hy: 'Փորձարկեցինք, հետո թաղեցինք։ Հենց այդ հերթականությամբ։',
    },
    sources: [
      'https://t.me/hackthesun/7594', // tested, being buried
      'https://t.me/hackthesun/7660', // the last of the work outside
    ],
  },
  {
    year: 2025,
    month: 12,
    name: { en: 'Water', ru: 'Вода', hy: 'Ջուրը' },
    note: {
      en: 'It reached the hangar in mid-December, and two days later we had hot water. In the first days of January it froze, and we thawed it out.',
      ru: 'В середине декабря дошла до ангара, через два дня пошла горячая. В первые дни января замёрзла, отогрели.',
      hy: 'Դեկտեմբերի կեսին հասավ անգար, երկու օր անց տաք ջուր էլ եկավ։ Հունվարի առաջին օրերին սառեց, հալեցրինք։',
    },
    sources: [
      'https://t.me/hackthesun/9374', // connected
      'https://t.me/geliospacelife/10', // hot, on video
      'https://t.me/hackthesun/11007', // frozen again
      'https://t.me/hackthesun/11156', // thawed
    ],
  },
  {
    year: 2025,
    month: 12,
    name: { en: 'Internet', ru: 'Интернет', hy: 'Ինտերնետը' },
    note: {
      en: 'Before it came, we had already built our own network and a lamp for it: green when there is internet, red when there is none.',
      ru: 'Ещё до него собрали свою сеть и лампочку к ней: зелёная, если интернет есть, красная, если нет.',
      hy: 'Դեռ մինչև դրա գալը մեր ցանցն էինք հավաքել ու մի լամպ. կանաչ է, եթե ինտերնետ կա, կարմիր է, եթե չկա։',
    },
    sources: [
      'https://t.me/hackthesun/5425', // a network without internet
      'https://t.me/hackthesun/5559', // the lamp
      'https://t.me/hackthesun/10143', // connected
    ],
  },
  {
    year: 2025,
    month: 12,
    name: { en: 'Electrics', ru: 'Электрика', hy: 'Էլեկտրականությունը' },
    note: {
      en: 'We took on the old wiring. By New Year there was protection from electric shock and overload, and in January the workshop got its sockets.',
      ru: 'Взялись за старую разводку. К Новому году появилась защита от удара током и перегрузки, а в январе и розетки в цеху.',
      hy: 'Անցանք հին լարերին։ Մինչև Նոր տարի հայտնվեց հոսանքահարումից ու գերբեռնումից պաշտպանությունը, իսկ հունվարին՝ նաև արտադրամասի վարդակները։',
    },
    sources: [
      'https://t.me/hackthesun/6926', // why the wiring is being redone
      'https://t.me/hackthesun/10888', // the protection
      'https://t.me/hackthesun/12539', // sockets in the workshop
    ],
  },
  {
    year: 2026,
    month: 1,
    name: { en: 'Toilet', ru: 'Туалет', hy: 'Զուգարանը' },
    note: {
      en: 'We put it in. For a while we flushed it with a bucket.',
      ru: 'Поставили унитаз. Какое-то время смывали из ведра.',
      hy: 'Զուգարանակոնքը դրեցինք։ Որոշ ժամանակ դույլով էինք ջուր լցնում։',
    },
    sources: [
      'https://t.me/hackthesun/12435', // installed, flushed with a bucket
    ],
  },
  {
    year: 2026,
    month: 2,
    name: { en: 'Hoist', ru: 'Подъёмный кран', hy: 'Ամբարձիչը' },
    note: {
      en: 'We wired it up and enjoyed it for exactly one evening. Then the "down" button sent it up, and it wound the hook onto the motor shaft: the power company had mixed up the phases somewhere upstream of us. We put them back, and now it does what we tell it.',
      ru: 'Подключили и радовались ровно один вечер. Потом по кнопке «вниз» он поехал вверх и намотал крюк на вал: электросети перепутали фазы где-то ещё до нас. Вернули их на место, теперь слушается.',
      hy: 'Միացրինք ու ուղիղ մեկ երեկո ուրախացանք։ Հետո «ներքև» կոճակից վերև գնաց ու կեռիկը փաթաթեց լիսեռին. էլեկտրացանցերը փուլերը խառնել էին դեռ մեզ չհասած։ Տեղը գցեցինք, հիմա լսում է մեզ։',
    },
    sources: [
      'https://t.me/hackthesun/14383', // connected, one evening of joy
      'https://t.me/hackthesun/14323', // it happened upstream, at the city substation
      'https://t.me/hackthesun/14390', // swapped phases, "down" goes up, the hook on the shaft
      'https://t.me/hackthesun/14403', // phases put back, moves the right way
      'https://t.me/hackthesun/15475', // lifted a sewing machine to the balcony
    ],
  },
  {
    year: 2026,
    month: 4,
    name: { en: 'Sundays', ru: 'Воскресенья', hy: 'Կիրակիները' },
    note: {
      en: 'We started having guests over every Sunday.',
      ru: 'Начали звать гостей каждое воскресенье.',
      hy: 'Սկսեցինք ամեն կիրակի հյուրեր կանչել։',
    },
    sources: [
      'https://t.me/hackthesun/17279', // no schedule yet
      'https://t.me/hackthesun/17340', // first announcement
      'https://t.me/hackthesun/17474', // first open Sunday
    ],
  },
  {
    year: 2026,
    month: 5,
    name: { en: 'Sockets upstairs', ru: 'Розетки наверху', hy: 'Վերևի վարդակները' },
    note: {
      en: 'We swapped them for double ones and grounded them all.',
      ru: 'Поменяли на двойные и везде провели заземление.',
      hy: 'Փոխեցինք, կրկնակի դրեցինք ու բոլորը հողանցեցինք։',
    },
    sources: [
      'https://t.me/hackthesun/17510', // first double sockets
      'https://t.me/hackthesun/19171', // all replaced and grounded
    ],
  },
  {
    year: 2026,
    month: 6,
    name: { en: 'Air conditioner', ru: 'Кондиционер', hy: 'Օդորակիչը' },
    note: {
      en: 'We put it in upstairs, to cool in summer and heat in winter. We had spent the first winter with fan heaters.',
      ru: 'Поставили наверху, чтобы летом охлаждал, а зимой грел. Первую зиму грелись тепловентиляторами.',
      hy: 'Դրեցինք վերևում, որ ամռանը հովացնի, իսկ ձմռանը տաքացնի։ Առաջին ձմեռը ջերմաօդափոխիչներով էինք տաքանում։',
    },
    sources: [
      'https://t.me/hackthesun/19943', // the winter on fan heaters
      'https://t.me/hackthesun/20526', // being installed
      'https://t.me/hackthesun/29229', // heating in December
    ],
  },
  {
    year: 2026,
    month: 6,
    name: { en: 'Tensile testing machine', ru: 'Разрывная машина', hy: 'Խզման մեքենան' },
    note: {
      en: 'We got it running. It could squeeze and pull, but it was bad at pulling: the sample slipped out of the grip. Then we drained the old oil and found a screwdriver and a spanner in the tank.',
      ru: 'Запустили. Умела и сжимать, и рвать, но рвала плохо: образец выползал из зажима. Потом слили старое масло и нашли в баке отвёртку и гаечный ключ.',
      hy: 'Գործարկեցինք։ Թե՛ սեղմում էր, թե՛ ձգում, բայց ձգում էր վատ. նմուշը սեղմակից դուրս էր սահում։ Հետո հին յուղը դատարկեցինք ու բաքում պտուտակահան և պտուտակաբանալի գտանք։',
    },
    sources: [
      'https://t.me/hackthesun/19784', // running
      'https://t.me/hackthesun/19785', // works both ways, pulls badly
      'https://t.me/hackthesun/19902', // the sample slips out of the grip
      'https://t.me/hackthesun/20206', // oil drained, the finds follow it
    ],
  },
  {
    year: 2026,
    month: 8,
    name: { en: 'A tool board', ru: 'Доска с инструментами', hy: 'Գործիքների տախտակը' },
    note: {
      en: 'Screwdrivers, drill bits and angle grinders now hang on the wall. The rest stayed on the barrels.',
      ru: 'Отвёртки, свёрла и болгарки теперь висят на стене. Остальное осталось на бочках.',
      hy: 'Պտուտակահանները, գայլիկոններն ու անկյունահղկիչները հիմա պատից են կախված։ Մնացածը մնաց տակառների վրա։',
    },
    sources: [
      'https://t.me/geliospacelife/36', // photos of the board and the barrels
    ],
  },
  {
    year: 2026,
    month: 11,
    name: { en: 'Floor', ru: 'Пол', hy: 'Հատակը' },
    note: {
      en: 'We poured epoxy and left no path to the toilet. Then we painted the floor and laid out the rugs.',
      ru: 'Залили эпоксидкой, дорожку до туалета не оставили. Потом покрасили и постелили ковры.',
      hy: 'Էպօքսիդ լցրինք, մինչև զուգարան ճանապարհ չթողեցինք։ Հետո ներկեցինք ու գորգեր փռեցինք։',
    },
    sources: [
      'https://t.me/hackthesun/26961', // epoxy
      'https://t.me/hackthesun/27383', // pouring today
      'https://t.me/hackthesun/27385', // no path to the toilet
      'https://t.me/geliospacelife/41', // painted, with the rugs on it
    ],
  },
  {
    year: 2026,
    month: 12,
    name: { en: 'Water in the frost', ru: 'Вода в мороз', hy: 'Ջուրը սառնամանիքին' },
    note: {
      en: 'Everything outside froze, and ours kept running. The neighbour came to us for water.',
      ru: 'На улице всё замёрзло, а у нас течёт. Сосед пришёл за водой к нам.',
      hy: 'Դրսում ամեն ինչ սառեց, իսկ մեր ջուրը հոսում էր։ Հարևանը ջրի համար մեզ մոտ եկավ։',
    },
    sources: [
      'https://t.me/hackthesun/29048', // frozen outside, running inside
      'https://t.me/hackthesun/29050', // the neighbour
    ],
  },
  {
    year: 2026,
    month: 12,
    name: {
      en: 'A canopy over the air conditioner',
      ru: 'Козырёк над кондиционером',
      hy: 'Ծածկ օդորակիչի վրա',
    },
    note: {
      en: 'It keeps the roof from dripping on it. We got the size wrong and had to add scraps right up there.',
      ru: 'Чтобы не капало с крыши. Просчитались с размером, наращивали обрезками прямо наверху.',
      hy: 'Որ տանիքից չկաթի։ Չափը սխալ էինք հաշվել, հենց վերևում կտորներով երկարացրինք։',
    },
    sources: [
      'https://t.me/hackthesun/29264', // done
      'https://t.me/hackthesun/29285', // wrong size, extended on the roof
    ],
  },
];

export const unfinished: readonly Item[] = [
  {
    name: { en: 'Roof', ru: 'Крыша', hy: 'Տանիքը' },
    note: {
      en: "Leaks. The water gets in under the screed, so patching the top is not enough. We even thought of growing grass on it, but we're not sure the concrete would hold.",
      ru: 'Течёт. Вода затекает под стяжку, замазать сверху мало. Думали даже посадить на ней траву, но не уверены, что бетон выдержит.',
      hy: 'Կաթում է։ Ջուրը լցվում է շերտի տակ, վերևից ծեփելը քիչ է։ Նույնիսկ մտածեցինք վրան խոտ ցանել, բայց վստահ չենք, որ բետոնը կդիմանա։',
    },
    sources: [
      'https://t.me/hackthesun/14276', // the idea of a green roof
      'https://t.me/hackthesun/14279', // would it bear the weight
      'https://t.me/hackthesun/26184', // the screed has to be redone first
      'https://t.me/hackthesun/26188', // water runs between the screed and the roof
      'https://t.me/hackthesun/29083', // leaking in December 2026
    ],
  },
  {
    name: { en: 'Insulation', ru: 'Утепление', hy: 'Ջերմամեկուսացումը' },
    note: {
      en: "We started with the toilet. We haven't got to the hangar itself yet.",
      ru: 'Начали с туалета. До самого ангара ещё не дошли.',
      hy: 'Զուգարանից սկսեցինք։ Բուն անգարին դեռ չենք հասել։',
    },
    sources: [
      'https://t.me/hackthesun/27558', // the plan for the hangar
      'https://t.me/hackthesun/28783', // insulating the toilet
      'https://t.me/hackthesun/28984', // the toilet is not finished, the hangar is separate
    ],
  },
  {
    name: { en: 'Shower', ru: 'Душ', hy: 'Ցնցուղը' },
    note: {
      en: "The pipes are in, the walls are up, we're finishing it.",
      ru: 'Трубы провели, стены поставили, доделываем.',
      hy: 'Խողովակներն անցկացրել ենք, պատերը կանգնեցրել, ավարտում ենք։',
    },
    sources: [
      'https://t.me/hackthesun/25781', // pipes
      'https://t.me/hackthesun/26973', // frame of the last wall
      'https://t.me/hackthesun/28196', // walls waterproofed
      'https://t.me/hackthesun/28635', // finishing work
    ],
  },
];
