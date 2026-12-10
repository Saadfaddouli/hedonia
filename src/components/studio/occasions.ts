import type { FontId } from './personalization';

/** Photos de couverture (Wikimedia Commons, licences libres — crédit obligatoire). */
export type Photo = { id: string; label: string; url: string; thumb: string; credit: string };

const photo = (id: string, label: string, credit: string): Photo => ({
  id,
  label,
  url: `/studio/photos/${id}.jpg`,
  thumb: `/studio/photos/thumbs/${id}.jpg`,
  credit,
});

export const PHOTOS: Photo[] = [
  photo('casablanca', 'Casablanca', 'Hédonia'),
  photo('marrakech', 'Marrakech', 'Baca12 · CC BY-SA 4.0'),
  photo('rabat', 'Rabat', 'OHamama · CC BY-SA 4.0'),
  photo('fes', 'Fès', 'Bjørn Christian Tørrissen · CC BY-SA 3.0'),
  photo('chefchaouen', 'Chefchaouen', 'Mark Fischer · CC BY-SA 2.0'),
  photo('meknes', 'Meknès', 'Steven Lek · CC BY-SA 4.0'),
  photo('tanger', 'Tanger', 'Herbert wie · CC BY-SA 4.0'),
  photo('essaouira', 'Essaouira', 'Kayaky · CC BY 3.0'),
  photo('ouarzazate', 'Aït Benhaddou', 'Petar Milošević · CC BY-SA 4.0'),
  photo('agadir', 'Agadir', 'Mwintirew · CC BY-SA 4.0'),
  photo('zellige', 'Zellige', 'Orlysi · CC BY-SA 4.0'),
  photo('lanternes', 'Lanternes', 'Petar Milošević · CC BY-SA 4.0'),
  photo('drapeau', 'Drapeau', 'Domaine public'),
  photo('roses', 'Roses', 'Montanabw · CC BY-SA 4.0'),
  photo('fleurs', 'Fleurs', 'Salicyna · CC BY-SA 4.0'),
];

export const photoById = (id: string) => PHOTOS.find((p) => p.id === id);
export const photoByUrl = (url: string | null) => PHOTOS.find((p) => p.url === url);

export type OccasionGroup = 'Fêtes' | 'Maroc' | 'Amour & famille' | 'Attentions' | 'Entreprise' | 'Villes du Maroc';

export type Occasion = {
  id: string;
  group: OccasionGroup;
  label: string;
  title: string;
  body: string;
  signature?: string;
  font: FontId;
  /** Palette PAPERS suggérée. */
  paper?: string;
  /** Photo + titre de couverture suggérés. */
  cover?: { photo: string; title: string };
};

const city = (id: string, name: string, line: string): Occasion => ({
  id: `ville-${id}`,
  group: 'Villes du Maroc',
  label: name,
  title: `Souvenir de ${name}`,
  body: `${line}\nUne sélection de douceurs choisie pour vous.`,
  font: 'cormorant',
  cover: { photo: id, title: name.toUpperCase() },
});

export const OCCASIONS: Occasion[] = [
  /* Fêtes */
  { id: 'nouvel-an', group: 'Fêtes', label: 'Bonne année 2027', title: 'Bonne année 2027', body: 'Que cette nouvelle année vous apporte\nsuccès, sérénité et moments précieux.', font: 'cormorant' },
  { id: 'voeux', group: 'Fêtes', label: 'Meilleurs vœux', title: 'Meilleurs vœux', body: 'Toute l’équipe vous souhaite\nde très belles fêtes de fin d’année.', font: 'greatvibes' },
  { id: 'nouvel-an-ar', group: 'Fêtes', label: 'سنة سعيدة 2027', title: 'سنة سعيدة 2027', body: 'كل عام وأنتم بخير', font: 'amiri' },
  { id: 'yennayer', group: 'Fêtes', label: 'Yennayer — Nouvel an amazigh', title: 'Asseggas Ameggaz 2977', body: 'Belle et douce année amazighe,\nfaite de partage et de prospérité.', font: 'cinzel', paper: 'cuivre' },
  { id: 'ramadan', group: 'Fêtes', label: 'Ramadan Moubarak', title: 'Ramadan Moubarak', body: 'Que ce mois sacré apporte paix,\nsérénité et douceur à votre foyer.', font: 'cormorant', paper: 'nuit', cover: { photo: 'lanternes', title: 'RAMADAN MOUBARAK' } },
  { id: 'ramadan-ar', group: 'Fêtes', label: 'رمضان كريم', title: 'رمضان كريم', body: 'تقبل الله منا ومنكم صالح الأعمال', font: 'amiri', paper: 'nuit', cover: { photo: 'lanternes', title: '' } },
  { id: 'aid-fitr', group: 'Fêtes', label: 'Aïd al-Fitr', title: 'Aïd Moubarak', body: 'Que cette fête soit source de joie\net de bénédictions pour vous et vos proches.', font: 'cormorant', paper: 'sapin' },
  { id: 'aid-ar', group: 'Fêtes', label: 'عيد مبارك سعيد', title: 'عيد مبارك سعيد', body: 'كل عام وأنتم بألف خير', font: 'amiri', paper: 'sapin' },
  { id: 'aid-adha', group: 'Fêtes', label: 'Aïd al-Adha', title: 'Aïd al-Adha Moubarak', body: 'Joyeuse fête à vous\net à toute votre famille.', font: 'cormorant', paper: 'sapin' },
  { id: 'mawlid', group: 'Fêtes', label: 'Aïd al-Mawlid', title: 'Mawlid Moubarak', body: 'Nos vœux de paix et de lumière\nen ce jour béni.', font: 'cormorant', paper: 'ivoire' },

  /* Maroc */
  { id: 'trone', group: 'Maroc', label: 'Fête du Trône — 30 juillet', title: 'Fête du Trône', body: 'En ce jour de fête nationale,\nrecevez nos vœux les plus chaleureux.', font: 'cinzel', paper: 'rouge', cover: { photo: 'drapeau', title: '30 JUILLET' } },
  { id: 'marche-verte', group: 'Maroc', label: 'Marche Verte — 6 novembre', title: 'Marche Verte', body: '6 novembre — en souvenir d’un élan d’unité,\nnos pensées les plus fières.', font: 'cinzel', paper: 'sapin', cover: { photo: 'drapeau', title: '6 NOVEMBRE' } },
  { id: 'independance', group: 'Maroc', label: 'Fête de l’Indépendance — 18 novembre', title: 'Fête de l’Indépendance', body: '18 novembre — célébrons ensemble\nla fierté d’un Maroc libre et uni.', font: 'cinzel', paper: 'rouge', cover: { photo: 'drapeau', title: '18 NOVEMBRE' } },
  { id: 'travail', group: 'Maroc', label: 'Fête du Travail — 1er mai', title: 'Bonne fête du Travail', body: 'Merci pour votre engagement\net votre talent au quotidien.', font: 'jost' },

  /* Amour & famille */
  { id: 'valentin', group: 'Amour & famille', label: 'Saint-Valentin — 14 février', title: 'Joyeuse Saint-Valentin', body: 'Pour toi, un éclat de douceur\navec tout mon amour.', font: 'greatvibes', paper: 'rouge', cover: { photo: 'roses', title: '' } },
  { id: 'amour', group: 'Amour & famille', label: 'Je t’aime', title: 'Je t’aime', body: 'Pour le cœur qui fait battre le mien.', font: 'greatvibes', paper: 'rouge' },
  { id: 'femmes', group: 'Amour & famille', label: 'Journée de la femme — 8 mars', title: '8 mars', body: 'À toutes les femmes qui inspirent,\nbâtissent et illuminent nos vies.', font: 'playfair', cover: { photo: 'fleurs', title: '' } },
  { id: 'meres', group: 'Amour & famille', label: 'Fête des mères', title: 'Bonne fête Maman', body: 'Merci pour ta tendresse infinie.\nCette douceur est pour toi.', font: 'greatvibes', cover: { photo: 'fleurs', title: '' } },
  { id: 'peres', group: 'Amour & famille', label: 'Fête des pères', title: 'Bonne fête Papa', body: 'Pour toutes ces douceurs partagées\net celles à venir.', font: 'playfair', paper: 'nuit' },
  { id: 'anniversaire', group: 'Amour & famille', label: 'Anniversaire', title: 'Joyeux anniversaire', body: 'Que cette nouvelle année soit\naussi douce que ces chocolats.', font: 'playfair' },
  { id: 'mariage', group: 'Amour & famille', label: 'Mariage', title: 'Félicitations aux mariés', body: 'Que votre vie à deux soit faite\nde douceur et de bonheur.', font: 'greatvibes', paper: 'ivoire' },
  { id: 'fiancailles', group: 'Amour & famille', label: 'Fiançailles', title: 'Félicitations', body: 'Pour vos fiançailles,\ntous nos vœux de bonheur.', font: 'greatvibes', paper: 'ivoire' },
  { id: 'naissance', group: 'Amour & famille', label: 'Naissance', title: 'Bienvenue petit trésor', body: 'Félicitations pour cette\nmerveilleuse naissance.', font: 'cormorant', paper: 'ivoire' },

  /* Attentions */
  { id: 'retablissement', group: 'Attentions', label: 'Visite à l’hôpital — prompt rétablissement', title: 'Prompt rétablissement', body: 'Un peu de douceur pour vous accompagner.\nNous pensons fort à vous.', font: 'cormorant', paper: 'ivoire', cover: { photo: 'fleurs', title: '' } },
  { id: 'retablissement-ar', group: 'Attentions', label: 'شفاكم الله', title: 'شفاكم الله وعافاكم', body: 'لا بأس طهور إن شاء الله', font: 'amiri', paper: 'ivoire', cover: { photo: 'fleurs', title: '' } },
  { id: 'pensee', group: 'Attentions', label: 'Une pensée pour vous', title: 'Une pensée pour vous', body: 'Parce que les petites attentions\nfont les grands moments.', font: 'cormorant' },
  { id: 'merci', group: 'Attentions', label: 'Merci', title: 'Merci', body: 'Pour votre gentillesse\net votre attention.', font: 'playfair' },
  { id: 'felicitations', group: 'Attentions', label: 'Félicitations — réussite, diplôme', title: 'Félicitations', body: 'Pour cette belle réussite,\nbravo et belle suite !', font: 'playfair' },
  { id: 'cremaillere', group: 'Attentions', label: 'Nouvelle maison', title: 'Bienvenue chez vous', body: 'Que ce nouveau foyer\nsoit rempli de bonheur.', font: 'cormorant' },
  { id: 'condoleances', group: 'Attentions', label: 'Condoléances', title: 'Sincères condoléances', body: 'Nos pensées vous accompagnent\ndans ce moment difficile.', font: 'cormorant', paper: 'noir' },

  /* Entreprise */
  { id: 'merci-annee', group: 'Entreprise', label: 'Merci pour cette année', title: 'Merci', body: 'Pour votre confiance et votre fidélité\ntout au long de cette belle année.', font: 'playfair' },
  { id: 'partenaires', group: 'Entreprise', label: 'À nos partenaires', title: 'À nos partenaires', body: 'Merci pour votre confiance\net cette belle collaboration.', font: 'cinzel' },
  { id: 'equipe', group: 'Entreprise', label: 'Merci à l’équipe', title: 'Merci à toute l’équipe', body: 'Pour votre engagement et votre talent\ntout au long de l’année.', font: 'jost' },
  { id: 'bienvenue-client', group: 'Entreprise', label: 'Bienvenue nouveau client', title: 'Bienvenue', body: 'Ravis de vous compter\nparmi nos clients.', font: 'cinzel' },
  { id: 'mission', group: 'Entreprise', label: 'Notre mission', title: 'Notre mission :', body: 'Vous sélectionner les meilleurs produits\nà travers le monde pour faire de votre instant\nde dégustation un moment privilégié.', font: 'cinzel' },
  { id: 'citation', group: 'Entreprise', label: 'Citation', title: '', body: '« Un éclat de douceur,\ncomme un trait de couleur\nsur le temps. »', signature: 'Hédonia', font: 'cormorant' },

  /* Villes */
  city('casablanca', 'Casablanca', 'Une douceur de la ville blanche.'),
  city('marrakech', 'Marrakech', 'Une douceur de la ville ocre.'),
  city('rabat', 'Rabat', 'Une douceur de la ville lumière.'),
  city('fes', 'Fès', 'Une douceur de la cité impériale.'),
  city('chefchaouen', 'Chefchaouen', 'Une douceur de la perle bleue.'),
  city('meknes', 'Meknès', 'Une douceur de la cité ismaélienne.'),
  city('tanger', 'Tanger', 'Une douceur de la porte de l’Afrique.'),
  city('essaouira', 'Essaouira', 'Une douceur de la cité des alizés.'),
  city('ouarzazate', 'Ouarzazate', 'Une douceur de la porte du désert.'),
  city('agadir', 'Agadir', 'Une douceur de la perle du Souss.'),
];

export const OCCASION_GROUPS: OccasionGroup[] = ['Fêtes', 'Maroc', 'Amour & famille', 'Attentions', 'Entreprise', 'Villes du Maroc'];
