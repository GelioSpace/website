import type { Localized, Sourced } from '@/components/sourced';

interface Case extends Sourced {
  /** The entry in "We have" with the tools for it. */
  item: string;
  name: Localized;
  text: Localized;
}

/** What an ordinary visitor may come with. Only what the sources show as done is told as done. */
export const cases: readonly Case[] = [
  {
    item: 'workshop',
    name: {
      en: 'Build yourself a table',
      ru: 'Собрать себе стол',
      hy: 'Սեղան հավաքել ձեզ համար',
    },
    text: {
      en: 'Or a shelf, or a stool. There is a circular saw, jigsaws and drills, and legs can be welded from steel. Bring your own boards.',
      ru: 'Или полку, или табуретку. Есть циркулярка, лобзики и шуруповёрты, а ножки можно сварить из железа. Доски привозите свои.',
      hy: 'Կամ դարակ, կամ աթոռակ։ Կան սկավառակային սղոց, էլեկտրական ոլորասղոցներ և շուրուպովերտներ, իսկ ոտքերը կարելի է երկաթից եռակցել։ Տախտակները ձերը բերեք։',
    },
    // A guest asked to make a folding table and was told to go ahead. Whether it was made is not in the chat.
    sources: [
      'https://t.me/hackthesun/23492', // the guest wants a folding table
      'https://t.me/hackthesun/23494', // go ahead: there are tools and room, bring the materials
      'https://t.me/hackthesun/23495', // the tools here are enough for it
      'https://t.me/hackthesun/29362', // someone else asks about a height-adjustable table
      'https://t.me/hackthesun/13001', // the circular saw cuts plywood very well
      'https://t.me/hackthesun/17601', // circular saw for long cuts, jigsaw for curves
      'https://t.me/hackthesun/26283', // there are some jigsaws here
    ],
  },
  {
    item: 'sewing',
    name: { en: 'Mend your trousers', ru: 'Зашить штаны', hy: 'Շալվար կարել' },
    text: {
      en: 'Done that already. Denim is fine too, but thin nylon from a backpack kept breaking the thread. Someone who knows the machine will sit down with you.',
      ru: 'Уже зашивали. Джинсу машина тоже берёт, а вот на тонком нейлоне от рюкзака рвалась нитка. Шить надо вместе с тем, кто её знает.',
      hy: 'Արդեն կարել ենք։ Մեքենան ջինս էլ է կարում, բայց ուսապարկի բարակ նեյլոնի վրա թելը կտրվում էր։ Կարել պետք է մեքենան իմացողի հետ։',
    },
    sources: [
      'https://t.me/hackthesun/18565', // mended trousers, two photos of the seam
      'https://t.me/hackthesun/18749', // the backpack keeps breaking the thread
      'https://t.me/hackthesun/18750', // 16 layers of denim
    ],
  },
  {
    item: 'printer',
    name: {
      en: 'Print a part that broke',
      ru: 'Напечатать сломанную деталь',
      hy: 'Տպել կոտրված դետալը',
    },
    text: {
      en: 'Some small plastic thing the shops don’t sell. We printed a honeycomb in two parts for a guest, for example. Post a photo and the sizes in the chat, or better a 3D model. We’ll print it if one of us feels like it, for a small donation.',
      ru: 'Какую-нибудь пластиковую мелочь, которой нет в магазине. Гостье, например, напечатали соты из двух частей. Пришлите в чат фото и размеры, а лучше 3D-модель. Напечатаем, если кому-то из нас не лень, за небольшой донат.',
      hy: 'Պլաստիկե որևէ մանրուք, որը խանութում չկա։ Մի հյուրի համար, օրինակ, երկու մասից բաղկացած մեղրախորիսխ տպեցինք։ Չաթում ուղարկեք լուսանկարն ու չափերը, իսկ ավելի լավ է՝ 3D մոդելը։ Կտպենք, եթե մեզնից մեկը չալարի, փոքր նվիրատվության դիմաց։',
    },
    sources: [
      'https://t.me/hackthesun/24469', // the honeycomb: two parts, about 18 by 13 cm
      'https://t.me/hackthesun/24830', // all of it is printed
      'https://t.me/hackthesun/24862', // the guest is on the way to collect it
      'https://t.me/hackthesun/10347', // a guest may print, bring a spool if there is a lot
    ],
  },
  {
    item: 'soldering',
    name: { en: 'Solder a wire back', ru: 'Припаять провод', hy: 'Լար զոդել' },
    text: {
      en: 'A contact came off, or the plug doesn’t fit. One charger here got a longer plug that way, so that it would reach into the battery.',
      ru: 'Отвалился контакт или не подходит штекер. Одной зарядке так поменяли штекер на длинный, чтобы доставал до аккумулятора.',
      hy: 'Կոնտակտը պոկվել է կամ խրոցակը չի համապատասխանում։ Մի լիցքավորիչի խրոցակն այդպես փոխեցինք ավելի երկարով, որ մարտկոցին հասնի։',
    },
    sources: [
      'https://t.me/hackthesun/23096', // the charger, with a photo
    ],
  },
  {
    item: 'welding',
    name: {
      en: 'Weld a broken bit of metal',
      ru: 'Приварить отломанную железку',
      hy: 'Եռակցել կոտրված երկաթը',
    },
    text: {
      en: 'A chair leg, a hinge, a bracket. With steel we can help, though we can’t promise it will look good. Aluminium we are still learning.',
      ru: 'Ножку стула, петлю, кронштейн. Со сталью поможем, но красоту не обещаем. Алюминий пока учимся варить.',
      hy: 'Աթոռի ոտք, ծխնի, բռնակ։ Պողպատի հարցում կօգնենք, բայց գեղեցիկ չենք խոստանում։ Ալյումին եռակցել դեռ սովորում ենք։',
    },
    sources: [
      'https://t.me/hackthesun/17577', // an adapter welded back; it broke again
      'https://t.me/hackthesun/15033', // the first try at aluminium
      'https://t.me/hackthesun/22896', // "we don't know how to do anything yet"
    ],
  },
  {
    item: 'ramp',
    name: {
      en: 'Change the oil in your car',
      ru: 'Поменять масло в машине',
      hy: 'Փոխել մեքենայի յուղը',
    },
    text: {
      en: 'There is a ramp with a pit nearby, arrange it in the chat first. We have no mechanic: you do the work, we’ll lend tools and advice. A cracked plastic air intake was once sealed for someone right in the hangar, and it passed the leak test. Another time we were cutting an exhaust, hit the gearbox pan by accident and welded it up until seven in the morning.',
      ru: 'Рядом есть эстакада с ямой, о ней договоритесь в чате. Механика у нас нет: делаете сами, мы поможем инструментом и советом. А однажды прямо в ангаре запаяли треснувший шноркель, трубу, через которую джип дышит. Проверили: не пропускает. В другой раз резали выхлоп, случайно задели поддон коробки и заваривали его до семи утра.',
      hy: 'Մոտակայքում փոսով էստակադա կա, դրա մասին չաթում պայմանավորվեք։ Մեխանիկ չունենք. անում եք ինքներդ, մենք կօգնենք գործիքով ու խորհրդով։ Իսկ մի անգամ հենց անգարում զոդեցինք ջիպի ճաքած շնորկելը՝ օդ ներծծող խողովակը։ Ստուգեցինք՝ չի անցկացնում։ Մեկ ուրիշ անգամ խլացուցիչ էինք կտրում, պատահաբար վնասեցինք փոխանցումատուփի տակդիրը և մինչև առավոտյան յոթը եռակցում էինք այն։',
    },
    sources: [
      'https://t.me/hackthesun/26401', // what the ramp is
      'https://t.me/hackthesun/26403', // oil changed there
      'https://t.me/hackthesun/28880', // no car mechanic
      // The gearbox pan is from a member, 2026-12-20.
      'https://t.me/hackthesun/19495', // the snorkel before, during and after
    ],
  },
];
