/* Banque de l'exercice « Passé, présent ou futur ? ». Chaque phrase est
   sujet + verbe conjugué + complément : les formes viennent des tables
   ci-dessous, jamais d'un service extérieur. L'exercice marche donc hors
   ligne, sans clé ni attente. */

export type Categorie = 'passe' | 'present' | 'futur';
export type Niveau = 'marqueurs' | 'imparfait' | 'passe_compose';
export type Temps = 'passe_compose' | 'imparfait' | 'present' | 'futur_simple';
export type PhraseGrammaire = { phrase: string; categorie: Categorie; indices?: readonly string[] };

/** Les six personnes : je, tu, il, nous, vous, ils. */
type Formes = readonly [string, string, string, string, string, string];
type Verbe = { present: Formes; imparfait: Formes; futur: Formes; participe: string; complements: readonly string[] };

const AVOIR: Formes = ['ai', 'as', 'a', 'avons', 'avez', 'ont'];
const terminer = (radical: string, fins: Formes): Formes =>
  fins.map((fin) => radical + fin) as unknown as Formes;
const IMPARFAIT: Formes = ['ais', 'ais', 'ait', 'ions', 'iez', 'aient'];
const FUTUR: Formes = ['ai', 'as', 'a', 'ons', 'ez', 'ont'];

/** Verbe régulier en -er. Devant a et o, « g » garde son son doux : mangeons, mangeait. */
function premierGroupe(infinitif: string, complements: readonly string[]): Verbe {
  const radical = infinitif.slice(0, -2);
  const doux = radical.endsWith('g') ? `${radical}e` : radical;
  return {
    present: [`${radical}e`, `${radical}es`, `${radical}e`, `${doux}ons`, `${radical}ez`, `${radical}ent`],
    imparfait: [`${doux}ais`, `${doux}ais`, `${doux}ait`, `${radical}ions`, `${radical}iez`, `${doux}aient`],
    futur: terminer(infinitif, FUTUR),
    participe: `${radical}é`,
    complements,
  };
}

/** Verbe en -ir comme finir : finissons, finissait. */
const deuxiemeGroupe = (infinitif: string, complements: readonly string[]): Verbe => {
  const radical = infinitif.slice(0, -2);
  return autre(
    [`${radical}is`, `${radical}is`, `${radical}it`, `${radical}issons`, `${radical}issez`, `${radical}issent`],
    `${radical}iss`,
    infinitif,
    `${radical}i`,
    complements,
  );
};

/** Tout autre verbe : le présent en entier, puis les radicaux de l'imparfait et du futur. */
function autre(
  present: Formes,
  radicalImparfait: string,
  radicalFutur: string,
  participe: string,
  complements: readonly string[],
): Verbe {
  return {
    present,
    imparfait: terminer(radicalImparfait, IMPARFAIT),
    futur: terminer(radicalFutur, FUTUR),
    participe,
    complements,
  };
}

/* Tous prennent « avoir » au passé composé et un complément placé après le
   verbe : le participe ne s'accorde jamais. Pas de possessif dans les
   compléments (« son sac » irait mal avec « je »). */
export const VERBES: readonly Verbe[] = [
  premierGroupe('chanter', ['une chanson', 'une comptine', 'un refrain']),
  premierGroupe('dessiner', ['un soleil', 'une maison', 'un arbre']),
  premierGroupe('regarder', ['un film', 'les étoiles', 'un dessin animé']),
  premierGroupe('écouter', ['une histoire', 'la radio', 'de la musique']),
  premierGroupe('laver', ['la voiture', 'les assiettes', 'le vélo']),
  premierGroupe('porter', ['un sac', 'un chapeau', 'une valise']),
  premierGroupe('chercher', ['un trésor', 'les clés', 'un livre']),
  premierGroupe('trouver', ['un trésor', 'une pièce', 'un caillou']),
  premierGroupe('préparer', ['un gâteau', 'la soupe', 'une salade']),
  premierGroupe('réparer', ['le vélo', 'la voiture', 'un jouet']),
  premierGroupe('ramasser', ['des feuilles', 'des coquillages', 'des pommes']),
  premierGroupe('attraper', ['le ballon', 'un papillon', 'une balle']),
  premierGroupe('couper', ['le pain', 'une pomme', 'du bois']),
  premierGroupe('arroser', ['les fleurs', 'le jardin', 'les tomates']),
  premierGroupe('planter', ['un arbre', 'des graines', 'des fleurs']),
  premierGroupe('fermer', ['la porte', 'la fenêtre', 'le livre']),
  premierGroupe('cacher', ['un cadeau', 'un trésor', 'une lettre']),
  premierGroupe('manger', ['une pomme', 'du pain', 'des crêpes']),
  premierGroupe('ranger', ['la chambre', 'les jouets', 'les livres']),
  premierGroupe('goûter', ['la soupe', 'un fruit', 'une confiture']),
  premierGroupe('visiter', ['un musée', 'un château', 'une ferme']),
  premierGroupe('traverser', ['la rue', 'la rivière', 'la forêt']),
  premierGroupe('décorer', ['le sapin', 'la classe', 'un gâteau']),
  premierGroupe('caresser', ['le chat', 'le chien', 'un lapin']),
  deuxiemeGroupe('finir', ['le puzzle', 'un dessin', 'la soupe']),
  deuxiemeGroupe('choisir', ['un livre', 'un gâteau', 'un jeu']),
  autre(['lis', 'lis', 'lit', 'lisons', 'lisez', 'lisent'], 'lis', 'lir', 'lu', [
    'un livre', 'une histoire', 'une lettre',
  ]),
  autre(['écris', 'écris', 'écrit', 'écrivons', 'écrivez', 'écrivent'], 'écriv', 'écrir', 'écrit', [
    'une lettre', 'un poème', 'une histoire',
  ]),
  autre(['bois', 'bois', 'boit', 'buvons', 'buvez', 'boivent'], 'buv', 'boir', 'bu', [
    'du lait', 'un jus de pomme', 'de l’eau',
  ]),
  autre(['prends', 'prends', 'prend', 'prenons', 'prenez', 'prennent'], 'pren', 'prendr', 'pris', [
    'le train', 'un livre', 'un parapluie',
  ]),
  autre(['fais', 'fais', 'fait', 'faisons', 'faites', 'font'], 'fais', 'fer', 'fait', [
    'un gâteau', 'un dessin', 'une cabane',
  ]),
  autre(['vois', 'vois', 'voit', 'voyons', 'voyez', 'voient'], 'voy', 'verr', 'vu', [
    'un arc-en-ciel', 'un écureuil', 'la mer',
  ]),
  autre(
    ['construis', 'construis', 'construit', 'construisons', 'construisez', 'construisent'],
    'construis', 'construir', 'construit',
    ['une cabane', 'un château', 'un bateau'],
  ),
  autre(['ouvre', 'ouvres', 'ouvre', 'ouvrons', 'ouvrez', 'ouvrent'], 'ouvr', 'ouvrir', 'ouvert', [
    'la porte', 'un cadeau', 'la fenêtre',
  ]),
  autre(['vends', 'vends', 'vend', 'vendons', 'vendez', 'vendent'], 'vend', 'vendr', 'vendu', [
    'des légumes', 'du pain', 'des fleurs',
  ]),
  autre(['attends', 'attends', 'attend', 'attendons', 'attendez', 'attendent'], 'attend', 'attendr', 'attendu', [
    'le bus', 'le train', 'un copain',
  ]),
  autre(['mets', 'mets', 'met', 'mettons', 'mettez', 'mettent'], 'mett', 'mettr', 'mis', [
    'un manteau', 'un bonnet', 'la table',
  ]),
];

/** Sujet et rang de sa personne dans les tables (0 = je … 5 = ils). */
type Sujet = readonly [string, number];
export const PRONOMS: readonly Sujet[] = [
  ['je', 0], ['tu', 1], ['il', 2], ['elle', 2], ['on', 2], ['nous', 3], ['vous', 4], ['ils', 5], ['elles', 5],
];
/* Des personnes seulement : « Les fourmis lisent un livre » amuserait, mais
   détournerait l'enfant de la question posée. */
export const NOMS: readonly Sujet[] = [
  ...[
    'mon frère', 'ma sœur', 'ma grand-mère', 'mon grand-père', 'mon cousin', 'ma cousine',
    'la maîtresse', 'le maître', 'le boulanger', 'la boulangère', 'le facteur', 'la pompière',
    'le docteur', 'la vétérinaire', 'le pilote', 'la cuisinière', 'le jardinier',
    'le dragon', 'la sorcière', 'le pirate', 'le robot', 'la princesse', 'le chevalier', 'le géant', 'le clown',
    'Léa', 'Tom', 'Maël', 'Inès', 'Noah', 'Jade', 'Hugo', 'Chloé', 'Sami', 'Lucas', 'Emma', 'Malo',
    'toute la classe',
  ].map((nom): Sujet => [nom, 2]),
  ...['mes parents', 'les lutins', 'mes amis', 'les enfants', 'les voisins'].map((nom): Sujet => [nom, 5]),
];

/* Une fois sur deux le marqueur ouvre la phrase, suivi d'une virgule (« Hier,
   Léa a mangé une pomme. »), sinon il la ferme (« Léa a mangé une pomme hier. »).
   « Il y a » et « Dans » reçoivent une durée (« Il y a 2 jours »). */
export const MARQUEURS: Record<Categorie, readonly string[]> = {
  passe: ['Hier', 'Avant-hier', 'La semaine dernière', 'Il y a'],
  present: ['Aujourd’hui', 'Maintenant', 'En ce moment'],
  futur: ['Demain', 'Après-demain', 'La semaine prochaine', 'Dans'],
};
const DUREES: readonly string[] = [
  '2 jours', '3 jours', '5 jours', '2 semaines', '3 semaines', '2 mois', '6 mois', '2 ans', '3 ans', '10 ans',
];

/** Sans niveau coché : le passé composé et l'imparfait, sans marqueur. */
const NIVEAUX_PAR_DEFAUT: readonly Niveau[] = ['passe_compose', 'imparfait'];

const choisir = <T>(liste: readonly T[], alea: () => number): T =>
  liste[Math.min(liste.length - 1, Math.floor(alea() * liste.length))]!;
const minuscule = (s: string) => s[0]!.toLowerCase() + s.slice(1);
const majuscule = (s: string) => s[0]!.toUpperCase() + s.slice(1);

/** La forme du verbe telle qu'on la surligne : « a mangé », « mangeait », « mangera ». */
export function conjuguer(verbe: Verbe, temps: Temps, personne: number): string {
  if (temps === 'passe_compose') return `${AVOIR[personne]} ${verbe.participe}`;
  return verbe[temps === 'futur_simple' ? 'futur' : temps][personne]!;
}

/** « je » s'élide devant une voyelle : « j’écoute », « j’ai mangé ». */
const assembler = (sujet: string, forme: string) =>
  sujet === 'je' && /^[aeiouyéèêàâîôû]/i.test(forme) ? `j’${forme}` : `${sujet} ${forme}`;

/**
 * Tire une phrase. Le niveau est pris parmi ceux cochés, la catégorie au tiers.
 * Présent et futur sont de tous les niveaux (sinon la réponse serait toujours
 * « Passé ») ; le niveau dit quel passé on tire, et si la phrase porte un
 * marqueur de temps.
 */
export function tirerPhrase(
  niveaux: readonly Niveau[],
  alea: () => number = Math.random,
): PhraseGrammaire {
  const niveau = choisir(niveaux.length ? niveaux : NIVEAUX_PAR_DEFAUT, alea);
  const categorie = choisir<Categorie>(['passe', 'present', 'futur'], alea);
  const temps: Temps =
    categorie === 'passe'
      ? niveau === 'imparfait' ? 'imparfait' : 'passe_compose'
      : categorie === 'present' ? 'present' : 'futur_simple';
  let marqueur: string | undefined;
  let enFin = false;
  if (niveau === 'marqueurs') {
    marqueur = choisir(MARQUEURS[categorie], alea);
    if (marqueur === 'Il y a' || marqueur === 'Dans') marqueur += ` ${choisir(DUREES, alea)}`;
    enFin = alea() >= 0.5;
  }
  /* Un pronom une fois sur deux : sans cela, « je », « tu », « nous » et
     « vous » seraient noyés parmi les prénoms et les métiers. */
  const [sujet, personne] = choisir(alea() < 0.5 ? PRONOMS : NOMS, alea);
  const verbe = choisir(VERBES, alea);
  const forme = conjuguer(verbe, temps, personne);
  const noyau = `${assembler(sujet, forme)} ${choisir(verbe.complements, alea)}`;
  const phrase =
    marqueur && !enFin
      ? `${marqueur}, ${noyau}.`
      : `${majuscule(noyau)}${marqueur ? ` ${minuscule(marqueur)}` : ''}.`;
  return { phrase, categorie, indices: [...(marqueur ? [marqueur] : []), forme] };
}
