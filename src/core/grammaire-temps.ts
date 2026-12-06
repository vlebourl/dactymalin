/* Banque de l'exercice « Passé, présent ou futur ? ». Chaque phrase est
   sujet + verbe conjugué + complément (d'objet, de lieu ou de manière) : les formes viennent des tables
   ci-dessous, jamais d'un service extérieur. L'exercice marche donc hors
   ligne, sans clé ni attente. */

export type Categorie = 'passe' | 'present' | 'futur';
export type Niveau = 'marqueurs' | 'imparfait' | 'passe_compose';
export type Temps = 'passe_compose' | 'imparfait' | 'present' | 'futur_simple';
export type PhraseGrammaire = { phrase: string; categorie: Categorie; indices?: readonly string[] };

/** Les six personnes : je, tu, il, nous, vous, ils. */
type Formes = readonly [string, string, string, string, string, string];
type Verbe = {
  present: Formes;
  imparfait: Formes;
  futur: Formes;
  participe: string;
  complements: readonly string[];
  /** Passé composé avec « être » : le participe s'accorde avec le sujet. */
  etre?: true;
};

const AVOIR: Formes = ['ai', 'as', 'a', 'avons', 'avez', 'ont'];
const ETRE: Formes = ['suis', 'es', 'est', 'sommes', 'êtes', 'sont'];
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

/* Trois familles. Les verbes à complément d'objet et les verbes de mouvement
   ou d'action suivis d'un lieu prennent « avoir » : leur participe ne
   s'accorde jamais, le complément venant après. Les verbes marqués `etre`
   prennent « être » : leur participe s'accorde avec le sujet. Pas de possessif
   dans les compléments (« son sac » irait mal avec « je »). */
const avecEtre = (verbe: Verbe): Verbe => ({ ...verbe, etre: true });

export const VERBES: readonly Verbe[] = [
  premierGroupe('chanter', ['une chanson', 'une comptine', 'un refrain', 'une berceuse']),
  premierGroupe('dessiner', ['un soleil', 'une maison', 'un arbre', 'un bateau', 'une fusée']),
  premierGroupe('regarder', ['un film', 'les étoiles', 'un dessin animé', 'les nuages', 'un spectacle']),
  premierGroupe('écouter', ['une histoire', 'la radio', 'de la musique', 'la pluie', 'un conte']),
  premierGroupe('laver', ['la voiture', 'les assiettes', 'le vélo', 'les verres', 'le chien']),
  premierGroupe('porter', ['un sac', 'un chapeau', 'une valise', 'un panier', 'des bottes']),
  premierGroupe('chercher', ['un trésor', 'les clés', 'un livre', 'le chat', 'des champignons']),
  premierGroupe('trouver', ['un trésor', 'une pièce', 'un caillou', 'une plume', 'un coquillage']),
  premierGroupe('préparer', ['un gâteau', 'la soupe', 'une salade', 'le goûter', 'des crêpes']),
  premierGroupe('réparer', ['le vélo', 'la voiture', 'un jouet', 'la chaise', 'le robinet']),
  premierGroupe('ramasser', ['des feuilles', 'des coquillages', 'des pommes', 'des noisettes', 'du bois']),
  premierGroupe('attraper', ['le ballon', 'un papillon', 'une balle', 'un poisson', 'une sauterelle']),
  premierGroupe('couper', ['le pain', 'une pomme', 'du bois', 'le gâteau', 'une ficelle']),
  premierGroupe('arroser', ['les fleurs', 'le jardin', 'les tomates', 'les salades', 'la pelouse']),
  premierGroupe('planter', ['un arbre', 'des graines', 'des fleurs', 'des radis', 'un rosier']),
  premierGroupe('fermer', ['la porte', 'la fenêtre', 'le livre', 'les volets', 'la boîte']),
  premierGroupe('cacher', ['un cadeau', 'un trésor', 'une lettre', 'une clé', 'des bonbons']),
  premierGroupe('manger', ['une pomme', 'du pain', 'des crêpes', 'une glace', 'des fraises']),
  premierGroupe('ranger', ['la chambre', 'les jouets', 'les livres', 'le garage', 'les crayons']),
  premierGroupe('goûter', ['la soupe', 'un fruit', 'une confiture', 'le gâteau', 'la sauce']),
  premierGroupe('visiter', ['un musée', 'un château', 'une ferme', 'un zoo', 'une grotte']),
  premierGroupe('traverser', ['la rue', 'la rivière', 'la forêt', 'le pont', 'le village']),
  premierGroupe('décorer', ['le sapin', 'la classe', 'un gâteau', 'la chambre', 'la table']),
  premierGroupe('caresser', ['le chat', 'le chien', 'un lapin', 'un poney', 'un agneau']),
  premierGroupe('apporter', ['un cadeau', 'des fleurs', 'le goûter', 'un gâteau', 'une lettre']),
  premierGroupe('donner', ['un cadeau', 'une fleur', 'un bonbon', 'un conseil']),
  premierGroupe('montrer', ['un dessin', 'une photo', 'le chemin', 'une carte']),
  premierGroupe('raconter', ['une histoire', 'une blague', 'un secret', 'un rêve']),
  premierGroupe('inventer', ['une histoire', 'un jeu', 'une chanson', 'une machine']),
  premierGroupe('découper', ['une image', 'du papier', 'un carton', 'une étoile']),
  premierGroupe('coller', ['une image', 'un timbre', 'une étiquette', 'une gommette']),
  premierGroupe('brosser', ['le cheval', 'le chien', 'le tapis', 'un poney']),
  premierGroupe('compter', ['les moutons', 'les billes', 'les étoiles', 'les marches']),
  premierGroupe('observer', ['les étoiles', 'un oiseau', 'une fourmi', 'les nuages', 'un escargot']),
  premierGroupe('gagner', ['la course', 'le match', 'une médaille', 'un prix']),
  premierGroupe('garder', ['un secret', 'le chien', 'les moutons', 'la maison']),
  premierGroupe('pousser', ['la brouette', 'la porte', 'le chariot', 'la poussette']),
  premierGroupe('tirer', ['la corde', 'le traîneau', 'la charrette', 'la luge']),
  premierGroupe('soigner', ['un oiseau', 'le chat', 'un cheval', 'un hérisson']),
  premierGroupe('allumer', ['la lampe', 'le feu', 'une bougie', 'la radio']),
  premierGroupe('quitter', ['la maison', 'la classe', 'le parc', 'la plage']),
  premierGroupe('emporter', ['un parapluie', 'un sac', 'le goûter', 'une gourde']),
  premierGroupe('cuisiner', ['un gratin', 'une tarte', 'des légumes', 'une soupe']),
  premierGroupe('éplucher', ['une orange', 'les carottes', 'une pomme', 'une banane']),
  premierGroupe('installer', ['la tente', 'une étagère', 'la table', 'un hamac']),
  premierGroupe('tricoter', ['une écharpe', 'un bonnet', 'un pull', 'des chaussettes']),
  deuxiemeGroupe('finir', ['le puzzle', 'un dessin', 'la soupe', 'le livre']),
  deuxiemeGroupe('choisir', ['un livre', 'un gâteau', 'un jeu', 'une histoire']),
  deuxiemeGroupe('remplir', ['le seau', 'la bouteille', 'l’arrosoir', 'le panier']),
  deuxiemeGroupe('nourrir', ['le chat', 'les poules', 'le lapin', 'les canards']),
  deuxiemeGroupe('réussir', ['un gâteau', 'le puzzle', 'un tour de magie', 'une tarte']),
  autre(['lis', 'lis', 'lit', 'lisons', 'lisez', 'lisent'], 'lis', 'lir', 'lu', [
    'un livre', 'une histoire', 'une lettre', 'un conte', 'une recette',
  ]),
  autre(['écris', 'écris', 'écrit', 'écrivons', 'écrivez', 'écrivent'], 'écriv', 'écrir', 'écrit', [
    'une lettre', 'un poème', 'une histoire', 'une carte', 'un message',
  ]),
  autre(['bois', 'bois', 'boit', 'buvons', 'buvez', 'boivent'], 'buv', 'boir', 'bu', [
    'du lait', 'un jus de pomme', 'de l’eau', 'un chocolat chaud', 'de la limonade',
  ]),
  autre(['prends', 'prends', 'prend', 'prenons', 'prenez', 'prennent'], 'pren', 'prendr', 'pris', [
    'le train', 'un livre', 'un parapluie', 'le bus', 'une photo',
  ]),
  autre(['apprends', 'apprends', 'apprend', 'apprenons', 'apprenez', 'apprennent'], 'appren', 'apprendr', 'appris', [
    'une poésie', 'une chanson', 'la leçon', 'un tour de magie',
  ]),
  autre(['fais', 'fais', 'fait', 'faisons', 'faites', 'font'], 'fais', 'fer', 'fait', [
    'un gâteau', 'un dessin', 'une cabane', 'un puzzle', 'une tarte',
  ]),
  autre(['vois', 'vois', 'voit', 'voyons', 'voyez', 'voient'], 'voy', 'verr', 'vu', [
    'un arc-en-ciel', 'un écureuil', 'la mer', 'une étoile filante', 'un renard',
  ]),
  autre(
    ['construis', 'construis', 'construit', 'construisons', 'construisez', 'construisent'],
    'construis', 'construir', 'construit',
    ['une cabane', 'un château', 'un bateau', 'un igloo', 'une tour'],
  ),
  autre(
    ['conduis', 'conduis', 'conduit', 'conduisons', 'conduisez', 'conduisent'],
    'conduis', 'conduir', 'conduit',
    ['le tracteur', 'le bus', 'la voiture', 'le camion'],
  ),
  autre(['ouvre', 'ouvres', 'ouvre', 'ouvrons', 'ouvrez', 'ouvrent'], 'ouvr', 'ouvrir', 'ouvert', [
    'la porte', 'un cadeau', 'la fenêtre', 'la boîte', 'les volets',
  ]),
  autre(['offre', 'offres', 'offre', 'offrons', 'offrez', 'offrent'], 'offr', 'offrir', 'offert', [
    'un cadeau', 'des fleurs', 'un livre', 'un dessin',
  ]),
  autre(
    ['découvre', 'découvres', 'découvre', 'découvrons', 'découvrez', 'découvrent'],
    'découvr', 'découvrir', 'découvert',
    ['un trésor', 'une grotte', 'une île', 'un passage secret'],
  ),
  autre(['cueille', 'cueilles', 'cueille', 'cueillons', 'cueillez', 'cueillent'], 'cueill', 'cueiller', 'cueilli', [
    'des fraises', 'une fleur', 'des cerises', 'des mûres',
  ]),
  autre(['vends', 'vends', 'vend', 'vendons', 'vendez', 'vendent'], 'vend', 'vendr', 'vendu', [
    'des légumes', 'du pain', 'des fleurs', 'des fruits', 'du miel',
  ]),
  autre(['attends', 'attends', 'attend', 'attendons', 'attendez', 'attendent'], 'attend', 'attendr', 'attendu', [
    'le bus', 'le train', 'un copain', 'la récréation',
  ]),
  autre(['entends', 'entends', 'entend', 'entendons', 'entendez', 'entendent'], 'entend', 'entendr', 'entendu', [
    'un bruit', 'la cloche', 'un oiseau', 'le tonnerre',
  ]),
  autre(['perds', 'perds', 'perd', 'perdons', 'perdez', 'perdent'], 'perd', 'perdr', 'perdu', [
    'les clés', 'un gant', 'la partie', 'une dent',
  ]),
  autre(['mets', 'mets', 'met', 'mettons', 'mettez', 'mettent'], 'mett', 'mettr', 'mis', [
    'un manteau', 'un bonnet', 'la table', 'des bottes', 'une écharpe',
  ]),
  autre(['tiens', 'tiens', 'tient', 'tenons', 'tenez', 'tiennent'], 'ten', 'tiendr', 'tenu', [
    'la corde', 'un parapluie', 'la rampe', 'une lanterne',
  ]),
  autre(['reçois', 'reçois', 'reçoit', 'recevons', 'recevez', 'reçoivent'], 'recev', 'recevr', 'reçu', [
    'un cadeau', 'une lettre', 'un colis', 'une carte',
  ]),
  autre(['sers', 'sers', 'sert', 'servons', 'servez', 'servent'], 'serv', 'servir', 'servi', [
    'le dessert', 'la soupe', 'le goûter', 'le repas',
  ]),

  /* Verbes sans complément d'objet, suivis d'un lieu ou d'une manière. */
  premierGroupe('jouer', ['dans le jardin', 'au ballon', 'aux billes', 'avec le chien', 'dans la cour']),
  premierGroupe('nager', ['dans la piscine', 'dans le lac', 'dans la mer', 'sous l’eau']),
  premierGroupe('marcher', ['dans la forêt', 'sur le sable', 'dans la neige', 'sur le chemin']),
  premierGroupe('danser', ['dans le salon', 'sur la scène', 'sous la pluie', 'dans la cour']),
  premierGroupe('sauter', ['dans les flaques', 'sur le lit', 'à la corde', 'dans le foin']),
  premierGroupe('parler', ['à la directrice', 'au téléphone', 'tout bas', 'avec un ami']),
  premierGroupe('voyager', ['en train', 'en bateau', 'en avion', 'à vélo']),
  premierGroupe('travailler', ['dans le jardin', 'à la ferme', 'dans la classe', 'à la bibliothèque']),
  premierGroupe('glisser', ['sur la glace', 'sur le toboggan', 'dans la neige', 'sur la luge']),
  premierGroupe('grimper', ['dans l’arbre', 'sur le rocher', 'sur le mur', 'sur la colline']),
  autre(['dors', 'dors', 'dort', 'dormons', 'dormez', 'dorment'], 'dorm', 'dormir', 'dormi', [
    'sous la tente', 'dans le canapé', 'dans le hamac', 'chez mamie',
  ]),
  autre(['cours', 'cours', 'court', 'courons', 'courez', 'courent'], 'cour', 'courr', 'couru', [
    'dans le parc', 'sur la plage', 'dans le pré', 'sur le stade',
  ]),
  autre(['ris', 'ris', 'rit', 'rions', 'riez', 'rient'], 'ri', 'rir', 'ri', [
    'aux éclats', 'de bon cœur', 'avec les copains', 'pendant le film',
  ]),

  /* Verbes qui prennent « être » au passé composé. */
  ...[
    premierGroupe('tomber', ['dans l’herbe', 'dans la neige', 'de vélo', 'dans une flaque']),
    premierGroupe('arriver', ['à l’école', 'à la gare', 'en retard', 'à la plage']),
    premierGroupe('entrer', ['dans la classe', 'dans la maison', 'dans le magasin', 'dans la grotte']),
    premierGroupe('monter', ['dans le bus', 'dans le train', 'au grenier', 'sur le manège']),
    premierGroupe('rester', ['à la maison', 'au lit', 'dans le jardin', 'à la cantine']),
    premierGroupe('rentrer', ['à la maison', 'de l’école', 'de vacances', 'du marché']),
    premierGroupe('retourner', ['à l’école', 'à la piscine', 'au parc', 'chez le dentiste']),
    autre(['vais', 'vas', 'va', 'allons', 'allez', 'vont'], 'all', 'ir', 'allé', [
      'à la piscine', 'au marché', 'à l’école', 'au cinéma', 'chez mamie',
    ]),
    autre(['viens', 'viens', 'vient', 'venons', 'venez', 'viennent'], 'ven', 'viendr', 'venu', [
      'à la fête', 'à la maison', 'au parc', 'à la kermesse',
    ]),
    autre(['pars', 'pars', 'part', 'partons', 'partez', 'partent'], 'part', 'partir', 'parti', [
      'en vacances', 'à l’école', 'en voyage', 'à la montagne',
    ]),
    autre(['sors', 'sors', 'sort', 'sortons', 'sortez', 'sortent'], 'sort', 'sortir', 'sorti', [
      'de la maison', 'dans la cour', 'du magasin', 'de la piscine',
    ]),
    autre(
      ['descends', 'descends', 'descend', 'descendons', 'descendez', 'descendent'],
      'descend', 'descendr', 'descendu',
      ['du bus', 'à la cave', 'de l’arbre', 'du train'],
    ),
  ].map(avecEtre),
];

/** Sujet, rang de sa personne dans les tables (0 = je … 5 = ils) et genre.
    Le genre de « je », « tu », « on », « nous » et « vous » dépend de qui
    parle : il reste inconnu. */
type Genre = 'm' | 'f' | null;
type Sujet = readonly [string, number, Genre];
export const PRONOMS: readonly Sujet[] = [
  ['je', 0, null], ['tu', 1, null], ['il', 2, 'm'], ['elle', 2, 'f'], ['on', 2, null],
  ['nous', 3, null], ['vous', 4, null], ['ils', 5, 'm'], ['elles', 5, 'f'],
];
const sujets = (personne: number, genre: Genre, noms: readonly string[]): Sujet[] =>
  noms.map((nom): Sujet => [nom, personne, genre]);
/* Des personnes seulement : « Les fourmis lisent un livre » amuserait, mais
   détournerait l'enfant de la question posée. */
export const NOMS: readonly Sujet[] = [
  ...sujets(2, 'm', [
    'papa', 'mon frère', 'mon grand-père', 'mon cousin', 'mon oncle', 'le voisin',
    'le maître', 'le boulanger', 'le facteur', 'le docteur', 'le pilote', 'le jardinier', 'le pompier',
    'le dragon', 'le pirate', 'le robot', 'le chevalier', 'le géant', 'le clown',
    'Tom', 'Maël', 'Noah', 'Hugo', 'Sami', 'Lucas', 'Malo',
  ]),
  ...sujets(2, 'f', [
    'maman', 'ma sœur', 'ma grand-mère', 'ma cousine', 'ma tante', 'la voisine',
    'la maîtresse', 'la boulangère', 'la pompière', 'la vétérinaire', 'la cuisinière', 'la factrice',
    'la sorcière', 'la princesse', 'la fée',
    'Léa', 'Inès', 'Jade', 'Chloé', 'Emma', 'Lina', 'Zoé',
    'toute la classe',
  ]),
  ...sujets(5, 'm', ['mes parents', 'les lutins', 'mes amis', 'les enfants', 'les voisins', 'les garçons', 'les pompiers']),
  ...sujets(5, 'f', ['mes cousines', 'les filles', 'mes sœurs', 'les sorcières']),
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
export function conjuguer(verbe: Verbe, temps: Temps, personne: number, genre: Genre = 'm'): string {
  if (temps === 'passe_compose') {
    if (!verbe.etre) return `${AVOIR[personne]} ${verbe.participe}`;
    /* Avec « être », le participe s'accorde : « elle est tombée », « ils sont tombés ». */
    return `${ETRE[personne]} ${verbe.participe}${genre === 'f' ? 'e' : ''}${personne >= 3 ? 's' : ''}`;
  }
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
  const famille = alea() < 0.5 ? PRONOMS : NOMS;
  const verbe = choisir(VERBES, alea);
  /* Avec « être », seuls les sujets au genre connu : l'accord du participe
     ne se devine pas pour « je » ou « nous ». */
  const [sujet, personne, genre] = choisir(verbe.etre ? famille.filter(([, , g]) => g !== null) : famille, alea);
  const forme = conjuguer(verbe, temps, personne, genre);
  const noyau = `${assembler(sujet, forme)} ${choisir(verbe.complements, alea)}`;
  const phrase =
    marqueur && !enFin
      ? `${marqueur}, ${noyau}.`
      : `${majuscule(noyau)}${marqueur ? ` ${minuscule(marqueur)}` : ''}.`;
  return { phrase, categorie, indices: [...(marqueur ? [marqueur] : []), forme] };
}
