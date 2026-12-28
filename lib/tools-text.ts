import { COUPON_VALUE, type Lang } from './i18n'
import { usePrefs } from './prefs'

/**
 * Texts of the shipping estimate and the FAQ, in every language.
 * Kept apart from lib/i18n.ts so only these two pages download them.
 */
export type FaqLink = 'shipping' | 'howToBuy' | 'discord'
export type FaqItem = { q: string; a: string; link?: FaqLink }

type ToolsText = {
  shipping: {
    title: string
    intro: string
    country: string
    weight: string
    /** Above the total to count on. */
    total: (code: string) => string
    /** `full`: the same total without the code. */
    totalNote: (full: string) => string
    lines: string
    days: (from: number, to: number) => string
    source: (date: string) => string
    exact: string
    contents: string
    contentsHow: string
    startOver: string
    goodToKnow: string
    tips: string[]
    code: string
  }
  faq: {
    title: string
    intro: string
    links: Record<FaqLink, string>
    groups: { title: string; items: FaqItem[] }[]
  }
}

const en: ToolsText = {
  shipping: {
    title: 'SHIPPING ESTIMATE',
    intro: 'See roughly what Kakobuy charges to send your parcel, before you order.',
    country: 'SHIP TO',
    weight: 'PARCEL WEIGHT',
    total: (code) => `Count on, with the code ${code}`,
    totalNote: (full) => `The whole parcel, with packaging and insurance. Without our 20% off code, which works once per account: ${full}. Size, line and Kakobuy’s prices that day change it.`,
    lines: 'PRICE PER LINE WITH THE CODE, FROM',
    days: (a, b) => `${a} to ${b} days`,
    source: (date) => `Based on Kakobuy’s own rates on ${date} for a parcel of average size. Prices change.`,
    exact: 'Check the exact price on Kakobuy',
    contents: 'What’s in the parcel?',
    contentsHow: 'Tap what you’re ordering and we’ll guess the weight.',
    startOver: 'Start over',
    goodToKnow: 'Good to know',
    tips: [
      'You pay shipping after everything has arrived at the Kakobuy warehouse, not when you buy.',
      'Build your haul in your Kakobuy cart. One parcel with several items costs less than sending them one by one.',
      'Leaving out shoe boxes saves weight and size.',
      'Your country can still charge tax or customs on top.',
    ],
    code: 'The code Fashionsea takes 20% off shipping, once per account, and seafinds takes $15 off.',
  },
  faq: {
    title: 'FAQ',
    intro: 'Short answers for your first order.',
    links: { shipping: 'Open the shipping calculator', howToBuy: 'See the steps', discord: 'Join the Discord' },
    groups: [
      {
        title: 'Ordering',
        items: [
          { q: 'What is Fashion Sea?', a: 'A list of clothing and accessory finds. We don’t sell or ship anything ourselves. BUY opens the item on Kakobuy, and you order and pay there.' },
          { q: 'What is Kakobuy?', a: 'A shopping agent in China. They buy the item from the Chinese shop for you, check it in their warehouse and send it to your home.', link: 'howToBuy' },
          { q: 'Why do I pay twice?', a: 'The first payment is for the item. The second is for shipping to your country, once your items are in the warehouse and have been weighed.' },
          { q: 'Are the prices final?', a: 'They are the shop’s price when we last checked. Shops change prices, and a size or colour can cost more. The price on Kakobuy is the one you pay.' },
          { q: 'What do the coupons and codes do?', a: `Signing up through our link gives new accounts $${COUPON_VALUE}+ in coupons. For shipping, Fashionsea takes 20% off and seafinds takes $15 off. Enter a code on Kakobuy under Mine → Coupon → Exchange.` },
        ],
      },
      {
        title: 'Shipping and returns',
        items: [
          { q: 'How much is shipping?', a: 'It depends on your country, the weight and the size. For a 3 kg parcel, count on $55 to $80 in most of Europe, $35 to $55 to the UK and $80 to $120 to the US with our 20% off code Fashionsea.', link: 'shipping' },
          { q: 'How long does it take?', a: 'First the shop sends the item to the warehouse. After you pay for shipping, most lines take 5 to 20 days. Sea lines are cheaper but take over a month.' },
          { q: 'Can I see my item before it ships?', a: 'Yes. The warehouse adds photos when it arrives. Kakobuy checks the look, style and size, but not whether it is authentic or how well it works, so look closely yourself.' },
          { q: 'Can I return something?', a: 'Ask Kakobuy within 5 days after it arrives at the warehouse, or within 14 days for an exchange. The shop has to agree, and the cost of sending it back can come off your refund. Check the photos before you ship.' },
          { q: 'What about customs and tax?', a: 'Your country can tax, check or stop a parcel, and Kakobuy says that risk is the buyer’s. Look up your country’s import rules before you order.' },
        ],
      },
      {
        title: 'About this site',
        items: [
          { q: 'Are you connected to the brands?', a: 'No. Fashion Sea is not connected to or approved by any brand. Items come from independent shops, and we can’t confirm that a piece is an official product.' },
          { q: 'Do you earn money from this?', a: 'Yes. BUY and sign-up links are affiliate links: Kakobuy can pay us a commission. It adds nothing to your price.' },
          { q: 'An item is sold out or the link is dead', a: 'Tap the flag on the item to report it, and we’ll look at it.' },
          { q: 'What do you save about me?', a: 'We count visits and taps on BUY without your name. To avoid counting twice, we keep a scrambled code made from your connection for two days. Favourites stay in your browser.' },
          { q: 'How do I reach you?', a: 'Ask in our Discord server.', link: 'discord' },
        ],
      },
    ],
  },
}

const fr: ToolsText = {
  shipping: {
    title: 'ESTIMER LA LIVRAISON',
    intro: 'Vois à peu près ce que Kakobuy demande pour envoyer ton colis, avant de commander.',
    country: 'PAYS DE LIVRAISON',
    weight: 'POIDS DU COLIS',
    total: (code) => `Compte sur, avec le code ${code}`,
    totalNote: (full) => `Le colis entier, emballage et assurance compris. Sans notre code de −20 %, valable une fois par compte : ${full}. La taille, la ligne et les tarifs Kakobuy du jour changent le prix.`,
    lines: 'PRIX PAR LIGNE AVEC LE CODE, DÈS',
    days: (a, b) => `${a} à ${b} jours`,
    source: (date) => `D’après les tarifs de Kakobuy au ${date} pour un colis de taille moyenne. Les prix changent.`,
    exact: 'Voir le prix exact sur Kakobuy',
    contents: 'Qu’y a-t-il dans le colis ?',
    contentsHow: 'Touche ce que tu commandes et on estime le poids.',
    startOver: 'Recommencer',
    goodToKnow: 'Bon à savoir',
    tips: [
      'Tu paies la livraison quand tout est arrivé à l’entrepôt Kakobuy, pas au moment de l’achat.',
      'Prépare ton haul dans ton panier Kakobuy. Un colis avec plusieurs articles coûte moins cher que plusieurs envois.',
      'Sans les boîtes à chaussures, le colis est plus léger et plus petit.',
      'Ton pays peut encore ajouter des taxes ou des frais de douane.',
    ],
    code: 'Le code Fashionsea enlève 20 % sur la livraison, une fois par compte, et seafinds enlève 15 $.',
  },
  faq: {
    title: 'FAQ',
    intro: 'Des réponses courtes pour ta première commande.',
    links: { shipping: 'Ouvrir le calculateur de livraison', howToBuy: 'Voir les étapes', discord: 'Rejoindre le Discord' },
    groups: [
      {
        title: 'Commander',
        items: [
          { q: 'C’est quoi Fashion Sea ?', a: 'Une liste de vêtements et d’accessoires. On ne vend et on n’envoie rien nous-mêmes. ACHETER ouvre l’article sur Kakobuy, où tu commandes et tu paies.' },
          { q: 'C’est quoi Kakobuy ?', a: 'Un agent d’achat en Chine. Il achète l’article à la boutique chinoise pour toi, le contrôle dans son entrepôt et l’envoie chez toi.', link: 'howToBuy' },
          { q: 'Pourquoi payer deux fois ?', a: 'Le premier paiement est pour l’article. Le deuxième est pour la livraison vers ton pays, quand tes articles sont à l’entrepôt et ont été pesés.' },
          { q: 'Les prix sont-ils définitifs ?', a: 'C’est le prix de la boutique à notre dernière vérification. Les boutiques changent leurs prix, et une taille ou une couleur peut coûter plus. Le prix sur Kakobuy est celui que tu paies.' },
          { q: 'À quoi servent les coupons et les codes ?', a: `L’inscription par notre lien donne ${COUPON_VALUE} $+ de coupons aux nouveaux comptes. Pour la livraison, Fashionsea enlève 20 % et seafinds enlève 15 $. Entre un code sur Kakobuy dans Mine → Coupon → Exchange.` },
        ],
      },
      {
        title: 'Livraison et retours',
        items: [
          { q: 'Combien coûte la livraison ?', a: 'Ça dépend du pays, du poids et de la taille. Pour un colis de 3 kg, compte 55 à 80 $ dans la plupart des pays d’Europe, 35 à 55 $ vers le Royaume-Uni et 80 à 120 $ vers les États-Unis avec notre code Fashionsea (−20 %).', link: 'shipping' },
          { q: 'Combien de temps ça prend ?', a: 'D’abord, la boutique envoie l’article à l’entrepôt. Une fois la livraison payée, la plupart des lignes prennent 5 à 20 jours. Le bateau est moins cher mais prend plus d’un mois.' },
          { q: 'Puis-je voir mon article avant l’envoi ?', a: 'Oui. L’entrepôt ajoute des photos à l’arrivée. Kakobuy contrôle l’aspect, le modèle et la taille, mais pas l’authenticité ni le fonctionnement : regarde bien toi-même.' },
          { q: 'Puis-je retourner un article ?', a: 'Demande à Kakobuy dans les 5 jours après l’arrivée à l’entrepôt, ou 14 jours pour un échange. La boutique doit être d’accord, et le retour peut être déduit du remboursement. Vérifie les photos avant l’envoi.' },
          { q: 'Et la douane et les taxes ?', a: 'Ton pays peut taxer, contrôler ou bloquer un colis, et Kakobuy dit que ce risque est pour l’acheteur. Renseigne-toi sur les règles d’importation de ton pays avant de commander.' },
        ],
      },
      {
        title: 'À propos du site',
        items: [
          { q: 'Êtes-vous liés aux marques ?', a: 'Non. Fashion Sea n’est lié à aucune marque ni approuvé par elles. Les articles viennent de boutiques indépendantes, et on ne peut pas confirmer qu’une pièce est un produit officiel.' },
          { q: 'Gagnez-vous de l’argent ?', a: 'Oui. Les liens ACHETER et d’inscription sont des liens affiliés : Kakobuy peut nous verser une commission. Ton prix ne change pas.' },
          { q: 'Un article est épuisé ou le lien est mort', a: 'Touche le drapeau sur l’article pour le signaler, et on regardera.' },
          { q: 'Que gardez-vous sur moi ?', a: 'On compte les visites et les clics sur ACHETER sans ton nom. Pour ne pas compter deux fois, on garde pendant deux jours un code brouillé tiré de ta connexion. Tes favoris restent dans ton navigateur.' },
          { q: 'Comment vous contacter ?', a: 'Pose ta question sur notre serveur Discord.', link: 'discord' },
        ],
      },
    ],
  },
}

const ru: ToolsText = {
  shipping: {
    title: 'РАСЧЁТ ДОСТАВКИ',
    intro: 'Узнай до заказа, сколько примерно Kakobuy берёт за отправку посылки.',
    country: 'СТРАНА ДОСТАВКИ',
    weight: 'ВЕС ПОСЫЛКИ',
    total: (code) => `Рассчитывай на, с кодом ${code}`,
    totalNote: (full) => `Вся посылка, с упаковкой и страховкой. Без нашего кода на −20% (один раз на аккаунт): ${full}. Цена зависит от размера, линии и тарифов Kakobuy в этот день.`,
    lines: 'ЦЕНА ПО ЛИНИЯМ С КОДОМ, ОТ',
    days: (a, b) => `${a}–${b} дней`,
    source: (date) => `По тарифам Kakobuy на ${date} для посылки среднего размера. Цены меняются.`,
    exact: 'Точная цена на Kakobuy',
    contents: 'Что в посылке?',
    contentsHow: 'Отметь, что заказываешь, и мы прикинем вес.',
    startOver: 'Сбросить',
    goodToKnow: 'Полезно знать',
    tips: [
      'Доставка оплачивается, когда всё пришло на склад Kakobuy, а не при покупке.',
      'Собирай заказ в корзине Kakobuy. Одна посылка с несколькими вещами выходит дешевле, чем несколько отдельных.',
      'Без обувных коробок посылка легче и меньше.',
      'Твоя страна может добавить налог или пошлину.',
    ],
    code: 'Код Fashionsea даёт −20% на доставку (один раз на аккаунт), а seafinds снимает $15.',
  },
  faq: {
    title: 'ВОПРОСЫ',
    intro: 'Короткие ответы для первого заказа.',
    links: { shipping: 'Открыть калькулятор доставки', howToBuy: 'Посмотреть шаги', discord: 'Зайти в Discord' },
    groups: [
      {
        title: 'Заказ',
        items: [
          { q: 'Что такое Fashion Sea?', a: 'Подборка одежды и аксессуаров. Мы сами ничего не продаём и не отправляем. Кнопка КУПИТЬ открывает товар на Kakobuy, там ты заказываешь и платишь.' },
          { q: 'Что такое Kakobuy?', a: 'Посредник в Китае. Он покупает вещь в китайском магазине, проверяет её на складе и отправляет тебе домой.', link: 'howToBuy' },
          { q: 'Почему платить нужно дважды?', a: 'Первый платёж за товар. Второй за доставку в твою страну, когда вещи уже на складе и взвешены.' },
          { q: 'Цены окончательные?', a: 'Это цена магазина на момент нашей проверки. Магазины меняют цены, а отдельный размер или цвет может стоить дороже. Платишь ты цену, которую видишь на Kakobuy.' },
          { q: 'Что дают купоны и коды?', a: `Регистрация по нашей ссылке даёт новым аккаунтам купоны на $${COUPON_VALUE}+. На доставку Fashionsea даёт −20%, а seafinds снимает $15. Код вводится на Kakobuy: Mine → Coupon → Exchange.` },
        ],
      },
      {
        title: 'Доставка и возврат',
        items: [
          { q: 'Сколько стоит доставка?', a: 'Зависит от страны, веса и размера. Посылка 3 кг обойдётся в $55–80 в большинство стран Европы, $35–55 в Великобританию и $80–120 в США с нашим кодом Fashionsea (−20%).', link: 'shipping' },
          { q: 'Сколько это занимает?', a: 'Сначала магазин отправляет вещь на склад. После оплаты доставки большинство линий идут 5–20 дней. Морем дешевле, но больше месяца.' },
          { q: 'Можно увидеть вещь до отправки?', a: 'Да. Склад добавляет фото, когда она приходит. Kakobuy проверяет внешний вид, модель и размер, но не подлинность и не работу вещи, поэтому смотри внимательно сам.' },
          { q: 'Можно вернуть товар?', a: 'Напиши Kakobuy в течение 5 дней после прихода на склад, а для обмена в течение 14 дней. Магазин должен согласиться, а обратную пересылку могут вычесть из возврата. Проверь фото до отправки.' },
          { q: 'А таможня и налоги?', a: 'Твоя страна может обложить посылку налогом, проверить её или задержать. Kakobuy пишет, что этот риск несёт покупатель. Узнай правила ввоза в своей стране до заказа.' },
        ],
      },
      {
        title: 'О сайте',
        items: [
          { q: 'Вы связаны с брендами?', a: 'Нет. Fashion Sea не связан с брендами и не одобрен ими. Вещи продают независимые магазины, и мы не можем подтвердить, что вещь официальная.' },
          { q: 'Вы на этом зарабатываете?', a: 'Да. Ссылки КУПИТЬ и ссылки на регистрацию партнёрские: Kakobuy может платить нам комиссию. Для тебя цена не растёт.' },
          { q: 'Товар закончился или ссылка не работает', a: 'Нажми на флажок на товаре, чтобы сообщить, и мы посмотрим.' },
          { q: 'Что вы храните обо мне?', a: 'Мы считаем посещения и нажатия КУПИТЬ без имени. Чтобы не посчитать дважды, два дня храним зашифрованный код, полученный из твоего подключения. Избранное остаётся в твоём браузере.' },
          { q: 'Как с вами связаться?', a: 'Напиши на нашем сервере Discord.', link: 'discord' },
        ],
      },
    ],
  },
}

const pl: ToolsText = {
  shipping: {
    title: 'KOSZT WYSYŁKI',
    intro: 'Sprawdź przed zamówieniem, ile mniej więcej Kakobuy bierze za wysłanie paczki.',
    country: 'KRAJ DOSTAWY',
    weight: 'WAGA PACZKI',
    total: (code) => `Licz się z kwotą, z kodem ${code}`,
    totalNote: (full) => `Cała paczka, z pakowaniem i ubezpieczeniem. Bez naszego kodu −20% (raz na konto): ${full}. Cena zależy od rozmiaru, linii i stawek Kakobuy w danym dniu.`,
    lines: 'CENA KAŻDEJ LINII Z KODEM, OD',
    days: (a, b) => `${a}–${b} dni`,
    source: (date) => `Według stawek Kakobuy z dnia ${date} dla paczki średniej wielkości. Ceny się zmieniają.`,
    exact: 'Sprawdź dokładną cenę na Kakobuy',
    contents: 'Co jest w paczce?',
    contentsHow: 'Dotknij tego, co zamawiasz, a oszacujemy wagę.',
    startOver: 'Wyczyść',
    goodToKnow: 'Warto wiedzieć',
    tips: [
      'Za wysyłkę płacisz, gdy wszystko dotrze do magazynu Kakobuy, a nie przy zakupie.',
      'Kompletuj haul w koszyku Kakobuy. Jedna paczka z kilkoma rzeczami kosztuje mniej niż kilka osobnych.',
      'Bez pudełek po butach paczka jest lżejsza i mniejsza.',
      'Twój kraj może doliczyć podatek lub cło.',
    ],
    code: 'Kod Fashionsea daje −20% na wysyłkę (raz na konto), a seafinds odejmuje 15 $.',
  },
  faq: {
    title: 'FAQ',
    intro: 'Krótkie odpowiedzi przed pierwszym zamówieniem.',
    links: { shipping: 'Otwórz kalkulator wysyłki', howToBuy: 'Zobacz kroki', discord: 'Dołącz do Discorda' },
    groups: [
      {
        title: 'Zamawianie',
        items: [
          { q: 'Czym jest Fashion Sea?', a: 'Listą ubrań i dodatków. Sami niczego nie sprzedajemy ani nie wysyłamy. KUP otwiera produkt na Kakobuy i tam zamawiasz oraz płacisz.' },
          { q: 'Czym jest Kakobuy?', a: 'Pośrednikiem zakupowym w Chinach. Kupuje rzecz w chińskim sklepie, sprawdza ją w magazynie i wysyła do ciebie.', link: 'howToBuy' },
          { q: 'Dlaczego płacę dwa razy?', a: 'Pierwsza płatność jest za produkt. Druga za wysyłkę do twojego kraju, gdy rzeczy są już w magazynie i zostały zważone.' },
          { q: 'Czy ceny są ostateczne?', a: 'To cena sklepu z naszego ostatniego sprawdzenia. Sklepy zmieniają ceny, a rozmiar lub kolor może kosztować więcej. Płacisz cenę widoczną na Kakobuy.' },
          { q: 'Co dają kupony i kody?', a: `Rejestracja z naszego linku daje nowym kontom kupony na ${COUPON_VALUE} $+. Na wysyłkę Fashionsea daje −20%, a seafinds odejmuje 15 $. Kod wpisujesz na Kakobuy: Mine → Coupon → Exchange.` },
        ],
      },
      {
        title: 'Wysyłka i zwroty',
        items: [
          { q: 'Ile kosztuje wysyłka?', a: 'Zależy od kraju, wagi i rozmiaru. Za paczkę 3 kg zapłacisz 55–80 $ do większości krajów Europy, 35–55 $ do Wielkiej Brytanii i 80–120 $ do USA z naszym kodem Fashionsea (−20%).', link: 'shipping' },
          { q: 'Ile to trwa?', a: 'Najpierw sklep wysyła rzecz do magazynu. Po opłaceniu wysyłki większość linii trwa 5–20 dni. Statkiem jest taniej, ale ponad miesiąc.' },
          { q: 'Czy zobaczę produkt przed wysyłką?', a: 'Tak. Magazyn dodaje zdjęcia po przyjęciu. Kakobuy sprawdza wygląd, model i rozmiar, ale nie autentyczność ani działanie, więc obejrzyj je dokładnie.' },
          { q: 'Czy mogę coś zwrócić?', a: 'Napisz do Kakobuy w ciągu 5 dni od przyjęcia do magazynu, a przy wymianie w ciągu 14 dni. Sklep musi się zgodzić, a koszt odesłania może obniżyć zwrot. Sprawdź zdjęcia przed wysyłką.' },
          { q: 'A cło i podatki?', a: 'Twój kraj może opodatkować, sprawdzić lub zatrzymać paczkę, a Kakobuy pisze, że to ryzyko ponosi kupujący. Sprawdź przepisy importowe swojego kraju przed zamówieniem.' },
        ],
      },
      {
        title: 'O stronie',
        items: [
          { q: 'Czy jesteście związani z markami?', a: 'Nie. Fashion Sea nie jest związane z żadną marką ani przez nią zatwierdzone. Rzeczy pochodzą z niezależnych sklepów i nie możemy potwierdzić, że to oficjalny produkt.' },
          { q: 'Czy na tym zarabiacie?', a: 'Tak. Linki KUP i linki do rejestracji są afiliacyjne: Kakobuy może wypłacić nam prowizję. Twoja cena się nie zmienia.' },
          { q: 'Produkt jest wyprzedany albo link nie działa', a: 'Dotknij flagi na produkcie, aby go zgłosić, a sprawdzimy.' },
          { q: 'Co o mnie zapisujecie?', a: 'Liczymy wizyty i dotknięcia KUP bez twojego imienia. Aby nie liczyć dwa razy, przez dwa dni trzymamy zaszyfrowany kod z twojego połączenia. Ulubione zostają w twojej przeglądarce.' },
          { q: 'Jak się z wami skontaktować?', a: 'Napisz na naszym serwerze Discord.', link: 'discord' },
        ],
      },
    ],
  },
}

export const TOOLS_TEXT: Record<Lang, ToolsText> = { en, fr, ru, pl }

export function useToolsText(): ToolsText {
  return TOOLS_TEXT[usePrefs().lang]
}
