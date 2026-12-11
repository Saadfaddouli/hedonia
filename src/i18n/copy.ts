import { FAMILY_PLATES, type FamilyPlate } from '../lib/catalog';
import { mediaUrl } from '../lib/media';
import type { Lang } from './locale';

const PLATES_EN: Record<string, Partial<FamilyPlate>> = {
  'paisley-cachemire': {
    nav: 'Paisley Cashmere Square',
    lines: ['Paisley', 'Cashmere Square'],
    body: 'The paisley returns this year as a cashmere square, cut like a **bandana**. Strong drawing, vivid colour, an easy elegance: fine arabesques and wide curves dress the boxes like a precious scarf. Filled with exceptional chocolates, they stay long after the last piece.',
  },
  'green-sage': {
    nav: 'Green Sage',
    lines: ['Green Sage', 'Paisley'],
    body: 'Quiet and cool, Green Sage paints metal in a soft sage green. Cocoon, clover, pebble or drape: the compartment trays borrow their shapes from nature, as paisley itself was born from a curved leaf. Chocolates, sugared almonds and sweets sit in them with a light hand.',
  },
  'saffron-honey': {
    nav: 'Saffron & Honey',
    lines: ['Saffron & Honey'],
    body: 'Saffron gold and honey amber. Coupes, trays and stands in onyx-effect resin, with veins that echo the paisley curve. Generous, organic forms hold chocolates and sweets. Each piece is unique, and it stays after the party.',
  },
  pierrot: {
    nav: 'Pierrot',
    lines: ['Pierrot', 'collection'],
    body: 'Black and white stripes, natural wood, flashes of red. The collection takes its cue from Pierrot, the dreaming poet with a painted tear — a tear that rhymes with the paisley drop. Compartment trays, a turning tray and festive coupes set chocolates on stage.',
  },
  'collection-privee': {
    nav: 'Private Collection',
    lines: ['Private', 'Collection'],
    body: 'The height of the house. Private Collection joins exceptional leather and hand-woven raffia, the pairing of the great luxury houses. Watch boxes, jewel cases, trays and caskets, each made as an object, to hold the finest chocolates. A rare gift.',
  },
  'art-paon': {
    nav: 'ART Collection',
    lines: ['ART Collection'],
    sub: 'The Peacock and the Feather',
    body: 'For Ramadan, The Peacock and the Feather honours the peacock, a sign of beauty in the palaces of the East. Emerald, turquoise and gold feathers dress trays, boxes and coupes. Two motifs, the Peacock and the Feather, for the f’tour table — and long after the holy month.',
  },
  'paisley-trays': {
    nav: 'Paisley Trays',
    lines: ['Paisley Trays'],
    body: 'Paisley on metal trays, in clear, festive colour. Mandala, bandana or arabesque: each model keeps the curves. From a single tray to a two-tier stand, they set out chocolates and sweets, then remain as objects in the room.',
  },
  'clair-de-lune': {
    nav: 'Clair de Lune',
    lines: ['Clair de Lune'],
    sub: 'Ramadan edition',
    body: 'Hilal, the crescent that opens Ramadan, shapes this edition for sharing. Silver crescents, coupes, bonbonnières, sinias and trays of arabesques for the f’tour table. Filled with exceptional chocolates, they honour your guests through the holy month, and they stay.',
  },
  'emerald-amber': {
    nav: 'Emerald & Amber',
    lines: ['Emerald &', 'Amber'],
    body: 'Deep emerald and smoked amber. Emerald & Amber works glass in the precious tones of old paisley shawls. Shells, corollas and coupes with a waved rim take up those generous curves in a bright, lucid material.',
  },
  'etuis-signature': {
    nav: 'Signature Boxes',
    lines: ['Signature', 'Boxes'],
    body: 'Marked with the house H in copper gilt, the Signature cases and boxes are the emblem of Hédonia. Red cases in every shade, boxes filled with exceptional chocolates: from a small attention to a large casket. Chocolates, Équinoxe, caramel sugared almonds or marrons glacés.',
  },
  'epicerie-fine': {
    nav: 'Fine Grocery',
    lines: ['Fine Grocery'],
    sub: 'Gourmet hampers',
    note: 'By budget',
    body: 'A gourmet gift is meant to be shared. The fine-grocery hampers gather what the house loves most: exceptional teas and coffees, sweets of the East, foie gras and refined condiments. Each hamper is composed, wrapped, and ready to give.',
  },
};

export function plateFor(id: string, lang: Lang): FamilyPlate | undefined {
  const fr = FAMILY_PLATES[id];
  if (!fr || lang === 'fr') return fr;
  // ES : base EN (contenu catalogue) jusqu’à traduction éditoriale dédiée.
  return { ...fr, ...PLATES_EN[id] };
}

export type OpeningEssay = {
  id: string;
  brand?: string;
  brandFace?: 'block' | 'script' | 'plain';
  logo?: { src: string; width: number; height: number };
  kicker?: string;
  title: string;
  titleFace?: 'rye' | 'sans' | 'script';
  paragraphs: string[];
};

const OPENING_FR: OpeningEssay[] = [
  {
    id: 'paisley',
    title: 'Paisley Collection',
    titleFace: 'rye',
    paragraphs: [
      'Il traverse les siècles, les cultures et les continents sans jamais perdre de son élégance. Né des traditions persanes, le motif Paisley a voyagé à travers le monde, de l’Orient à l’Europe, pour devenir une véritable icône du style.',
      'Tour à tour bohème, romantique, baroque ou sophistiqué, ce motif emblématique séduit par ses courbes généreuses et ses arabesques délicates. Il raconte une histoire, évoque un héritage et incarne un art de vivre où tradition et créativité se rencontrent.',
      'Aujourd’hui, le Paisley traverse les tendances et s’impose comme un intemporel de la création contemporaine. Réinterprété, modernisé et décliné à l’infini, il inspire aussi bien la mode que l’art de vivre.',
      'Pour sa Collection 2027, Hédonia s’approprie cet univers et en fait le fil conducteur de son univers de fêtes. Motifs, couleurs, matières et mises en scène habillent nos coffrets pour imaginer une collection cadeau libre, audacieuse et résolument dans l’air du temps.',
    ],
  },
  {
    id: 'valrhona',
    brand: 'VALRHONA',
    brandFace: 'block',
    kicker: 'Imaginons le meilleur du chocolat®',
    title: 'L’art du bonbon de chocolat',
    titleFace: 'sans',
    paragraphs: [
      'Depuis plus de cent ans, Valrhona imagine le meilleur du chocolat depuis Tain-l’Hermitage, au cœur de la vallée du Rhône. Ses bonbons de chocolat y sont créés et fabriqués dans ses propres ateliers, et la plupart sont confectionnés à la main : ganaches et pralinés coulés à la main, intérieurs découpés à la guitare, décors appliqués un à un. Chaque bonbon devient ainsi une petite pièce unique, alliant finesse, savoir-faire artisanal et innovation.',
      'Fidèle à sa mission, « Ensemble, faisons du bien avec du bon », la maison s’engage pour une filière cacao juste et durable. Certifiée B Corporation® depuis 2020, elle compte parmi les entreprises les plus engagées au monde.',
    ],
  },
  {
    id: 'lakrids',
    kicker: 'Danish Confectionery',
    brand: 'LAKRIDS BY BÜLOW',
    brandFace: 'plain',
    logo: { src: '/images/brands/lakrids-by-bulow.webp', width: 851, height: 128 },
    title: 'Leader Mondial de la Réglisse et Réglisse Chocolatée',
    titleFace: 'sans',
    paragraphs: [
      'Partagez votre amour pour la réglisse de la manière la plus raffinée. Notre boîte de sélection vous permet, à vous et à vos invités, de savourer nos variantes de réglisse enrobées de chocolat A, B, C, D, E ; édition anniversaire, The Classic et notre édition limitée Gold. C’est le cadeau idéal pour choyer vos proches.',
      'LAKRIDS BY BÜLOW, c’est la joie de partager et de donner. Quelle que soit la saison et l’occasion, notre confiserie danoise, fabriquée avec amour à Copenhague, est le cadeau idéal lorsque vous voulez vraiment provoquer un sourire sur le visage de quelqu’un.',
    ],
  },
  {
    id: 'dream',
    brand: 'Dream of Truffles',
    brandFace: 'script',
    title: 'Dream of Sweden',
    titleFace: 'script',
    paragraphs: [
      'Dream of Sweden est une marque suédoise spécialisée dans la fabrication de truffes chocolatées haut de gamme, mettant en avant le savoir-faire scandinave dans l’art de la confiserie. Les truffes de Dream of Sweden se distinguent par leur texture fondante, leur intensité en cacao, et leur qualité exceptionnelle, offrant une expérience gustative unique aux amateurs de chocolat.',
      'Inspirées par la nature nordique, les recettes de Dream of Sweden sont élaborées avec des ingrédients soigneusement sélectionnés, souvent issus de sources durables, et sans compromis sur la qualité. Chaque truffe est conçue pour capturer la richesse du chocolat tout en étant délicatement équilibrée en arômes, reflétant l’harmonie et la pureté du terroir suédois.',
      'Le design épuré des emballages et le souci du détail dans chaque produit témoignent de l’héritage suédois de la marque, mariant tradition et modernité. Dream of Sweden est devenue une référence pour ceux qui recherchent une touche de luxe scandinave et une expérience gustative raffinée dans l’univers des truffes au chocolat.',
    ],
  },
];

const OPENING_EN: Record<string, Partial<OpeningEssay>> = {
  paisley: {
    title: 'Paisley Collection',
    paragraphs: [
      'It crosses centuries, cultures and continents without ever losing its elegance. Born of Persian traditions, the Paisley motif travelled the world, from East to Europe, to become a true icon of style.',
      'Bohemian, romantic, baroque or sophisticated in turn, this emblematic motif seduces with its generous curves and delicate arabesques. It tells a story, evokes a heritage, and embodies a way of living where tradition and creativity meet.',
      'Today, Paisley moves through trends and stands as a timeless of contemporary creation. Reinterpreted, modernised and endlessly varied, it inspires fashion as much as the art of living.',
      'For its 2027 Collection, Hédonia claims this world and makes it the thread of its festive universe. Motifs, colours, materials and stagings dress our boxes into a gift collection that is free, bold and of its time.',
    ],
  },
  valrhona: {
    title: 'The art of the chocolate bonbon',
    kicker: 'Imagining the best of chocolate®',
    paragraphs: [
      'For more than a hundred years, Valrhona has imagined the best of chocolate from Tain-l’Hermitage, in the heart of the Rhône valley. Its chocolate bonbons are created and made in its own workshops, and most are finished by hand: ganaches and pralines poured by hand, centres cut on the guitar, décors applied one by one. Each bonbon becomes a small unique piece, joining finesse, craft and innovation.',
      'True to its mission, “Together, let’s do good with what is good”, the house works for a fair and lasting cocoa chain. A B Corporation® since 2020, it ranks among the most committed companies in the world.',
    ],
  },
  lakrids: {
    title: 'World Leader in Liquorice and Chocolate Liquorice',
    paragraphs: [
      'Share your love of liquorice in the most refined way. Our selection box lets you and your guests taste our chocolate-coated liquorice variants A, B, C, D, E; anniversary edition, The Classic and our limited Gold edition. The ideal gift to spoil those close to you.',
      'LAKRIDS BY BÜLOW is the joy of sharing and giving. Whatever the season or occasion, our Danish confectionery, made with love in Copenhagen, is the gift when you truly want to put a smile on someone’s face.',
    ],
  },
  dream: {
    paragraphs: [
      'Dream of Sweden is a Swedish house specialising in high-end chocolate truffles, putting Scandinavian craft forward in the art of confectionery. Its truffles stand out for their melting texture, cocoa intensity and exceptional quality — a unique tasting for chocolate lovers.',
      'Inspired by Nordic nature, the recipes use carefully chosen ingredients, often from lasting sources, with no compromise on quality. Each truffle captures the richness of chocolate while staying finely balanced in aroma, reflecting the harmony and purity of the Swedish terroir.',
      'The clean packaging design and care in every product speak to the Swedish heritage of the brand, joining tradition and modernity. Dream of Sweden has become a reference for those seeking a touch of Scandinavian luxury and a refined tasting in the world of chocolate truffles.',
    ],
  },
};

export type OpeningTriptychCell = {
  src: string;
  alt: string;
  title: string;
  familyId: string;
};

export type OpeningSpread = {
  kind: 'triptych';
  page: number;
  cells: OpeningTriptychCell[];
};

/** Essais marques — pour pages maison (plus dans le catalogue). */
export function brandEssay(id: string, lang: Lang): OpeningEssay | undefined {
  const fr = OPENING_FR.find((e) => e.id === id);
  if (!fr) return undefined;
  if (lang === 'fr') return fr;
  return { ...fr, ...OPENING_EN[id] } as OpeningEssay;
}

/** Ouverture catalogue : triptyque familles seul (pas de pages marques PDF). */
export function openingSpreads(lang: Lang): OpeningSpread[] {
  const en = lang === 'en';
  return [
    {
      kind: 'triptych',
      page: 1,
      cells: [
        {
          familyId: 'green-sage',
          src: mediaUrl('/catalogue/sheets/sheet-013.jpg'),
          alt: en ? 'Green Sage' : 'Green Sage',
          title: 'Green Sage',
        },
        {
          familyId: 'paisley-cachemire',
          src: mediaUrl('/catalogue/sheets/sheet-009.jpg'),
          alt: en ? 'Paisley Carré de Cachemire' : 'Paisley Carré de Cachemire',
          title: en ? 'Paisley' : 'Paisley',
        },
        {
          familyId: 'saffron-honey',
          src: mediaUrl('/catalogue/sheets/sheet-023.jpg'),
          alt: en ? 'Saffron & Honey' : 'Saffron & Honey',
          title: en ? 'Saffron & Honey' : 'Saffron & Honey',
        },
      ],
    },
  ];
}

export function imageAlt(name: string, family: string, lang: Lang) {
  if (lang === 'en') return `${name}, ${family} — Hedonia Fine Grocery, Casablanca`;
  if (lang === 'es') return `${name}, ${family} — Hedonia Ultramarinos Finos, Casablanca`;
  return `${name}, ${family} — Hédonia Épicerie Fine, Casablanca`;
}

/** Nom SEO stable, lisible, sans renommer le fichier servi. */
export function imageSeoName(name: string, family: string) {
  return `hedonia-${name}-${family}-casablanca`
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 96);
}

const UI = {
  fr: {
    cart: 'Panier',
    close: 'Fermer',
    families: 'Familles',
    opening: 'Ouverture',
    discover: 'Découvrir',
    discoverLine: 'Découvrez notre nouvelle collection 2026-27',
    openingCover: 'Hédonia — couverture catalogue 2026-2027',
    syncFail: 'Synchronisation momentanément impossible.',
    brandFine: 'Hédonia · Épicerie fine',
    empty: 'Le panier est vide.',
    selection: 'Votre sélection',
    remove: 'Retirer',
    clear: 'Vider',
    total: 'Total',
    qty: 'Quantité',
    sync: 'Synchronisation…',
    note: 'Devis et livraison — confirmation par l’équipe Hédonia.',
    checkout: 'Continuer',
    viewBag: 'Voir mon panier',
    addingCart: 'Ajout en cours…',
    addedCart: 'Ajouté au panier',
    shipOffer: 'La livraison à Casablanca est offerte ! jusqu’au 31/12',
    stepBag: 'Panier',
    stepShip: 'Livraison',
    stepPay: 'Paiement',
    continueShopping: 'Continuez mes achats',
    authGoogle: 'Continuer avec Google',
    authEmail: 'Créer un compte',
    authLogin: 'Se connecter',
    authOr: 'ou',
    fieldMessage: 'Message carte',
    fieldMessageHint: 'Quelques mots pour accompagner le geste…',
    giftToggle: 'C’est un cadeau',
    giftRecipient: 'Nom du destinataire',
    giftRecipientPhone: 'Téléphone du destinataire',
    giftHidePrices: 'Ne pas joindre les prix',
    giftTo: 'Destinataire',
    needRecipient: 'Indiquez le nom du destinataire.',
    needRecipientPhone: 'Numéro du destinataire invalide.',
    saveAddress: 'Enregistrer cette adresse',
    quoteTitle: 'Devis',
    quoteClient: 'Client',
    quoteItem: 'Désignation',
    quotePayHint: 'Paiement sur place, chèque ou virement.',
    quoteTime: 'Heure',
    amountHt: 'Total HT',
    amountTva: 'TVA 20 %',
    fxEquiv: 'Soit {amount}',
    fxRate: 'Taux {rate}',
    payHow: 'Paiement',
    payOnsite: 'Récupérer à la boutique',
    payOnsiteHint: 'Sur place',
    payOnsiteRow: 'À la remise de la commande',
    payCheque: 'Chèque',
    payChequeHint: 'À l’ordre d’Hédonia',
    payTransfer: 'Virement',
    payTransferHint: 'RIB indiqué sur le devis',
    sheetLoading: 'En cours…',
    goOn: 'Continuer',
    courierRow: 'Offert',
    parcelRow: 'Dès {amount}',
    fieldIceOpt: 'ICE · facultatif',
    poOptional: 'Joindre le bon de commande',
    poMention: 'À reporter sur le bon · facultatif',
    payWireTo: 'Virement à',
    poUpload: 'Bon de commande',
    poUploadHint: 'PDF ou image',
    poHint: 'Indiquez le n° {ref} et le total {total} sur le bon.',
    needPo: 'Bon de commande requis.',
    distanceToShop: '{km} km · Hédonia',
    orderEyebrow: 'Hédonia',
    orderTitle: 'Panier',
    orderDone: 'Votre demande est enregistrée',
    orderDoneLine: 'La maison a bien reçu votre panier.',
    orderDoneCall:
      'Un chargé vous contactera au {phone} pour assurer votre livraison.',
    orderNext: 'Suivant — document',
    orderBackStep: 'Retour',
    orderReview: 'Vérifier & confirmer',
    orderPrint: 'Imprimer le document',
    orderDownload: 'Télécharger / PDF',
    orderRef: 'Référence',
    orderSummary: 'Récapitulatif',
    orderContact: 'Contact',
    orderPlace: 'Lieu',
    orderPieces: 'Sélection',
    receive: 'Réception',
    modeCourier: 'Coursier',
    modePickup: 'Boutique',
    modeParcel: 'Colis',
    modeCourierFull: 'Coursier de proximité',
    modePickupFull: 'Retrait en boutique',
    modeParcelFull: 'Colis, autre ville',
    modeFree: 'Offert',
    modeShop: 'Retrait',
    modeFeeLater: 'À confirmer',
    courierHint: 'Coursier offert, Casablanca et alentours.',
    parcelHint: 'Le frais de colis est confirmé par la maison.',
    parcelFee: 'Livraison colis',
    parcelFrom: 'dès {amount}',
    shopHours: 'Ouvert 9h30 – 19h30',
    shopMap: 'Voir sur la carte',
    forWhom: 'Pour',
    person: 'Particulier',
    company: 'Société',
    fieldName: 'Nom et prénom',
    fieldCompany: 'Nom de la société',
    fieldPhone: 'Téléphone',
    fieldIce: 'ICE',
    fieldIceHint: 'Identifiant commun de l’entreprise',
    wantInvoice: 'Je souhaite une facture',
    totalTtc: 'Total TTC',
    printPdf: 'Document PDF',
    printTitle: 'Panier Hédonia',
    clubTeaser: 'Carte fidélité',
    clubLine: 'Débloquez votre e-carte fidélité & cumulez des points à chaque achat, en ligne ou en boutique',
    clubOfferShort: 'Tampon ×2',
    clubActivate: 'Ouvrir ma carte',
    clubAsk: 'Demander ma carte',
    clubAsideTitle: 'Au 10ᵉ achat, un coffret de chocolats offert',
    clubDone: 'Votre carte est ouverte.',
    clubSkip: 'Plus tard',
    clubPostTitle: 'Carte fidélité — tampon ×2',
    clubPostLine: '10 achats, le coffret signature offert.',
    persoTitle: 'Votre logo',
    persoSoon: 'Bientôt',
    persoSoonLine: 'La personnalisation en ligne de vos cadeaux arrive bientôt.',
    persoContact: 'Pour un logo sur mesure dès maintenant — la maison.',
    persoCall: 'Appeler',
    persoMail: 'Nous contacter',
    persoLine: 'Votre logo sur la boîte. Sur devis.',
    persoUpload: 'Ajouter un logo',
    persoChangeLogo: 'Changer le logo',
    persoQuote: 'Demander un devis',
    persoDone: 'Demande reçue — la maison vous rappelle.',
    newsletterTeaser: 'Newsletter',
    newsletterLine: 'Nouveautés et invitations privées.',
    unlockTeaser: 'Maison',
    unlockLine: 'Personnalisation, conservation, cadeaux d’affaires.',
    place: 'Lieu',
    byAddress: 'Adresse',
    myLocation: 'Ma localisation',
    fieldAddress: 'Adresse de livraison',
    fieldCity: 'Ville',
    useLocation: 'Prendre ma position',
    locating: 'Position…',
    locFail: 'Position refusée. Écrivez l’adresse.',
    needName: 'Nom requis.',
    needCompany: 'Société requise.',
    needPhone: 'Téléphone requis.',
    needAddress: 'Adresse requise.',
    needIce: 'ICE requis pour la facture société.',
    needIceFormat: 'ICE Maroc : 15 chiffres.',
    needGeo: 'Position requise.',
    savePdf: 'Enregistrer PDF',
    savingPdf: 'PDF…',
    savePdfNeed: 'Nom et téléphone requis pour le PDF.',
    confirm: 'Confirmer',
    sending: 'Envoi…',
    sendFail: 'Envoi impossible.',
    add: 'Ajouter',
    pieces: (n: number) => `${n} pièce${n > 1 ? 's' : ''}`,
    dim: 'Dim',
    ref: 'Réf',
    gift: 'Idées cadeaux',
    house: 'La maison',
    catalogue: 'Catalogue',
    brandSite: 'Découvrir sur',
    view: 'Voir dans le catalogue',
    same: 'Vous aimerez aussi',
    piecesTitle: 'Pièces',
    other: 'Autres familles',
    priceWord: 'Prix',
    inShop: 'Prix du catalogue, à retirer en boutique.',
    byBudget: 'Par budget',
    inRange: (n: number) => `${n} pièce${n > 1 ? 's' : ''} dans cette fourchette.`,
    fillEpicerie: 'Assortiment épicerie fine',
    fillEtui: 'Étui signature',
    skip: 'Aller au catalogue',
    search: 'Rechercher',
    find: 'Rechercher un coffret',
    addCart: 'Ajouter au panier',
    chooseFormat: 'Choisir le format',
    otherFormats: 'Autres formats disponibles',
    zoom: 'Agrandir l’image',
    fulfillTitle: 'Livraison & retrait',
    fulfillHome: 'Livraison à domicile — Tout le Maroc',
    fulfillHomeStatus: 'Disponible — confirmation sous 24 h',
    fulfillPickup: 'Retrait boutique',
    fulfillPickupStatus: 'Disponible — 29, rue Imam Alloussi',
    fulfillPickupLink: 'Voir les horaires boutique',
    fulfillCourier: 'Livraison coursier — Casablanca & environs',
    fulfillCourierStatus: 'Disponible — coursier de proximité offert',
    fulfillAvailable: 'Disponible',
    fulfillShort: 'Coursier offert à Casablanca · Retrait boutique · Maroc sous 24 h',
  },
  en: {
    cart: 'Bag',
    close: 'Close',
    families: 'Families',
    opening: 'Opening',
    discover: 'Discover',
    discoverLine: 'Discover our new 2026-27 collection',
    openingCover: 'Hedonia — 2026-2027 catalogue cover',
    syncFail: 'Sync temporarily unavailable.',
    brandFine: 'Hedonia · Fine grocery',
    empty: 'The bag is empty.',
    selection: 'Your selection',
    remove: 'Remove',
    clear: 'Clear',
    total: 'Total',
    qty: 'Quantity',
    sync: 'Syncing…',
    note: 'Quote and delivery — confirmed by the Hédonia team.',
    checkout: 'Continue',
    viewBag: 'View my bag',
    addingCart: 'Adding…',
    addedCart: 'Added to bag',
    shipOffer: 'Casablanca delivery is free! until 31/12',
    stepBag: 'Bag',
    stepShip: 'Delivery',
    stepPay: 'Payment',
    continueShopping: 'Continue shopping',
    authGoogle: 'Continue with Google',
    authEmail: 'Create an account',
    authLogin: 'Sign in',
    authOr: 'or',
    fieldMessage: 'Card message',
    fieldMessageHint: 'A few words to accompany the gesture…',
    giftToggle: 'This is a gift',
    giftRecipient: 'Recipient’s name',
    giftRecipientPhone: 'Recipient’s phone',
    giftHidePrices: 'Do not include prices',
    giftTo: 'Recipient',
    needRecipient: 'Please enter the recipient’s name.',
    needRecipientPhone: 'Invalid recipient phone number.',
    saveAddress: 'Save this address',
    quoteTitle: 'Quote',
    quoteClient: 'Client',
    quoteItem: 'Item',
    quotePayHint: 'Pay in store, by cheque or bank transfer.',
    quoteTime: 'Time',
    amountHt: 'Excl. tax',
    amountTva: 'VAT 20%',
    fxEquiv: 'Approx. {amount}',
    fxRate: 'Rate {rate}',
    payHow: 'Payment',
    payOnsite: 'Collect in boutique',
    payOnsiteHint: 'On site',
    payCheque: 'Cheque',
    payChequeHint: 'Payable to Hédonia',
    payTransfer: 'Transfer',
    payTransferHint: 'Bank details on the quote',
    payOnsiteRow: 'On handover of the order',
    sheetLoading: 'Loading…',
    goOn: 'Continue',
    courierRow: 'Free',
    parcelRow: 'From {amount}',
    fieldIceOpt: 'ICE · optional',
    poOptional: 'Attach the purchase order',
    poMention: 'Mention on the PO · optional',
    payWireTo: 'Transfer to',
    poUpload: 'Purchase order',
    poUploadHint: 'PDF or image',
    poHint: 'Mention quote {ref} and total {total} on the PO.',
    needPo: 'Purchase order required.',
    distanceToShop: '{km} km · Hédonia',
    orderEyebrow: 'Hedonia',
    orderTitle: 'Bag',
    orderDone: 'Your request is registered',
    orderDoneLine: 'The house has received your bag.',
    orderDoneCall: 'An advisor will call you on {phone} to arrange delivery.',
    orderNext: 'Next — document',
    orderBackStep: 'Back',
    orderReview: 'Review & confirm',
    orderPrint: 'Print document',
    orderDownload: 'Download / PDF',
    orderRef: 'Reference',
    orderSummary: 'Summary',
    orderContact: 'Contact',
    orderPlace: 'Place',
    orderPieces: 'Selection',
    receive: 'Delivery',
    modeCourier: 'Courier',
    modePickup: 'Boutique',
    modeParcel: 'Parcel',
    modeCourierFull: 'Nearby courier',
    modePickupFull: 'Collect in the shop',
    modeParcelFull: 'Parcel, other city',
    modeFree: 'Free',
    modeShop: 'Pickup',
    modeFeeLater: 'To confirm',
    courierHint: 'Courier included, Casablanca and nearby.',
    parcelHint: 'The parcel fee is confirmed by the house.',
    parcelFee: 'Parcel delivery',
    parcelFrom: 'from {amount}',
    shopHours: 'Open 9:30 – 19:30',
    shopMap: 'View on the map',
    forWhom: 'For',
    person: 'Private',
    company: 'Company',
    fieldName: 'Full name',
    fieldCompany: 'Company name',
    fieldPhone: 'Phone',
    fieldIce: 'ICE',
    fieldIceHint: 'Company tax identifier',
    wantInvoice: 'I need an invoice',
    totalTtc: 'Total incl. tax',
    printPdf: 'PDF document',
    printTitle: 'Hedonia bag',
    clubTeaser: 'Loyalty card',
    clubLine: 'Unlock your loyalty e-card & earn points with every purchase, online or in store',
    clubOfferShort: 'Stamp ×2',
    clubActivate: 'Open my card',
    clubAsk: 'Request my card',
    clubAsideTitle: 'On your 10th purchase, a chocolate box on us',
    clubDone: 'Your card is open.',
    clubSkip: 'Later',
    clubPostTitle: 'Loyalty card — double stamp',
    clubPostLine: '10 purchases, a signature box on us.',
    persoTitle: 'Your logo',
    persoSoon: 'Soon',
    persoSoonLine: 'Online gift personalisation is coming soon.',
    persoContact: 'For a custom logo now — contact the house.',
    persoCall: 'Call',
    persoMail: 'Contact us',
    persoLine: 'Your logo on the box. On quote.',
    persoUpload: 'Add a logo',
    persoChangeLogo: 'Change logo',
    persoQuote: 'Request a quote',
    persoDone: 'Request received — the house will call you.',
    newsletterTeaser: 'Newsletter',
    newsletterLine: 'New pieces and private invitations.',
    unlockTeaser: 'House',
    unlockLine: 'Personalisation, storage, corporate gifts.',
    place: 'Place',
    byAddress: 'Address',
    myLocation: 'My location',
    fieldAddress: 'Delivery address',
    fieldCity: 'City',
    useLocation: 'Use my location',
    locating: 'Locating…',
    locFail: 'Location refused. Write the address.',
    needName: 'Name required.',
    needCompany: 'Company required.',
    needPhone: 'Phone required.',
    needAddress: 'Address required.',
    needIce: 'ICE required for a company invoice.',
    needIceFormat: 'Morocco ICE: 15 digits.',
    needGeo: 'Location required.',
    savePdf: 'Save PDF',
    savingPdf: 'PDF…',
    savePdfNeed: 'Name and phone required for PDF.',
    confirm: 'Confirm',
    sending: 'Sending…',
    sendFail: 'Could not send.',
    add: 'Add',
    pieces: (n: number) => `${n} ${n > 1 ? 'pieces' : 'piece'}`,
    dim: 'Size',
    ref: 'Ref.',
    gift: 'Gift ideas',
    house: 'The house',
    catalogue: 'Catalogue',
    brandSite: 'Discover on',
    view: 'View in the catalogue',
    same: 'You may also like',
    piecesTitle: 'Pieces',
    other: 'Other families',
    priceWord: 'Price',
    inShop: 'Catalogue prices, collected from the shop.',
    byBudget: 'By budget',
    inRange: (n: number) => `${n} ${n > 1 ? 'pieces' : 'piece'} in this range.`,
    fillEpicerie: 'Fine grocery assortment',
    fillEtui: 'Signature case',
    skip: 'Skip to the catalogue',
    search: 'Search',
    find: 'Search a box',
    addCart: 'Add to bag',
    chooseFormat: 'Choose format',
    otherFormats: 'Other sizes available',
    zoom: 'Zoom image',
    fulfillTitle: 'Delivery & pickup',
    fulfillHome: 'Home delivery — All of Morocco',
    fulfillHomeStatus: 'Available — confirmed within 24 h',
    fulfillPickup: 'Boutique pickup',
    fulfillPickupStatus: 'Available — 29, rue Imam Alloussi',
    fulfillPickupLink: 'See boutique hours',
    fulfillCourier: 'Courier — Casablanca & nearby',
    fulfillCourierStatus: 'Available — nearby courier included',
    fulfillAvailable: 'Available',
    fulfillShort: 'Free courier in Casablanca · Boutique pickup · Morocco within 24 h',
  },
  es: {
    cart: 'Cesta',
    close: 'Cerrar',
    families: 'Familias',
    opening: 'Apertura',
    discover: 'Descubrir',
    discoverLine: 'Descubra nuestra nueva colección 2026-27',
    openingCover: 'Hedonia — portada del catálogo 2026-2027',
    syncFail: 'Sincronización temporalmente no disponible.',
    brandFine: 'Hedonia · Ultramarinos finos',
    empty: 'La cesta está vacía.',
    selection: 'Su selección',
    remove: 'Quitar',
    clear: 'Vaciar',
    total: 'Total',
    qty: 'Cantidad',
    sync: 'Sincronización…',
    note: 'Presupuesto y entrega — confirmación del equipo Hédonia.',
    checkout: 'Continuar',
    viewBag: 'Ver mi cesta',
    addingCart: 'Añadiendo…',
    addedCart: 'Añadido a la cesta',
    shipOffer: '¡Entrega en Casablanca gratuita! hasta el 31/12',
    stepBag: 'Cesta',
    stepShip: 'Entrega',
    stepPay: 'Pago',
    continueShopping: 'Seguir comprando',
    authGoogle: 'Continuar con Google',
    authEmail: 'Crear una cuenta',
    authLogin: 'Iniciar sesión',
    authOr: 'o',
    fieldMessage: 'Mensaje de la tarjeta',
    fieldMessageHint: 'Unas palabras para acompañar el gesto…',
    giftToggle: 'Es un regalo',
    giftRecipient: 'Nombre del destinatario',
    giftRecipientPhone: 'Teléfono del destinatario',
    giftHidePrices: 'No incluir los precios',
    giftTo: 'Destinatario',
    needRecipient: 'Indique el nombre del destinatario.',
    needRecipientPhone: 'Teléfono del destinatario no válido.',
    saveAddress: 'Guardar esta dirección',
    quoteTitle: 'Presupuesto',
    quoteClient: 'Cliente',
    quoteItem: 'Descripción',
    quotePayHint: 'Pago en tienda, cheque o transferencia.',
    quoteTime: 'Hora',
    amountHt: 'Total sin IVA',
    amountTva: 'IVA 20 %',
    fxEquiv: 'Equiv. {amount}',
    fxRate: 'Tipo {rate}',
    payHow: 'Pago',
    payOnsite: 'Recoger en la boutique',
    payOnsiteHint: 'En tienda',
    payCheque: 'Cheque',
    payChequeHint: 'A la orden de Hédonia',
    payTransfer: 'Transferencia',
    payTransferHint: 'Datos bancarios en el presupuesto',
    payOnsiteRow: 'A la entrega del pedido',
    sheetLoading: 'Cargando…',
    goOn: 'Continuar',
    courierRow: 'Gratis',
    parcelRow: 'Desde {amount}',
    fieldIceOpt: 'ICE · opcional',
    poOptional: 'Adjuntar la orden de compra',
    poMention: 'A indicar en la orden · opcional',
    payWireTo: 'Transferir a',
    poUpload: 'Orden de compra',
    poUploadHint: 'PDF o imagen',
    poHint: 'Indique el n.º {ref} y el total {total} en la orden.',
    needPo: 'Orden de compra obligatoria.',
    distanceToShop: '{km} km · Hédonia',
    orderEyebrow: 'Hédonia',
    orderTitle: 'Cesta',
    orderDone: 'Su solicitud está registrada',
    orderDoneLine: 'La casa ha recibido su cesta.',
    orderDoneCall: 'Un asesor le llamará al {phone} para asegurar la entrega.',
    orderNext: 'Siguiente — documento',
    orderBackStep: 'Volver',
    orderReview: 'Revisar y confirmar',
    orderPrint: 'Imprimir documento',
    orderDownload: 'Descargar / PDF',
    orderRef: 'Referencia',
    orderSummary: 'Resumen',
    orderContact: 'Contacto',
    orderPlace: 'Lugar',
    orderPieces: 'Selección',
    receive: 'Recepción',
    modeCourier: 'Mensajero',
    modePickup: 'Boutique',
    modeParcel: 'Paquete',
    modeCourierFull: 'Mensajero de proximidad',
    modePickupFull: 'Recogida en boutique',
    modeParcelFull: 'Paquete, otra ciudad',
    modeFree: 'Gratis',
    modeShop: 'Recogida',
    modeFeeLater: 'Por confirmar',
    courierHint: 'Mensajero incluido, Casablanca y alrededores.',
    parcelHint: 'El coste del paquete lo confirma la casa.',
    parcelFee: 'Envío paquete',
    parcelFrom: 'desde {amount}',
    shopHours: 'Abierto 9:30 – 19:30',
    shopMap: 'Ver en el mapa',
    forWhom: 'Para',
    person: 'Particular',
    company: 'Empresa',
    fieldName: 'Nombre y apellido',
    fieldCompany: 'Nombre de la empresa',
    fieldPhone: 'Teléfono',
    fieldIce: 'ICE',
    fieldIceHint: 'Identificador fiscal de la empresa',
    wantInvoice: 'Deseo una factura',
    totalTtc: 'Total con IVA',
    printPdf: 'Documento PDF',
    printTitle: 'Cesta Hédonia',
    clubTeaser: 'Tarjeta fidelidad',
    clubLine: 'Desbloquee su e-tarjeta de fidelidad y acumule puntos en cada compra, online o en boutique',
    clubOfferShort: 'Sello ×2',
    clubActivate: 'Abrir mi tarjeta',
    clubAsk: 'Solicitar mi tarjeta',
    clubAsideTitle: 'En su 10.ª compra, una caja de chocolates de regalo',
    clubDone: 'Su tarjeta está abierta.',
    clubSkip: 'Más tarde',
    clubPostTitle: 'Tarjeta fidelidad — sello ×2',
    clubPostLine: '10 compras, la caja firma de regalo.',
    persoTitle: 'Su logo',
    persoSoon: 'Pronto',
    persoSoonLine: 'La personalización online de regalos llega pronto.',
    persoContact: 'Para un logo a medida ahora — la casa.',
    persoCall: 'Llamar',
    persoMail: 'Contactarnos',
    persoLine: 'Su logo en la caja. Bajo presupuesto.',
    persoUpload: 'Añadir un logo',
    persoChangeLogo: 'Cambiar logo',
    persoQuote: 'Pedir presupuesto',
    persoDone: 'Solicitud recibida — la casa le llama.',
    newsletterTeaser: 'Newsletter',
    newsletterLine: 'Novedades e invitaciones privadas.',
    unlockTeaser: 'Casa',
    unlockLine: 'Personalización, conservación, regalos de empresa.',
    place: 'Lugar',
    byAddress: 'Dirección',
    myLocation: 'Mi ubicación',
    fieldAddress: 'Dirección de entrega',
    fieldCity: 'Ciudad',
    useLocation: 'Usar mi ubicación',
    locating: 'Ubicación…',
    locFail: 'Ubicación denegada. Escriba la dirección.',
    needName: 'Nombre obligatorio.',
    needCompany: 'Empresa obligatoria.',
    needPhone: 'Teléfono obligatorio.',
    needAddress: 'Dirección obligatoria.',
    needIce: 'ICE obligatorio para factura empresa.',
    needIceFormat: 'ICE Marruecos: 15 dígitos.',
    needGeo: 'Ubicación obligatoria.',
    savePdf: 'Guardar PDF',
    savingPdf: 'PDF…',
    savePdfNeed: 'Nombre y teléfono obligatorios para el PDF.',
    confirm: 'Confirmar',
    sending: 'Envío…',
    sendFail: 'No se pudo enviar.',
    add: 'Añadir',
    pieces: (n: number) => `${n} pieza${n > 1 ? 's' : ''}`,
    dim: 'Dim',
    ref: 'Ref.',
    gift: 'Ideas de regalo',
    house: 'La casa',
    catalogue: 'Catálogo',
    brandSite: 'Descubrir en',
    view: 'Ver en el catálogo',
    same: 'También le gustará',
    piecesTitle: 'Piezas',
    other: 'Otras familias',
    priceWord: 'Precio',
    inShop: 'Precios del catálogo, recogida en boutique.',
    byBudget: 'Por presupuesto',
    inRange: (n: number) => `${n} pieza${n > 1 ? 's' : ''} en este rango.`,
    fillEpicerie: 'Surtido de ultramarinos finos',
    fillEtui: 'Estuche signature',
    skip: 'Ir al catálogo',
    search: 'Buscar',
    find: 'Buscar un estuche',
    addCart: 'Añadir a la cesta',
    chooseFormat: 'Elegir el formato',
    otherFormats: 'Otros formatos disponibles',
    zoom: 'Ampliar la imagen',
    fulfillTitle: 'Entrega y recogida',
    fulfillHome: 'Entrega a domicilio — Todo Marruecos',
    fulfillHomeStatus: 'Disponible — confirmación en 24 h',
    fulfillPickup: 'Recogida boutique',
    fulfillPickupStatus: 'Disponible — 29, rue Imam Alloussi',
    fulfillPickupLink: 'Ver horarios boutique',
    fulfillCourier: 'Mensajero — Casablanca y alrededores',
    fulfillCourierStatus: 'Disponible — mensajero de proximidad incluido',
    fulfillAvailable: 'Disponible',
    fulfillShort: 'Mensajero gratuito en Casablanca · Recogida en boutique · Marruecos en 24 h',
  },
} as const;

export function ui(lang: Lang) {
  return UI[lang];
}

export type TopbarPromo = {
  id: string;
  text: string;
  /** Route maison / ancre. Jamais `/collections/…`. */
  href?: string;
  action?: 'club';
};

/** Marques partenaires — lien maison (plus d’ancres `#brand-` dans le catalogue). */
const TOPBAR_BRANDS_FR: TopbarPromo[] = [
  {
    id: 'valrhona',
    text: 'VALRHONA — Depuis plus de cent ans, l’art du bonbon de chocolat.',
    href: '/maison',
  },
  {
    id: 'lakrids',
    text: 'LAKRIDS BY BÜLOW — Réglisse chocolatée, fabriquée à Copenhague.',
    href: '/maison',
  },
  {
    id: 'dream',
    text: 'DREAM OF TRUFFLES — Luxe scandinave, truffes depuis la Suède.',
    href: '/maison',
  },
];

const TOPBAR_BRANDS_EN: TopbarPromo[] = [
  {
    id: 'valrhona',
    text: 'VALRHONA — For over a century, the art of the chocolate bonbon.',
    href: '/maison',
  },
  {
    id: 'lakrids',
    text: 'LAKRIDS BY BÜLOW — Chocolate liquorice, made in Copenhagen.',
    href: '/maison',
  },
  {
    id: 'dream',
    text: 'DREAM OF TRUFFLES — Scandinavian luxury, truffles from Sweden.',
    href: '/maison',
  },
];

const TOPBAR_BRANDS_ES: TopbarPromo[] = [
  {
    id: 'valrhona',
    text: 'VALRHONA — Desde hace más de cien años, el arte del bombón.',
    href: '/maison',
  },
  {
    id: 'lakrids',
    text: 'LAKRIDS BY BÜLOW — Regaliz con chocolate, hecha en Copenhague.',
    href: '/maison',
  },
  {
    id: 'dream',
    text: 'DREAM OF TRUFFLES — Lujo escandinavo, trufas desde Suecia.',
    href: '/maison',
  },
];

export function topbarCopy(lang: Lang) {
  if (lang === 'en') {
    return {
      brands: 'Our brands',
      businessGifts: 'Corporate gifts',
      help: 'Menu',
      helpHouse: 'About Hedonia',
      studio: '3D Studio',
      helpPhone: 'Call us',
      currency: 'Currency',
      countryLang: 'Country & language',
      promos: [
        {
          id: 'club',
          text: 'Unlock your loyalty e-card & earn points with every purchase, online or in store',
          action: 'club' as const,
        },
        ...TOPBAR_BRANDS_EN,
        {
          id: 'delivery',
          text: 'Casablanca delivery & boutique pickup — the Hédonia team.',
          href: '/maison',
        },
      ],
    };
  }
  if (lang === 'es') {
    return {
      brands: 'Nuestras marcas',
      businessGifts: 'Regalos de empresa',
      help: 'Menú',
      helpHouse: 'Sobre Hedonia',
      studio: 'Estudio 3D',
      helpPhone: 'Llámenos',
      currency: 'Divisa',
      countryLang: 'País e idioma',
      promos: [
        {
          id: 'club',
          text: 'Desbloquee su e-tarjeta de fidelidad y acumule puntos en cada compra, online o en boutique',
          action: 'club' as const,
        },
        ...TOPBAR_BRANDS_ES,
        {
          id: 'delivery',
          text: 'Entrega Casablanca y recogida boutique — el equipo Hédonia.',
          href: '/maison',
        },
      ],
    };
  }
  return {
    brands: 'Nos marques',
    businessGifts: "Cadeaux d'affaires",
    help: 'Menu',
    helpHouse: 'À propos d’Hédonia',
    studio: 'Studio 3D',
    helpPhone: 'Nous appeler',
    currency: 'Devise',
    countryLang: 'Pays et Langue',
    promos: [
      {
        id: 'club',
        text: 'Débloquez votre e-carte fidélité & cumulez des points à chaque achat, en ligne ou en boutique',
        action: 'club' as const,
      },
      ...TOPBAR_BRANDS_FR,
      {
        id: 'delivery',
        text: 'Livraison Casablanca & retrait boutique — l’équipe Hédonia.',
        href: '/maison',
      },
    ],
  };
}

type CatalogueServicePanel = {
  id: 'personnalisation' | 'conservation' | 'livraison' | 'commander' | 'contact';
  title: string;
  items: string[];
  studio?: string;
};

type CatalogueServicesCopy = {
  eyebrow: string;
  title: string;
  accent: string;
  lead: string;
  landLabel: string;
  mobileLabel: string;
  panels: CatalogueServicePanel[];
};

const SERVICES_FR: CatalogueServicesCopy = {
  eyebrow: 'Catalogue',
  title: 'Services',
  accent: 'Entreprise',
  lead: 'Personnalisation, conservation, livraison et commande — le geste de la maison, sur devis.',
  landLabel: 'Fixe',
  mobileLabel: 'GSM',
  panels: [
    {
      id: 'personnalisation',
      title: 'Personnalisation',
      items: [
        'Certains de nos coffrets peuvent être réalisés sur mesure : logo de votre entreprise, ruban personnalisé, carte de vœux…',
        'Un cadeau à votre image, sur devis.',
      ],
      studio: 'Accéder au studio de personnalisation',
    },
    {
      id: 'conservation',
      title: 'Conservation',
      items: [
        'Nos chocolats se conservent à 18 °C et se consomment dans les 3 semaines.',
        'Les confitures et miels se conservent plusieurs mois après ouverture, au frais et à l’abri de la lumière.',
      ],
    },
    {
      id: 'livraison',
      title: 'Livraison',
      items: [
        'Nous livrons vos commandes en un seul point.',
        'Les livraisons à plusieurs adresses font l’objet d’un devis supplémentaire.',
      ],
    },
    {
      id: 'commander',
      title: 'Commander',
      items: [
        'Hédonia est ouverte du lundi au samedi, de 9 h 30 à 19 h 30.',
        'Nos conseillers vous aident à choisir vos cadeaux et prennent vos commandes.',
      ],
    },
    {
      id: 'contact',
      title: 'Département Entreprise',
      items: [],
    },
  ],
};

const SERVICES_EN: CatalogueServicesCopy = {
  eyebrow: 'Catalogue',
  title: 'Services',
  accent: 'Corporate',
  lead: 'Personalisation, keeping, delivery and ordering — the house gesture, on quotation.',
  landLabel: 'Landline',
  mobileLabel: 'Mobile',
  panels: [
    {
      id: 'personnalisation',
      title: 'Personalisation',
      items: [
        'Some of our gift boxes can be made to measure: company logo, custom ribbon, greeting card…',
        'A gift in your image, on quotation.',
      ],
      studio: 'Enter the personalisation studio',
    },
    {
      id: 'conservation',
      title: 'Keeping',
      items: [
        'Our chocolates keep at 18 °C and should be enjoyed within three weeks.',
        'Jams and honeys keep for several months after opening, cool and away from light.',
      ],
    },
    {
      id: 'livraison',
      title: 'Delivery',
      items: [
        'We deliver your orders to a single address.',
        'Deliveries to several addresses require an additional quotation.',
      ],
    },
    {
      id: 'commander',
      title: 'Order',
      items: [
        'Hedonia is open Monday to Saturday, 9:30 a.m. to 7:30 p.m.',
        'Our advisors help you choose gifts and take your orders.',
      ],
    },
    {
      id: 'contact',
      title: 'Corporate desk',
      items: [],
    },
  ],
};

const SERVICES_ES: CatalogueServicesCopy = {
  eyebrow: 'Catálogo',
  title: 'Servicios',
  accent: 'Empresa',
  lead: 'Personalización, conservación, entrega y pedido — el gesto de la casa, bajo presupuesto.',
  landLabel: 'Fijo',
  mobileLabel: 'Móvil',
  panels: [
    {
      id: 'personnalisation',
      title: 'Personalización',
      items: [
        'Algunos de nuestros estuches pueden realizarse a medida: logo de empresa, cinta personalizada, tarjeta…',
        'Un regalo a su imagen, bajo presupuesto.',
      ],
      studio: 'Acceder al estudio de personalización',
    },
    {
      id: 'conservation',
      title: 'Conservación',
      items: [
        'Nuestros chocolates se conservan a 18 °C y se disfrutan en 3 semanas.',
        'Mermeladas y mieles se conservan varios meses tras la apertura, en fresco y lejos de la luz.',
      ],
    },
    {
      id: 'livraison',
      title: 'Entrega',
      items: [
        'Entregamos sus pedidos en un solo punto.',
        'Las entregas a varias direcciones requieren un presupuesto adicional.',
      ],
    },
    {
      id: 'commander',
      title: 'Pedir',
      items: [
        'Hédonia abre de lunes a sábado, de 9:30 a 19:30.',
        'Nuestros asesores le ayudan a elegir regalos y toman sus pedidos.',
      ],
    },
    {
      id: 'contact',
      title: 'Departamento Empresa',
      items: [],
    },
  ],
};

export function catalogueServices(lang: Lang): CatalogueServicesCopy {
  if (lang === 'en') return SERVICES_EN;
  if (lang === 'es') return SERVICES_ES;
  return SERVICES_FR;
}

export const OCCASION_EN: Record<string, { title: string; line: string }> = {
  ramadan: {
    title: 'Ramadan and f’tour',
    line: 'Clair de Lune and The Peacock and the Feather are the two families of the month. The object stays on the table after f’tour.',
  },
  objet: {
    title: 'The object that stays',
    line: 'Box, tray or coupe: the filling is eaten, the paisley remains. That is the gesture of the 2027 Collection.',
  },
  signature: {
    title: 'The red signature',
    line: 'Cases and boxes with the copper H. The smallest price in the catalogue is here.',
  },
  entreprise: {
    title: 'A gift for the company',
    line: 'Fine-grocery hampers, ordered by budget: teas, coffees, foie gras, sweets of the East, ready to give.',
  },
  privee: {
    title: 'The great gift',
    line: 'Leather and raffia. The top of the catalogue, up to the pieces that join chocolates, Lakrids by Bülow and Wally and Whiz.',
  },
};

export const BUDGET_EN: Record<string, string> = {
  attention: 'Up to MAD 500',
  table: 'MAD 500 to 1,500',
  reception: 'MAD 1,500 to 4,000',
  prestige: 'Above MAD 4,000',
};
