/** Deux adresses, même rue : l’épicerie au 29, The Deli au 25. */
export const SITE = 'https://hedonia.ma';

/** Favicon / PWA / partage social (WhatsApp, Facebook, X). */
export const BRAND_ASSETS = {
  faviconIco: '/logo-hedonia.ico',
  faviconLegacy: '/favicon.ico',
  faviconSvg: '/favicon.svg',
  favicon16: '/images/favicon-16x16.png',
  favicon32: '/images/favicon-32x32.png',
  appleTouch: '/images/apple-touch-icon.png',
  icon192: '/images/icon-192.png',
  icon512: '/images/icon-512.png',
  logoPng: '/images/hedonia-Logo.png',
  logoSvg: '/images/hedonia-Logo.svg',
  /** Open Graph / WhatsApp — couverture Paisley (triptyque centre, sheet-009) */
  ogDefault: '/catalogue/sheets/sheet-009.jpg',
  ogWidth: 900,
  ogHeight: 1200,
  ogType: 'image/jpeg',
  /** Même visuel pour crop WhatsApp / stories */
  ogSquare: '/catalogue/sheets/sheet-009.jpg',
  themeColor: '#b31f24',
  backgroundColor: '#ffffff',
} as const;

export const DELI = {
  name: 'The Deli by Hedonia',
  street: '25, rue de l’Imam El Aloussi',
  phone: '+212522208496',
  phoneDisplay: '05 22 20 84 96',
  logo: '/images/deli_by_hedonia.svg',
} as const;

export const MAP_EMBED =
  'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d645.3757489141409!2d-7.640840733331177!3d33.594226850281665!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0xda7d3804f7f86eb%3A0xd8e4ded034108c62!2sHedonia!5e1!3m2!1sfr!2sma!4v1796652561267!5m2!1sfr!2sma';

export const ENTITY = {
  name: 'Hédonia Épicerie Fine',
  alternateName: ['Hedonia', 'Hedonia Epicerie Fine', 'Hédonia', 'The Deli by Hedonia'],
  street: '29, rue de l’Imam El Aloussi',
  landmark: 'face au marché Badr',
  locality: 'Casablanca',
  region: 'Casablanca-Settat',
  postalCode: '20250',
  country: 'MA',
  lat: 33.594178,
  lng: -7.640814,
  phone: '+212612465925',
  phoneDisplay: '06 12 46 59 25',
  phoneLand: '+212522208496',
  phoneLandDisplay: '05 22 20 84 96',
  email: 'sophiaberrada@hotmail.com',
  founder: 'Sophia Berrada',
  foundingDate: '2011',
  opens: '09:30',
  closes: '19:30',
  sameAs: [
    'https://www.instagram.com/hedoniaepiceriefine',
    'https://www.facebook.com/Hedoniaepiceriefine/',
    'https://www.threads.com/@hedoniaepiceriefine',
  ],
  maps: 'https://www.google.com/maps/search/?api=1&query=H%C3%A9donia+%C3%89picerie+Fine+29+rue+Imam+El+Aloussi+Casablanca',
} as const;

/** Contacts catalogue PDF — Département Entreprise (≠ Sophia boutique). */
export const ENTREPRISE = {
  label: 'Département Entreprise',
  street: '29, rue Imam Alloussi, Casablanca, Maroc',
  land: [
    { tel: '+212522208496', display: '05 22 20 84 96' },
    { tel: '+212522208607', display: '05 22 20 86 07' },
  ],
  mobile: [
    { tel: '+212661135878', display: '06 61 13 58 78' },
    { tel: '+212661456848', display: '06 61 45 68 48' },
  ],
  contact: 'Shemsi Berrada',
  email: 'shemsiber@hedoniaepiceriefine.com',
} as const;

/** Coordonnées légales / virement (devis société). */
export const LEGAL = {
  ice: '000060036000092',
  rc: '242141',
  rcCity: 'Casablanca',
  if: '40425827',
  street: '25, rue Al Imame El Aloussi',
  locality: 'Casablanca',
  bankLabel: 'Virement bancaire',
} as const;

export const ORG_ID = `${SITE}/#organization`;
export const SITE_ID = `${SITE}/#website`;
