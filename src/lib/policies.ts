import type { Lang } from '../i18n/locale';

export type PolicyId = 'terms' | 'shipping' | 'privacy';

export type PolicySection = { h: string; p: string[] };

export type Policy = {
  id: PolicyId;
  path: string;
  nav: string;
  title: string;
  metaTitle: string;
  description: string;
  lead: string;
  sections: PolicySection[];
};

export const POLICY_ORDER: PolicyId[] = ['shipping', 'terms', 'privacy'];

export const POLICY_PATHS: Record<PolicyId, string> = {
  terms: '/conditions-generales',
  shipping: '/livraison',
  privacy: '/confidentialite',
};

export const POLICY_UPDATED = '2026-12-10';

const SELLER = 'Hédonia Épicerie Fine';
const ADDRESS = '29, rue de l’Imam El Aloussi, 20250 Casablanca, Maroc';
const EMAIL = 'shemsiber@hedoniaepiceriefine.com';
const PRIVACY_EMAIL = EMAIL;
const PHONE = '+212 6 61 45 68 48';
const GSM = PHONE;

const FR: Record<PolicyId, Omit<Policy, 'id' | 'path'>> = {
  shipping: {
    nav: 'Livraison',
    title: 'Politique de livraison',
    metaTitle: 'Livraison Casablanca & Maroc — Hédonia Épicerie Fine',
    description:
      'Livraison de coffrets et chocolats à Casablanca et partout au Maroc. Retrait boutique rue Imam El Aloussi. Tarifs, délais et conservation.',
    lead: 'Chaque coffret part de la maison préparé à la main. Voici comment il vous parvient.',
    sections: [
      {
        h: 'Casablanca',
        p: [
          'Livraison à domicile ou au bureau, confirmée par notre équipe sous 24 h.',
          'Coursier de proximité offert à Casablanca et environs, selon les conditions en vigueur.',
        ],
      },
      {
        h: 'Retrait en boutique',
        p: [
          `Retrait gratuit chez Hédonia, ${ADDRESS}, du lundi au samedi, de 9 h 30 à 19 h 30.`,
        ],
      },
      {
        h: 'Partout au Maroc',
        p: [
          'Nous livrons tout le Royaume à 50 DH pour les colis de moins de 3 kg.',
          'Au-delà, les frais dépendent du poids et du volume de la commande ; ils vous sont communiqués à la confirmation.',
          'Délai indicatif : 2 à 5 jours ouvrés après expédition.',
        ],
      },
      {
        h: 'Plusieurs adresses',
        p: [
          'Cadeaux d’entreprise ou envois multiples : une seule adresse par commande, ou un devis dédié pour plusieurs points de livraison.',
        ],
      },
      {
        h: 'Conservation',
        p: [
          'Nos chocolats voyagent protégés et se conservent à 18 °C. Par fortes chaleurs, nous pouvons décaler l’expédition pour préserver leur qualité.',
        ],
      },
      {
        h: 'Contact',
        p: [`${EMAIL} — ${PHONE}`],
      },
    ],
  },
  terms: {
    nav: 'Conditions générales',
    title: 'Conditions générales de vente',
    metaTitle: 'Conditions générales de vente — Hédonia Épicerie Fine',
    description:
      'Conditions générales de vente Hédonia Épicerie Fine, Casablanca : commandes, prix en DH TTC, paiement, livraison, réclamations et droit applicable.',
    lead: `Les présentes conditions encadrent les ventes réalisées par ${SELLER} auprès de sa clientèle, en boutique, par téléphone et en ligne.`,
    sections: [
      {
        h: '1. Objet',
        p: [
          `Ces conditions définissent les modalités de vente et de livraison des produits commercialisés par ${SELLER} sur le territoire marocain. Toute commande vaut acceptation des présentes.`,
        ],
      },
      {
        h: '2. Produits et disponibilité',
        p: [
          'Nos offres sont valables dans la limite des stocks disponibles. En cas d’indisponibilité, nous vous en informons et vous proposons une alternative ou l’annulation de l’article.',
          'Les visuels sont présentés à titre indicatif ; la composition d’un coffret peut légèrement varier selon les arrivages, à valeur équivalente.',
        ],
      },
      {
        h: '3. Prix',
        p: [
          'Les prix sont indiqués en dirhams (DH) toutes taxes comprises. Le prix applicable est celui en vigueur à l’enregistrement de la commande.',
          'Les frais de livraison s’ajoutent au prix des produits, selon notre politique de livraison. Ils vous sont indiqués avant confirmation.',
        ],
      },
      {
        h: '4. Commande et confirmation',
        p: [
          'Chaque commande est confirmée par notre équipe par téléphone, e-mail ou SMS. Les commandes confirmées sont préparées et expédiées dans un délai maximum de 5 jours ouvrés.',
          'Pour les commandes d’entreprise et la personnalisation, un devis préalable fait foi.',
        ],
      },
      {
        h: '5. Informations à fournir',
        p: [
          'Le client fournit des informations exactes et complètes : nom du destinataire, adresse de livraison, téléphone joignable et e-mail. Une livraison impossible du fait d’informations erronées ne saurait engager notre responsabilité.',
        ],
      },
      {
        h: '6. Paiement',
        p: [
          'Paiement en boutique, par chèque ou par virement bancaire. La commande est préparée à réception du règlement ou selon les conditions convenues au devis.',
        ],
      },
      {
        h: '7. Livraison et réception',
        p: [
          'La livraison est effectuée au client ou au destinataire désigné, contre signature du bon de livraison. Les délais sont communiqués à titre indicatif.',
          'Toute réserve (colis abîmé, produit manquant) doit être notée sur le bon de livraison et confirmée par écrit dans les 7 jours suivant la réception, à l’adresse de la maison. Passé ce délai, la commande est réputée conforme.',
          'En cas d’absence du destinataire, les frais de nouvelle présentation restent à la charge du client.',
        ],
      },
      {
        h: '8. Responsabilité',
        p: [
          'En cas de dommage ou de perte imputable au transport, notre responsabilité est limitée à la valeur des produits concernés. En cas de retard qui nous est imputable, elle est limitée aux frais de livraison payés.',
          'Si une commande réglée n’a pu être confirmée ou traitée dans les 20 jours, nous la remboursons sous une semaine.',
        ],
      },
      {
        h: '9. Annulation et retours',
        p: [
          'S’agissant de denrées alimentaires, nos ventes sont fermes : ni échange, ni retour, ni remboursement, sauf produit non conforme signalé dans les conditions de l’article 7.',
          'Une commande peut être annulée sans frais tant qu’elle n’a pas été expédiée ou personnalisée.',
        ],
      },
      {
        h: '10. Force majeure',
        p: [
          'Notre responsabilité ne peut être engagée en cas de force majeure. Si l’événement dure plus de 60 jours, la commande peut être annulée sans indemnité.',
        ],
      },
      {
        h: '11. Droit applicable et litiges',
        p: [
          'Les présentes sont régies par le droit marocain, notamment la loi 31-08 relative à la protection du consommateur. Tout différend fait d’abord l’objet d’une recherche de solution amiable ; à défaut sous 30 jours, les tribunaux compétents de Casablanca sont seuls compétents.',
        ],
      },
      {
        h: 'Contact',
        p: [`${SELLER} — ${ADDRESS} — ${EMAIL} — ${PHONE}`],
      },
    ],
  },
  privacy: {
    nav: 'Confidentialité',
    title: 'Politique de confidentialité',
    metaTitle: 'Politique de confidentialité — Hédonia Épicerie Fine',
    description:
      'Données personnelles chez Hédonia Épicerie Fine : informations collectées, usage, sécurité et vos droits selon la loi 09-08 (CNDP).',
    lead: 'Vos informations servent à vous servir, rien d’autre. Nous ne les revendons jamais.',
    sections: [
      {
        h: 'Données collectées',
        p: [
          'Nom et prénom, adresse de livraison, e-mail, téléphone et, si besoin, société et coordonnées de facturation.',
          'Ces informations sont recueillies via nos formulaires de commande, de devis, de contact et d’inscription à nos nouvelles.',
        ],
      },
      {
        h: 'Usage',
        p: [
          'Traiter et livrer vos commandes, établir vos devis, vous contacter au sujet de votre commande et, si vous l’avez accepté, vous envoyer les nouvelles de la maison.',
        ],
      },
      {
        h: 'Cookies',
        p: [
          'Nous utilisons des fichiers techniques indispensables au fonctionnement du site (panier, langue, devise) et des mesures d’audience anonymes.',
        ],
      },
      {
        h: 'Partage',
        p: [
          'Vos données ne sont transmises qu’aux prestataires nécessaires à votre commande (livraison, hébergement), tenus à la même confidentialité.',
        ],
      },
      {
        h: 'Sécurité et conservation',
        p: [
          'Les données sont conservées dans un environnement sécurisé (connexion chiffrée SSL) et uniquement le temps nécessaire à la relation commerciale et à nos obligations légales.',
        ],
      },
      {
        h: 'Vos droits',
        p: [
          'Conformément à la loi 09-08 relative à la protection des personnes physiques à l’égard du traitement des données à caractère personnel, vous disposez d’un droit d’accès, de rectification, d’opposition et de retrait.',
          `Pour les exercer : ${PRIVACY_EMAIL} — ${GSM} — ${ADDRESS}.`,
        ],
      },
    ],
  },
};

const EN: Record<PolicyId, Omit<Policy, 'id' | 'path'>> = {
  shipping: {
    nav: 'Delivery',
    title: 'Delivery policy',
    metaTitle: 'Delivery in Casablanca & Morocco — Hedonia Fine Grocery',
    description:
      'Gift boxes and chocolates delivered in Casablanca and across Morocco. Boutique pickup on rue Imam El Aloussi. Rates, timing and care.',
    lead: 'Every box leaves the house prepared by hand. Here is how it reaches you.',
    sections: [
      {
        h: 'Casablanca',
        p: [
          'Home or office delivery, confirmed by our team within 24 hours.',
          'Local courier offered in Casablanca and surroundings, under current conditions.',
        ],
      },
      {
        h: 'Boutique pickup',
        p: [`Free pickup at Hédonia, ${ADDRESS}, Monday to Saturday, 9:30 am – 7:30 pm.`],
      },
      {
        h: 'Across Morocco',
        p: [
          'We deliver throughout the Kingdom for 50 DH on parcels under 3 kg.',
          'Above that, fees depend on weight and volume and are given at confirmation.',
          'Indicative timing: 2 to 5 working days after dispatch.',
        ],
      },
      {
        h: 'Several addresses',
        p: [
          'Corporate gifts or multiple drops: one address per order, or a dedicated quote for several delivery points.',
        ],
      },
      {
        h: 'Care',
        p: [
          'Our chocolates travel protected and keep at 18 °C. In very hot weather we may delay dispatch to preserve their quality.',
        ],
      },
      { h: 'Contact', p: [`${EMAIL} — ${PHONE}`] },
    ],
  },
  terms: {
    nav: 'Terms of sale',
    title: 'Terms of sale',
    metaTitle: 'Terms of sale — Hedonia Fine Grocery',
    description:
      'Hedonia Fine Grocery terms of sale, Casablanca: orders, prices in DH incl. VAT, payment, delivery, claims and governing law.',
    lead: `These terms govern sales made by ${SELLER} in store, by phone and online.`,
    sections: [
      {
        h: '1. Purpose',
        p: [
          `These terms set out how products sold by ${SELLER} within Morocco are ordered and delivered. Placing an order means accepting them.`,
        ],
      },
      {
        h: '2. Products and availability',
        p: [
          'Offers are valid while stocks last. If an item is unavailable, we let you know and suggest an alternative or cancel that item.',
          'Pictures are indicative; a box’s contents may vary slightly with arrivals, at equivalent value.',
        ],
      },
      {
        h: '3. Prices',
        p: [
          'Prices are in Moroccan dirhams (DH), all taxes included, as applicable when the order is recorded.',
          'Delivery fees are added according to our delivery policy and shown before confirmation.',
        ],
      },
      {
        h: '4. Ordering and confirmation',
        p: [
          'Each order is confirmed by our team by phone, e-mail or SMS. Confirmed orders are prepared and dispatched within 5 working days at most.',
          'For corporate orders and personalisation, the prior quote prevails.',
        ],
      },
      {
        h: '5. Information to provide',
        p: [
          'The customer provides accurate details: recipient name, delivery address, reachable phone and e-mail. We cannot be held liable for a failed delivery caused by incorrect details.',
        ],
      },
      {
        h: '6. Payment',
        p: [
          'Payment in store, by cheque or bank transfer. Orders are prepared once payment is received or as agreed in the quote.',
        ],
      },
      {
        h: '7. Delivery and receipt',
        p: [
          'Delivery is made to the customer or the named recipient against signature. Timings are indicative.',
          'Any reservation (damaged parcel, missing item) must be noted on the delivery slip and confirmed in writing within 7 days. After that, the order is deemed compliant.',
          'If the recipient is absent, redelivery costs are borne by the customer.',
        ],
      },
      {
        h: '8. Liability',
        p: [
          'For damage or loss in transit, our liability is limited to the value of the products concerned; for a delay attributable to us, to the delivery fees paid.',
          'If a paid order could not be confirmed or processed within 20 days, we refund it within one week.',
        ],
      },
      {
        h: '9. Cancellation and returns',
        p: [
          'As food products, sales are final: no exchange, return or refund, except non-compliant products reported under article 7.',
          'An order can be cancelled free of charge until it is dispatched or personalised.',
        ],
      },
      {
        h: '10. Force majeure',
        p: [
          'We are not liable in cases of force majeure. If the event lasts over 60 days, the order may be cancelled without compensation.',
        ],
      },
      {
        h: '11. Governing law',
        p: [
          'These terms are governed by Moroccan law, including consumer protection law 31-08. Disputes are first settled amicably; failing that within 30 days, the courts of Casablanca have sole jurisdiction.',
        ],
      },
      { h: 'Contact', p: [`${SELLER} — ${ADDRESS} — ${EMAIL} — ${PHONE}`] },
    ],
  },
  privacy: {
    nav: 'Privacy',
    title: 'Privacy policy',
    metaTitle: 'Privacy policy — Hedonia Fine Grocery',
    description:
      'Personal data at Hedonia Fine Grocery: what we collect, how we use it, security and your rights under Moroccan law 09-08 (CNDP).',
    lead: 'Your details are used to serve you, nothing else. We never sell them.',
    sections: [
      {
        h: 'Data collected',
        p: [
          'Name, delivery address, e-mail, phone and, where needed, company and billing details.',
          'Collected through our order, quote, contact and newsletter forms.',
        ],
      },
      {
        h: 'Use',
        p: [
          'To process and deliver orders, prepare quotes, contact you about your order and, with your consent, send news from the house.',
        ],
      },
      {
        h: 'Cookies',
        p: [
          'We use technical files required for the site to work (bag, language, currency) and anonymous audience measurement.',
        ],
      },
      {
        h: 'Sharing',
        p: [
          'Data is shared only with providers needed for your order (delivery, hosting), bound by the same confidentiality.',
        ],
      },
      {
        h: 'Security and retention',
        p: [
          'Data is kept in a secure environment (SSL encryption) and only as long as needed for the relationship and legal obligations.',
        ],
      },
      {
        h: 'Your rights',
        p: [
          'Under Moroccan law 09-08 on personal data protection, you have the right to access, correct, object and withdraw.',
          `To exercise them: ${PRIVACY_EMAIL} — ${GSM} — ${ADDRESS}.`,
        ],
      },
    ],
  },
};

const ES: Record<PolicyId, Omit<Policy, 'id' | 'path'>> = {
  shipping: {
    nav: 'Entrega',
    title: 'Política de entrega',
    metaTitle: 'Entrega en Casablanca y Marruecos — Hedonia Ultramarinos Finos',
    description:
      'Cajas regalo y chocolates entregados en Casablanca y en todo Marruecos. Recogida en tienda, rue Imam El Aloussi. Tarifas, plazos y conservación.',
    lead: 'Cada caja sale de la casa preparada a mano. Así llega hasta usted.',
    sections: [
      {
        h: 'Casablanca',
        p: [
          'Entrega a domicilio u oficina, confirmada por nuestro equipo en 24 h.',
          'Mensajero de proximidad ofrecido en Casablanca y alrededores, según condiciones vigentes.',
        ],
      },
      {
        h: 'Recogida en tienda',
        p: [`Recogida gratuita en Hédonia, ${ADDRESS}, de lunes a sábado, de 9:30 a 19:30.`],
      },
      {
        h: 'Todo Marruecos',
        p: [
          'Entregamos en todo el Reino por 50 DH para paquetes de menos de 3 kg.',
          'Por encima, los gastos dependen del peso y volumen y se indican al confirmar.',
          'Plazo orientativo: de 2 a 5 días laborables tras el envío.',
        ],
      },
      {
        h: 'Varias direcciones',
        p: [
          'Regalos de empresa o envíos múltiples: una dirección por pedido, o un presupuesto específico para varios puntos.',
        ],
      },
      {
        h: 'Conservación',
        p: [
          'Nuestros chocolates viajan protegidos y se conservan a 18 °C. Con mucho calor podemos aplazar el envío para preservar su calidad.',
        ],
      },
      { h: 'Contacto', p: [`${EMAIL} — ${PHONE}`] },
    ],
  },
  terms: {
    nav: 'Condiciones de venta',
    title: 'Condiciones generales de venta',
    metaTitle: 'Condiciones generales de venta — Hedonia Ultramarinos Finos',
    description:
      'Condiciones de venta de Hedonia Ultramarinos Finos, Casablanca: pedidos, precios en DH con IVA, pago, entrega, reclamaciones y ley aplicable.',
    lead: `Estas condiciones rigen las ventas realizadas por ${SELLER} en tienda, por teléfono y en línea.`,
    sections: [
      {
        h: '1. Objeto',
        p: [
          `Estas condiciones definen la venta y entrega de los productos comercializados por ${SELLER} en Marruecos. Todo pedido implica su aceptación.`,
        ],
      },
      {
        h: '2. Productos y disponibilidad',
        p: [
          'Ofertas válidas hasta agotar existencias. Si un artículo no está disponible, le avisamos y proponemos una alternativa o su anulación.',
          'Las imágenes son orientativas; el contenido de una caja puede variar ligeramente, con valor equivalente.',
        ],
      },
      {
        h: '3. Precios',
        p: [
          'Precios en dírhams (DH), impuestos incluidos, vigentes al registrar el pedido.',
          'Los gastos de entrega se añaden según nuestra política de entrega y se indican antes de confirmar.',
        ],
      },
      {
        h: '4. Pedido y confirmación',
        p: [
          'Cada pedido es confirmado por nuestro equipo por teléfono, e-mail o SMS. Los pedidos confirmados se preparan y envían en un máximo de 5 días laborables.',
          'Para pedidos de empresa y personalización, prevalece el presupuesto previo.',
        ],
      },
      {
        h: '5. Información a facilitar',
        p: [
          'El cliente facilita datos exactos: destinatario, dirección, teléfono y e-mail. No respondemos de una entrega fallida por datos erróneos.',
        ],
      },
      {
        h: '6. Pago',
        p: ['Pago en tienda, con cheque o por transferencia bancaria. El pedido se prepara al recibir el pago o según el presupuesto.'],
      },
      {
        h: '7. Entrega y recepción',
        p: [
          'La entrega se realiza al cliente o al destinatario indicado, contra firma. Los plazos son orientativos.',
          'Toda reserva (paquete dañado, producto faltante) debe anotarse en el albarán y confirmarse por escrito en 7 días. Pasado ese plazo, el pedido se considera conforme.',
          'En ausencia del destinatario, los gastos de nueva entrega corren a cargo del cliente.',
        ],
      },
      {
        h: '8. Responsabilidad',
        p: [
          'Por daños o pérdidas en el transporte, nuestra responsabilidad se limita al valor de los productos; por retraso imputable, a los gastos de entrega pagados.',
          'Si un pedido pagado no pudo confirmarse o tramitarse en 20 días, lo reembolsamos en una semana.',
        ],
      },
      {
        h: '9. Anulación y devoluciones',
        p: [
          'Al tratarse de alimentos, las ventas son firmes: sin cambio, devolución ni reembolso, salvo producto no conforme señalado según el artículo 7.',
          'Un pedido puede anularse sin coste mientras no se haya enviado o personalizado.',
        ],
      },
      {
        h: '10. Fuerza mayor',
        p: ['No respondemos en caso de fuerza mayor. Si dura más de 60 días, el pedido puede anularse sin indemnización.'],
      },
      {
        h: '11. Ley aplicable',
        p: [
          'Se rigen por el derecho marroquí, en particular la ley 31-08 de protección del consumidor. Los litigios se resuelven primero de forma amistosa; si no, en 30 días, son competentes los tribunales de Casablanca.',
        ],
      },
      { h: 'Contacto', p: [`${SELLER} — ${ADDRESS} — ${EMAIL} — ${PHONE}`] },
    ],
  },
  privacy: {
    nav: 'Privacidad',
    title: 'Política de privacidad',
    metaTitle: 'Política de privacidad — Hedonia Ultramarinos Finos',
    description:
      'Datos personales en Hedonia Ultramarinos Finos: qué recogemos, uso, seguridad y sus derechos según la ley marroquí 09-08 (CNDP).',
    lead: 'Sus datos sirven para atenderle, nada más. Nunca los vendemos.',
    sections: [
      {
        h: 'Datos recogidos',
        p: [
          'Nombre, dirección de entrega, e-mail, teléfono y, si procede, empresa y datos de facturación.',
          'Recogidos mediante nuestros formularios de pedido, presupuesto, contacto y boletín.',
        ],
      },
      {
        h: 'Uso',
        p: [
          'Tramitar y entregar pedidos, preparar presupuestos, contactarle sobre su pedido y, con su consentimiento, enviarle noticias de la casa.',
        ],
      },
      {
        h: 'Cookies',
        p: ['Usamos archivos técnicos necesarios (cesta, idioma, divisa) y una medición de audiencia anónima.'],
      },
      {
        h: 'Cesión',
        p: ['Solo compartimos datos con los proveedores necesarios para su pedido (entrega, alojamiento), sujetos a la misma confidencialidad.'],
      },
      {
        h: 'Seguridad y conservación',
        p: ['Datos conservados en un entorno seguro (cifrado SSL) y solo el tiempo necesario para la relación comercial y obligaciones legales.'],
      },
      {
        h: 'Sus derechos',
        p: [
          'Según la ley marroquí 09-08 de protección de datos personales, tiene derecho de acceso, rectificación, oposición y retirada.',
          `Para ejercerlos: ${PRIVACY_EMAIL} — ${GSM} — ${ADDRESS}.`,
        ],
      },
    ],
  },
};

const BY_LANG = { fr: FR, en: EN, es: ES } as const;

export function policy(id: PolicyId, lang: Lang): Policy {
  return { id, path: POLICY_PATHS[id], ...BY_LANG[lang][id] };
}

export function policyLinks(lang: Lang) {
  return POLICY_ORDER.map((id) => policy(id, lang));
}
