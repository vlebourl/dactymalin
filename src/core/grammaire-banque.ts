import { PHRASES_PAR_SERIE } from './grammaire';

export type Question = {
  enonce: string;
  consigne: string;
  indice: string;
  solution: string;
} & ({ choix: readonly string[] } | { tuiles: readonly string[]; longueur: number });

const PHRASES = [
  ['Lina joue.', 'Lina ne joue pas.'],
  ['Tom écoute la radio.', 'Tom n’écoute pas la radio.'],
  ['Le chat dort.', 'Le chat ne dort pas.'],
  ['Mila ouvre la fenêtre.', 'Mila n’ouvre pas la fenêtre.'],
  ['Sami ferme la porte.', 'Sami ne ferme pas la porte.'],
  ['Emma observe les étoiles.', 'Emma n’observe pas les étoiles.'],
  ['Noé dessine le jardin.', 'Noé ne dessine pas le jardin.'],
  ['Zoé aime le chocolat.', 'Zoé n’aime pas le chocolat.'],
  ['Le chien aboie.', 'Le chien n’aboie pas.'],
  ['Léo lave le vélo.', 'Léo ne lave pas le vélo.'],
  ['Le bébé rit.', 'Le bébé ne rit pas.'],
  ['Anna arrose les fleurs.', 'Anna n’arrose pas les fleurs.'],
  ['Hugo porte le sac.', 'Hugo ne porte pas le sac.'],
  ['Le bateau avance.', 'Le bateau n’avance pas.'],
  ['Maya range les livres.', 'Maya ne range pas les livres.'],
  ['Nina allume la lampe.', 'Nina n’allume pas la lampe.'],
  ['La tortue marche.', 'La tortue ne marche pas.'],
  ['Léa invite Paul.', 'Léa n’invite pas Paul.'],
  ['Jules lit le journal.', 'Jules ne lit pas le journal.'],
  ['La neige fond.', 'La neige ne fond pas.'],
  ['La pluie tombe.', 'La pluie ne tombe pas.'],
  ['Le train arrive.', 'Le train n’arrive pas.'],
  ['Sarah coupe le pain.', 'Sarah ne coupe pas le pain.'],
  ['Les élèves entrent.', 'Les élèves n’entrent pas.'],
  ['Le cheval trotte.', 'Le cheval ne trotte pas.'],
  ['Oscar éteint la lumière.', 'Oscar n’éteint pas la lumière.'],
  ['La grenouille saute.', 'La grenouille ne saute pas.'],
  ['Lou écrit son prénom.', 'Lou n’écrit pas son prénom.'],
  ['Le boulanger prépare la pâte.', 'Le boulanger ne prépare pas la pâte.'],
  ['Le soleil éclaire la cour.', 'Le soleil n’éclaire pas la cour.'],
  ['Maël cherche ses clés.', 'Maël ne cherche pas ses clés.'],
  ['Le réveil indique midi.', 'Le réveil n’indique pas midi.'],
  ['La bougie brûle.', 'La bougie ne brûle pas.'],
  ['Le public applaudit.', 'Le public n’applaudit pas.'],
  ['La souris grignote le fromage.', 'La souris ne grignote pas le fromage.'],
  ['Éva enfile son manteau.', 'Éva n’enfile pas son manteau.'],
  ['Le facteur distribue le courrier.', 'Le facteur ne distribue pas le courrier.'],
  ['Le renard avance.', 'Le renard n’avance pas.'],
  ['La cloche sonne.', 'La cloche ne sonne pas.'],
  ['Aya attrape le ballon.', 'Aya n’attrape pas le ballon.'],
  ['Le pigeon picore.', 'Le pigeon ne picore pas.'],
  ['Les nuages annoncent la pluie.', 'Les nuages n’annoncent pas la pluie.'],
  ['Paul répare sa trottinette.', 'Paul ne répare pas sa trottinette.'],
  ['Le musée accueille les visiteurs.', 'Le musée n’accueille pas les visiteurs.'],
  ['Les abeilles butinent.', 'Les abeilles ne butinent pas.'],
  ['Jade accroche son dessin.', 'Jade n’accroche pas son dessin.'],
  ['Le sapin pousse.', 'Le sapin ne pousse pas.'],
  ['Idris empile les cubes.', 'Idris n’empile pas les cubes.'],
  ['La chouette chasse.', 'La chouette ne chasse pas.'],
  ['Le film amuse les enfants.', 'Le film n’amuse pas les enfants.'],
] as const;

const CONSIGNE_FORME = 'La phrase est-elle affirmative ou négative ?';
const FORMES = ['Affirmative', 'Négative'] as const;
const QUESTIONS_FORME: readonly Question[] = PHRASES.flatMap(([affirmative, negative]) => [
  {
    enonce: affirmative,
    consigne: CONSIGNE_FORME,
    choix: FORMES,
    solution: 'Affirmative',
    indice: 'Le verbe ne porte pas les marques de la négation.',
  },
  {
    enonce: negative,
    consigne: CONSIGNE_FORME,
    choix: FORMES,
    solution: 'Négative',
    indice: indiceNegation(negative),
  },
]);

function indiceNegation(negative: string) {
  return negative.includes(' n’')
    ? '« n’ » et « pas » entourent le verbe.'
    : '« ne » et « pas » entourent le verbe.';
}

function mots(texte: string): string[] {
  return texte.replace(/\.$/, '').split(' ');
}

const QUESTIONS_NEGATION: readonly Question[] = PHRASES.map(([enonce, solution]) => ({
  enonce,
  consigne: 'Mets la phrase à la forme négative. Une tuile restera de côté.',
  solution,
  tuiles: [...mots(enonce), 'ne', 'n’', 'pas'],
  longueur: mots(enonce).length + 2,
  indice: indiceNegation(solution),
}));

const GROUPES = [
  ['le petit chat', 'les petits chats'],
  ['la petite souris', 'les petites souris'],
  ['un jouet', 'des jouets'],
  ['une pomme', 'des pommes'],
  ['un crayon bleu', 'des crayons bleus'],
  ['la porte', 'les portes'],
  ['une fleur jaune', 'des fleurs jaunes'],
  ['le gros ours', 'les gros ours'],
  ['un vélo', 'des vélos'],
  ['la grande table', 'les grandes tables'],
  ['un tapis', 'des tapis'],
  ['une chaussure rouge', 'des chaussures rouges'],
  ['le ballon', 'les ballons'],
  ['une image drôle', 'des images drôles'],
  ['un radis', 'des radis'],
  ['la feuille verte', 'les feuilles vertes'],
  ['un lapin blanc', 'des lapins blancs'],
  ['une étoile', 'des étoiles'],
  ['le grand arbre', 'les grands arbres'],
  ['une fourmi', 'des fourmis'],
  ['le chien noir', 'les chiens noirs'],
  ['la chemise rayée', 'les chemises rayées'],
  ['un citron', 'des citrons'],
  ['une bouteille vide', 'des bouteilles vides'],
  ['le tapis vert', 'les tapis verts'],
  ['la petite grenouille', 'les petites grenouilles'],
  ['un bras', 'des bras'],
  ['une assiette ronde', 'des assiettes rondes'],
  ['le banc', 'les bancs'],
  ['la pie bavarde', 'les pies bavardes'],
  ['un renard roux', 'des renards roux'],
  ['une carte postale', 'des cartes postales'],
  ['le cahier neuf', 'les cahiers neufs'],
  ['la noix', 'les noix'],
  ['un fruit mûr', 'des fruits mûrs'],
  ['une écharpe bleue', 'des écharpes bleues'],
  ['le petit pont', 'les petits ponts'],
  ['la clé dorée', 'les clés dorées'],
  ['un biscuit rond', 'des biscuits ronds'],
  ['une poule', 'des poules'],
  ['le bus', 'les bus'],
  ['la robe jaune', 'les robes jaunes'],
  ['un champignon', 'des champignons'],
  ['une pierre grise', 'des pierres grises'],
  ['le gros sac', 'les gros sacs'],
  ['la cuillère', 'les cuillères'],
  ['un nid douillet', 'des nids douillets'],
  ['une banane', 'des bananes'],
  ['le coussin doux', 'les coussins doux'],
  ['la croix', 'les croix'],
] as const;

const NOMBRES = ['Singulier', 'Pluriel'] as const;
const QUESTIONS_NOMBRE: readonly Question[] = GROUPES.flatMap((groupe) =>
  groupe.map((enonce, i) => ({
    enonce,
    consigne: 'Le groupe est-il au singulier ou au pluriel ?',
    choix: NOMBRES,
    solution: NOMBRES[i],
    indice: `« ${mots(enonce)[0]} » indique le ${NOMBRES[i].toLowerCase()}.`,
  })),
);

const QUESTIONS_CHANGEMENT: readonly Question[] = GROUPES.flatMap((groupe) =>
  groupe.map((enonce, i) => {
    const solution = groupe[1 - i];
    const cible = mots(solution);
    return {
      enonce,
      solution,
      consigne: i === 0 ? 'Mets le groupe au pluriel.' : 'Mets le groupe au singulier.',
      tuiles: [...new Set([...mots(enonce), ...cible])],
      longueur: cible.length,
      indice: `« ${mots(enonce)[0]} » devient « ${cible[0]} ». Accorde le nom et l’adjectif s’il y en a un.`,
    };
  }),
);

export const BANQUES = {
  forme: QUESTIONS_FORME,
  negation: QUESTIONS_NEGATION,
  nombre: QUESTIONS_NOMBRE,
  changement: QUESTIONS_CHANGEMENT,
};

export function assemblerTuiles(tuiles: readonly string[], ponctuation: boolean): string {
  const texte = tuiles.join(' ').replace(/’ /g, '’');
  return texte && ponctuation ? `${texte}.` : texte;
}

export function melanger<T>(elements: readonly T[]): T[] {
  const copie = [...elements];
  for (let i = copie.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copie[i], copie[j]] = [copie[j], copie[i]];
  }
  return copie;
}

export function tirerSerie(banque: readonly Question[], vues: ReadonlySet<Question> = new Set()) {
  const questions = melanger(banque.filter((question) => !vues.has(question)))
    .slice(0, PHRASES_PAR_SERIE);
  if (questions.length === PHRASES_PAR_SERIE) {
    return { questions, vues: new Set([...vues, ...questions]) };
  }
  const suivantes = melanger(banque.filter((question) => !questions.includes(question)))
    .slice(0, PHRASES_PAR_SERIE - questions.length);
  return { questions: [...questions, ...suivantes], vues: new Set(suivantes) };
}
