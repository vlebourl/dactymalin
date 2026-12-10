import type { Question } from './grammaire-banque';

/* Banque de l’exercice « Nom propre ou nom commun ? » : 100 noms propres et
   100 noms communs, chacun cité une seule fois dans sa phrase. La consigne
   cite le mot tel qu’il est écrit : en début de phrase, la majuscule ne suffit
   donc pas à répondre.
   Décisions de Vincent (5 décembre 2026) :
   - les jours et les mois sont des noms communs, parfois en début de phrase ;
   - des noms propres précédés d’un déterminant (la Loire, les Alpes) ;
   - exclus : noms d’habitants, marques, Maman et Papa, astres (Terre, Lune). */

const NATURES = {
  personne: 'd’une personne précise',
  animal: 'd’un animal précis',
  ville: 'd’une ville précise',
  pays: 'd’un pays précis',
  fleuve: 'd’un fleuve précis',
  riviere: 'd’une rivière précise',
  montagnes: 'de montagnes précises',
  mer: 'd’une mer précise',
  ocean: 'd’un océan précis',
  ile: 'd’une île précise',
  fete: 'd’une fête précise',
} as const;

type Nature = keyof typeof NATURES;

/* [phrase, nom propre, ce qu’il nomme] */
const NOMS_PROPRES: readonly (readonly [string, string, Nature])[] = [
  // Précédés d’un déterminant.
  ['Le bateau descend la Loire.', 'Loire', 'fleuve'],
  ['Les touristes visitent la France.', 'France', 'pays'],
  ['Mon oncle habite au Canada.', 'Canada', 'pays'],
  ['La Seine traverse la ville.', 'Seine', 'fleuve'],
  ['Hugo admire les Alpes.', 'Alpes', 'montagnes'],
  ['Le Rhône coule vers la mer.', 'Rhône', 'fleuve'],
  ['Nina découvre la Corse.', 'Corse', 'ile'],
  ['Mon père connaît bien le Portugal.', 'Portugal', 'pays'],
  ['Les cigognes survolent l’Espagne.', 'Espagne', 'pays'],
  ['Le Nil traverse le désert.', 'Nil', 'fleuve'],
  ['Sami regarde une carte de l’Italie.', 'Italie', 'pays'],
  ['Les marmottes vivent dans les Pyrénées.', 'Pyrénées', 'montagnes'],
  ['Le Rhin sépare deux pays.', 'Rhin', 'fleuve'],
  ['Ma tante revient du Japon.', 'Japon', 'pays'],
  ['Le paquebot traverse la Méditerranée.', 'Méditerranée', 'mer'],
  ['Le voilier traverse l’Atlantique.', 'Atlantique', 'ocean'],
  ['Les vaches broutent dans les Vosges.', 'Vosges', 'montagnes'],
  ['Lucas visite la Suisse.', 'Suisse', 'pays'],
  ['La Garonne passe à Bordeaux.', 'Garonne', 'fleuve'],
  ['Emma montre la Belgique sur le globe.', 'Belgique', 'pays'],
  ['Le Danube traverse plusieurs pays.', 'Danube', 'fleuve'],
  ['Maël a une photo du Maroc.', 'Maroc', 'pays'],
  ['Mon voisin vient du Brésil.', 'Brésil', 'pays'],
  ['La Martinique est une île.', 'Martinique', 'ile'],
  ['Mon grand-père pêche dans la Dordogne.', 'Dordogne', 'riviere'],
  // En début de phrase.
  ['Léa caresse le chat.', 'Léa', 'personne'],
  ['Tom range sa chambre.', 'Tom', 'personne'],
  ['Inès lit une histoire.', 'Inès', 'personne'],
  ['Noé joue au ballon.', 'Noé', 'personne'],
  ['Zoé dessine une maison.', 'Zoé', 'personne'],
  ['Malo plante une graine.', 'Malo', 'personne'],
  ['Chloé chante une chanson.', 'Chloé', 'personne'],
  ['Yanis lance la balle.', 'Yanis', 'personne'],
  ['Clara mange une pomme.', 'Clara', 'personne'],
  ['Théo ouvre la porte.', 'Théo', 'personne'],
  ['Alice nourrit les poules.', 'Alice', 'personne'],
  ['Adam répare son vélo.', 'Adam', 'personne'],
  ['Manon arrose les fleurs.', 'Manon', 'personne'],
  ['Arthur cherche ses lunettes.', 'Arthur', 'personne'],
  ['Rex aboie dans le jardin.', 'Rex', 'animal'],
  ['Médor, notre chien, garde la maison.', 'Médor', 'animal'],
  ['Tigrou, notre chat, dort sur le canapé.', 'Tigrou', 'animal'],
  ['Kiki, le perroquet, répète tous les mots.', 'Kiki', 'animal'],
  ['Paris est une grande ville.', 'Paris', 'ville'],
  ['Lyon est au bord du Rhône.', 'Lyon', 'ville'],
  ['Marseille a un grand port.', 'Marseille', 'ville'],
  ['Noël arrive bientôt.', 'Noël', 'fete'],
  // Au milieu de la phrase.
  ['Le chien de Lina s’appelle Rex.', 'Lina', 'personne'],
  ['Mon chat s’appelle Félix.', 'Félix', 'animal'],
  ['Le poney s’appelle Gaston.', 'Gaston', 'animal'],
  ['Le chat noir s’appelle Zorro.', 'Zorro', 'animal'],
  ['Notre chien Milou court vite.', 'Milou', 'animal'],
  ['Notre tortue s’appelle Caroline.', 'Caroline', 'animal'],
  ['Nous partons à Lille.', 'Lille', 'ville'],
  ['Ma grand-mère habite à Nantes.', 'Nantes', 'ville'],
  ['Le train arrive à Bordeaux.', 'Bordeaux', 'ville'],
  ['Mon cousin vit à Strasbourg.', 'Strasbourg', 'ville'],
  ['L’avion atterrit à Toulouse.', 'Toulouse', 'ville'],
  ['La classe visite Rome.', 'Rome', 'ville'],
  ['Ma tante prend le train pour Grenoble.', 'Grenoble', 'ville'],
  ['Cet été, nous visitons Londres.', 'Londres', 'ville'],
  ['Le bateau part de Toulon.', 'Toulon', 'ville'],
  ['Mon oncle travaille à Dijon.', 'Dijon', 'ville'],
  ['Le cirque arrive à Metz.', 'Metz', 'ville'],
  ['La course finit à Annecy.', 'Annecy', 'ville'],
  ['Nous faisons des châteaux de sable à Biarritz.', 'Biarritz', 'ville'],
  ['Les enfants dansent sur le pont d’Avignon.', 'Avignon', 'ville'],
  ['Mes parents visitent Venise.', 'Venise', 'ville'],
  ['Le musée de Madrid est immense.', 'Madrid', 'ville'],
  ['Le train part pour Bruxelles.', 'Bruxelles', 'ville'],
  ['Mon parrain habite à Genève.', 'Genève', 'ville'],
  ['Mon père travaille à Limoges.', 'Limoges', 'ville'],
  ['Le marché de Rouen est ouvert.', 'Rouen', 'ville'],
  ['Nous visitons Berlin en avril.', 'Berlin', 'ville'],
  ['Mon correspondant habite à Montréal.', 'Montréal', 'ville'],
  ['Les cloches reviennent à Pâques.', 'Pâques', 'fete'],
  ['Nous mangeons une crêpe avec Hugo.', 'Hugo', 'personne'],
  ['Le facteur apporte une lettre à Emma.', 'Emma', 'personne'],
  ['Le chat dort près de Sami.', 'Sami', 'personne'],
  ['La maîtresse félicite Nathan.', 'Nathan', 'personne'],
  ['Mon frère joue avec Lucas.', 'Lucas', 'personne'],
  ['Le bébé sourit à Louise.', 'Louise', 'personne'],
  ['Le chien suit Julie partout.', 'Julie', 'personne'],
  ['J’écris une carte à Samuel.', 'Samuel', 'personne'],
  ['La voisine invite Mila.', 'Mila', 'personne'],
  ['Le lapin de Jules mange une carotte.', 'Jules', 'personne'],
  ['Nous fêtons l’anniversaire de Maya.', 'Maya', 'personne'],
  ['Le vélo de Paul est rouge.', 'Paul', 'personne'],
  ['Le grand-père raconte une histoire à Elsa.', 'Elsa', 'personne'],
  ['Les enfants attendent Rayan.', 'Rayan', 'personne'],
  ['La balle roule vers Oscar.', 'Oscar', 'personne'],
  ['Le gâteau est pour Gabriel.', 'Gabriel', 'personne'],
  ['Ma sœur prête son livre à Éva.', 'Éva', 'personne'],
  ['Le cheval de Sarah galope.', 'Sarah', 'personne'],
  ['Ce soir, Léo prend son bain.', 'Léo', 'personne'],
  ['Demain, Aya va à la piscine.', 'Aya', 'personne'],
  ['Le hamster d’Idris dort.', 'Idris', 'personne'],
  ['Le pompier aide Lou.', 'Lou', 'personne'],
  ['Le maître appelle Nina au tableau.', 'Nina', 'personne'],
  ['Nous envoyons un dessin à Anna.', 'Anna', 'personne'],
];

/* [phrase, nom commun, ce qu’il nomme : « tous les … », ou bien la semaine ou
   l’année pour un jour ou un mois] */
const NOMS_COMMUNS: readonly (readonly [string, string, string])[] = [
  // Jours et mois en début de phrase : leur majuscule vient de la phrase.
  ['Lundi, Léa va à la piscine.', 'Lundi', 'semaine'],
  ['Mercredi, nous jouons au parc.', 'Mercredi', 'semaine'],
  ['Samedi, Tom fait du vélo.', 'Samedi', 'semaine'],
  ['Dimanche, la famille déjeune ensemble.', 'Dimanche', 'semaine'],
  ['Mardi, la classe va à la bibliothèque.', 'Mardi', 'semaine'],
  ['Janvier est un mois froid.', 'Janvier', 'année'],
  ['Juillet commence demain.', 'Juillet', 'année'],
  ['Décembre apporte la neige.', 'Décembre', 'année'],
  // Jours et mois au milieu de la phrase.
  ['La piscine ferme le jeudi.', 'jeudi', 'semaine'],
  ['Le marché a lieu le vendredi.', 'vendredi', 'semaine'],
  ['Nina a cours de danse le mercredi.', 'mercredi', 'semaine'],
  ['Nous partons en vacances en août.', 'août', 'année'],
  ['Mon anniversaire tombe en mai.', 'mai', 'année'],
  ['Les feuilles tombent en octobre.', 'octobre', 'année'],
  ['La rentrée a lieu en septembre.', 'septembre', 'année'],
  ['Les fleurs poussent en avril.', 'avril', 'année'],
  // Les autres noms communs.
  ['Le chien de Hugo aboie.', 'chien', 'tous les chiens'],
  ['Tom mange une pomme.', 'pomme', 'toutes les pommes'],
  ['La voiture roule vite.', 'voiture', 'toutes les voitures'],
  ['Inès ouvre la fenêtre.', 'fenêtre', 'toutes les fenêtres'],
  ['Le boulanger prépare le pain.', 'boulanger', 'tous les boulangers'],
  ['Lucas lit un livre.', 'livre', 'tous les livres'],
  ['Le cheval galope dans le pré.', 'cheval', 'tous les chevaux'],
  ['Ma sœur range ses crayons.', 'crayons', 'tous les crayons'],
  ['Emma arrose la plante.', 'plante', 'toutes les plantes'],
  ['Le facteur apporte le courrier.', 'facteur', 'tous les facteurs'],
  ['Les oiseaux chantent dans l’arbre.', 'arbre', 'tous les arbres'],
  ['Zoé porte un chapeau.', 'chapeau', 'tous les chapeaux'],
  ['La maîtresse écrit au tableau.', 'maîtresse', 'toutes les maîtresses'],
  ['Le bébé boit son biberon.', 'biberon', 'tous les biberons'],
  ['Sami construit une cabane.', 'cabane', 'toutes les cabanes'],
  ['La vache donne du lait.', 'vache', 'toutes les vaches'],
  ['Le pompier éteint le feu.', 'pompier', 'tous les pompiers'],
  ['Noé cherche son ballon.', 'ballon', 'tous les ballons'],
  ['La souris mange le fromage.', 'souris', 'toutes les souris'],
  ['Le train entre en gare.', 'train', 'tous les trains'],
  ['Malo lave son vélo.', 'vélo', 'tous les vélos'],
  ['La poule pond un œuf.', 'œuf', 'tous les œufs'],
  ['Nina dessine un papillon.', 'papillon', 'tous les papillons'],
  ['Le jardinier taille la haie.', 'haie', 'toutes les haies'],
  ['Chloé met ses bottes.', 'bottes', 'toutes les bottes'],
  ['Le lapin grignote une carotte.', 'carotte', 'toutes les carottes'],
  ['Yanis monte dans le bus.', 'bus', 'tous les bus'],
  ['La grenouille saute dans la mare.', 'mare', 'toutes les mares'],
  ['Le pilote conduit l’avion.', 'avion', 'tous les avions'],
  ['Anna prend son parapluie.', 'parapluie', 'tous les parapluies'],
  ['Le chat dort sur le tapis.', 'tapis', 'tous les tapis'],
  ['Le renard se cache dans la forêt.', 'forêt', 'toutes les forêts'],
  ['Hugo épluche une banane.', 'banane', 'toutes les bananes'],
  ['La lampe éclaire la chambre.', 'lampe', 'toutes les lampes'],
  ['Le cuisinier goûte la soupe.', 'cuisinier', 'tous les cuisiniers'],
  ['Mila caresse le poney.', 'poney', 'tous les poneys'],
  ['Les enfants jouent dans la cour.', 'cour', 'toutes les cours'],
  ['Le bateau entre dans le port.', 'port', 'tous les ports'],
  ['Paul ouvre son cartable.', 'cartable', 'tous les cartables'],
  ['La tortue avance lentement.', 'tortue', 'toutes les tortues'],
  ['Mon oncle conduit un camion.', 'camion', 'tous les camions'],
  ['La fermière nourrit les cochons.', 'cochons', 'tous les cochons'],
  ['Le médecin soigne Léo.', 'médecin', 'tous les médecins'],
  ['Clara range les assiettes.', 'assiettes', 'toutes les assiettes'],
  ['Le hibou chasse la nuit.', 'hibou', 'tous les hiboux'],
  ['Théo construit un château de sable.', 'château', 'tous les châteaux'],
  ['L’abeille butine une fleur.', 'fleur', 'toutes les fleurs'],
  ['Le singe mange une banane.', 'singe', 'tous les singes'],
  ['La sorcière prépare une potion.', 'potion', 'toutes les potions'],
  ['Le dragon crache du feu.', 'dragon', 'tous les dragons'],
  ['Le chevalier monte à cheval.', 'chevalier', 'tous les chevaliers'],
  ['Adam pose son verre sur la table.', 'table', 'toutes les tables'],
  ['Le dauphin saute hors de l’eau.', 'dauphin', 'tous les dauphins'],
  ['Le hérisson traverse le chemin.', 'chemin', 'tous les chemins'],
  ['Lou souffle les bougies.', 'bougies', 'toutes les bougies'],
  ['La classe visite le musée.', 'musée', 'tous les musées'],
  ['Le pirate cache son trésor.', 'trésor', 'tous les trésors'],
  ['Arthur attache ses lacets.', 'lacets', 'tous les lacets'],
  ['La girafe mange des feuilles.', 'girafe', 'toutes les girafes'],
  ['Le clown fait rire les enfants.', 'clown', 'tous les clowns'],
  ['Manon peint un tableau.', 'tableau', 'tous les tableaux'],
  ['Le vent pousse les nuages.', 'nuages', 'tous les nuages'],
  ['Le robot range les jouets.', 'robot', 'tous les robots'],
  ['La princesse habite un château.', 'princesse', 'toutes les princesses'],
  ['Le chien rapporte le bâton.', 'bâton', 'tous les bâtons'],
  ['Gabriel boit un verre de lait.', 'verre', 'tous les verres'],
  ['La baleine nage dans l’océan.', 'océan', 'tous les océans'],
  ['Le fleuve traverse la ville.', 'fleuve', 'tous les fleuves'],
  ['Les randonneurs grimpent sur la montagne.', 'montagne', 'toutes les montagnes'],
  ['Ma cousine habite dans une grande ville.', 'ville', 'toutes les villes'],
  ['Mon correspondant vit dans un autre pays.', 'pays', 'tous les pays'],
  ['Le canard nage sur la rivière.', 'rivière', 'toutes les rivières'],
  ['Le bateau s’approche de l’île.', 'île', 'toutes les îles'],
  ['Nous nous baignons dans la mer.', 'mer', 'toutes les mers'],
  ['Elsa nourrit son poisson rouge.', 'poisson', 'tous les poissons'],
  ['Le maçon construit un mur.', 'mur', 'tous les murs'],
  ['Rayan enfile son manteau.', 'manteau', 'tous les manteaux'],
  ['La chèvre grimpe sur le rocher.', 'rocher', 'tous les rochers'],
  ['Le chat de Julie chasse une mouche.', 'mouche', 'toutes les mouches'],
  ['La boulangère vend des croissants.', 'croissants', 'tous les croissants'],
  ['Sarah promène son hamster.', 'hamster', 'tous les hamsters'],
  ['Le loup hurle dans la nuit.', 'loup', 'tous les loups'],
  ['Jules mange une glace.', 'glace', 'toutes les glaces'],
  ['Le marin regarde la carte.', 'marin', 'tous les marins'],
];

export const SORTES_DE_NOM = ['Nom propre', 'Nom commun'] as const;

/* Déterminant écrit juste avant le nom propre (« la Loire », « du Japon »). */
export function determinantAvant(phrase: string, mot: string): string | null {
  const avant = phrase.slice(0, phrase.indexOf(mot));
  return /(?:^|\s)(le|la|les|du|au|aux|l’)\s?$/i.exec(avant)?.[1].toLowerCase() ?? null;
}

function indicePropre(phrase: string, mot: string, nature: Nature) {
  const determinant = determinantAvant(phrase, mot);
  return determinant
    ? `« ${mot} » est le nom ${NATURES[nature]} : il garde sa majuscule, même après « ${determinant} ».`
    : `« ${mot} » est le nom ${NATURES[nature]} : il prend toujours une majuscule.`;
}

function indiceCommun(phrase: string, mot: string, nomme: string) {
  if (nomme !== 'semaine' && nomme !== 'année') {
    return `« ${mot} » sert à nommer ${nomme} : il s’écrit sans majuscule.`;
  }
  const revient = `« ${mot} » revient chaque ${nomme}`;
  return phrase.startsWith(mot)
    ? `${revient}. Sa majuscule vient du début de la phrase.`
    : `${revient} : il s’écrit sans majuscule.`;
}

function question(enonce: string, mot: string, solution: (typeof SORTES_DE_NOM)[number], indice: string): Question {
  return {
    enonce,
    consigne: `Le mot « ${mot} » est-il un nom propre ou un nom commun ?`,
    choix: SORTES_DE_NOM,
    indices: [mot],
    cible: mot,
    solution,
    indice,
  };
}

/* Propres et communs alternent : une série tirée au hasard mélange les deux. */
if (NOMS_PROPRES.length !== NOMS_COMMUNS.length) {
  throw new Error('Il faut autant de noms propres que de noms communs.');
}
export const QUESTIONS_PROPRE_COMMUN: readonly Question[] = NOMS_PROPRES.flatMap(
  ([phrase, mot, nature], i) => {
    const [phraseCommune, motCommun, nomme] = NOMS_COMMUNS[i];
    return [
      question(phrase, mot, 'Nom propre', indicePropre(phrase, mot, nature)),
      question(phraseCommune, motCommun, 'Nom commun', indiceCommun(phraseCommune, motCommun, nomme)),
    ];
  },
);

/* Les mêmes noms, sans leur phrase, pour les plateaux « Trouve les noms » :
   un nom commun y est toujours écrit sans majuscule. */
export const MOTS_PROPRES: readonly string[] = [...new Set(NOMS_PROPRES.map(([, mot]) => mot))];
export const MOTS_COMMUNS: readonly string[] = [
  ...new Set(NOMS_COMMUNS.map(([, mot]) => mot.toLowerCase())),
];
