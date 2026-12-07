import { PHRASES_PAR_SERIE } from './grammaire';
import { QUESTIONS_PROPRE_COMMUN } from './grammaire-noms';

export type Question = {
  enonce: string;
  consigne: string;
  indice: string;
  solution: string;
  indices?: readonly string[];
  /** Mot que la consigne désigne : mis en évidence dès l'énoncé, avant la réponse. */
  cible?: string;
  marques?: readonly string[];
} & ({ choix: readonly string[] } | { tuiles: readonly string[]; /** Les tuiles gardent cet ordre au lieu d'être mélangées. */ ordonnees?: true; longueur: number; indicesSolution: { indices?: readonly string[]; marques?: readonly string[] } });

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
  ['Lina regarde le livre.', 'Lina ne regarde pas le livre.'],
  ['Mon frère cherche la craie.', 'Mon frère ne cherche pas la craie.'],
  ['Ma sœur tient le cahier.', 'Ma sœur ne tient pas le cahier.'],
  ['Le jardinier prend la carotte.', 'Le jardinier ne prend pas la carotte.'],
  ['Le renard écoute la souris.', 'Le renard n’écoute pas la souris.'],
  ['Malo plante la graine.', 'Malo ne plante pas la graine.'],
  ['Papa bêche la terre.', 'Papa ne bêche pas la terre.'],
  ['Le chien garde le panier.', 'Le chien ne garde pas le panier.'],
  ['Lina regarde son sac.', 'Lina ne regarde pas son sac.'],
  ['Nina trace le dessin.', 'Nina ne trace pas le dessin.'],
  ['Papa range le panier.', 'Papa ne range pas le panier.'],
  ['La poule aime la graine.', 'La poule n’aime pas la graine.'],
  ['Maman ramasse le crayon.', 'Maman ne ramasse pas le crayon.'],
  ['Malo porte la carotte.', 'Malo ne porte pas la carotte.'],
  ['Mon frère cherche la règle.', 'Mon frère ne cherche pas la règle.'],
  ['Le facteur pose son sac.', 'Le facteur ne pose pas son sac.'],
  ['Maman ramasse le livre.', 'Maman ne ramasse pas le livre.'],
  ['Le chien garde son bol.', 'Le chien ne garde pas son bol.'],
  ['Lina regarde la fleur.', 'Lina ne regarde pas la fleur.'],
  ['Papa range son bol.', 'Papa ne range pas son bol.'],
  ['Mon frère cherche la porte.', 'Mon frère ne cherche pas la porte.'],
  ['Ma sœur tient le panier.', 'Ma sœur ne tient pas le panier.'],
  ['Lina arrose le rosier.', 'Lina n’arrose pas le rosier.'],
  ['Maman ramasse son sac.', 'Maman ne ramasse pas son sac.'],
  ['Le chien garde le dessin.', 'Le chien ne garde pas le dessin.'],
  ['La maîtresse explique la consigne.', 'La maîtresse n’explique pas la consigne.'],
  ['Le maître écrit la date.', 'Le maître n’écrit pas la date.'],
  ['L’élève ouvre son cahier.', 'L’élève n’ouvre pas son cahier.'],
  ['La directrice accueille les familles.', 'La directrice n’accueille pas les familles.'],
  ['Le garçon écoute la leçon.', 'Le garçon n’écoute pas la leçon.'],
  ['La fille apprend sa poésie.', 'La fille n’apprend pas sa poésie.'],
  ['Le lecteur emprunte le livre.', 'Le lecteur n’emprunte pas le livre.'],
  ['La classe observe l’affiche.', 'La classe n’observe pas l’affiche.'],
  ['Le gardien ouvre le portail.', 'Le gardien n’ouvre pas le portail.'],
  ['La cantinière apporte le repas.', 'La cantinière n’apporte pas le repas.'],
  ['Le peintre illustre son cahier.', 'Le peintre n’illustre pas son cahier.'],
  ['La maîtresse annonce la récréation.', 'La maîtresse n’annonce pas la récréation.'],
  ['L’élève utilise son ardoise.', 'L’élève n’utilise pas son ardoise.'],
  ['Le maître évalue le travail.', 'Le maître n’évalue pas le travail.'],
  ['La bibliothécaire accueille les lecteurs.', 'La bibliothécaire n’accueille pas les lecteurs.'],
  ['Le copain invite son voisin.', 'Le copain n’invite pas son voisin.'],
  ['La joueuse attrape le ballon.', 'La joueuse n’attrape pas le ballon.'],
  ['Le joueur adore les billes.', 'Le joueur n’adore pas les billes.'],
  ['La championne observe la cible.', 'La championne n’observe pas la cible.'],
  ['Le garçon imite son héros.', 'Le garçon n’imite pas son héros.'],
  ['La fille organise la partie.', 'La fille n’organise pas la partie.'],
  ['La joueuse utilise son dé.', 'La joueuse n’utilise pas son dé.'],
  ['Le joueur évite les obstacles.', 'Le joueur n’évite pas les obstacles.'],
  ['La copine encourage son équipe.', 'La copine n’encourage pas son équipe.'],
  ['Le frère emballe son cadeau.', 'Le frère n’emballe pas son cadeau.'],
  ['La sœur échange ses cartes.', 'La sœur n’échange pas ses cartes.'],
  ['Le voisin installe le jeu.', 'Le voisin n’installe pas le jeu.'],
  ['La cousine observe la partie.', 'La cousine n’observe pas la partie.'],
  ['Le garçon amuse son équipe.', 'Le garçon n’amuse pas son équipe.'],
  ['La maman ouvre la fenêtre.', 'La maman n’ouvre pas la fenêtre.'],
  ['Le papa aère la chambre.', 'Le papa n’aère pas la chambre.'],
  ['La grand-mère écoute la radio.', 'La grand-mère n’écoute pas la radio.'],
  ['Le grand-père entretient son jardin.', 'Le grand-père n’entretient pas son jardin.'],
  ['L’enfant allume la lampe.', 'L’enfant n’allume pas la lampe.'],
  ['La sœur essuie la table.', 'La sœur n’essuie pas la table.'],
  ['Le frère range son manteau.', 'Le frère ne range pas son manteau.'],
  ['La voisine arrose les plantes.', 'La voisine n’arrose pas les plantes.'],
  ['Le chat observe les oiseaux.', 'Le chat n’observe pas les oiseaux.'],
  ['Le chien attend son maître.', 'Le chien n’attend pas son maître.'],
  ['La maman utilise son panier.', 'La maman n’utilise pas son panier.'],
  ['Le papa entend la sonnette.', 'Le papa n’entend pas la sonnette.'],
  ['La famille admire le tableau.', 'La famille n’admire pas le tableau.'],
  ['L’enfant ouvre son coffre.', 'L’enfant n’ouvre pas son coffre.'],
  ['La tante apporte son gâteau.', 'La tante n’apporte pas son gâteau.'],
  ['Le bébé écoute la chanson.', 'Le bébé n’écoute pas la chanson.'],
  ['La cuisinière épluche les carottes.', 'La cuisinière n’épluche pas les carottes.'],
  ['Le cuisinier ajoute le fromage.', 'Le cuisinier n’ajoute pas le fromage.'],
  ['La maman allume le four.', 'La maman n’allume pas le four.'],
  ['Le papa utilise son tablier.', 'Le papa n’utilise pas son tablier.'],
  ['L’enfant écrase la banane.', 'L’enfant n’écrase pas la banane.'],
  ['La sœur étale la pâte.', 'La sœur n’étale pas la pâte.'],
  ['Le frère enfourne le gâteau.', 'Le frère n’enfourne pas le gâteau.'],
  ['La grand-mère arrose la salade.', 'La grand-mère n’arrose pas la salade.'],
  ['Le grand-père épluche la pomme.', 'Le grand-père n’épluche pas la pomme.'],
  ['La cuisinière observe la cuisson.', 'La cuisinière n’observe pas la cuisson.'],
  ['Le cuisinier ajoute le sel.', 'Le cuisinier n’ajoute pas le sel.'],
  ['La maman essuie son couteau.', 'La maman n’essuie pas son couteau.'],
  ['Le papa ouvre le placard.', 'Le papa n’ouvre pas le placard.'],
  ['L’enfant aide sa sœur.', 'L’enfant n’aide pas sa sœur.'],
  ['La tante invite ses voisins.', 'La tante n’invite pas ses voisins.'],
  ['Le voisin apporte son pain.', 'Le voisin n’apporte pas son pain.'],
  ['La sœur éteint la plaque.', 'La sœur n’éteint pas la plaque.'],
  ['Le frère entend le minuteur.', 'Le frère n’entend pas le minuteur.'],
  ['La famille aime la soupe.', 'La famille n’aime pas la soupe.'],
  ['La maîtresse illustre la leçon.', 'La maîtresse n’illustre pas la leçon.'],
  ['Le joueur engage la partie.', 'Le joueur n’engage pas la partie.'],
  ['La maman essore le linge.', 'La maman n’essore pas le linge.'],
  ['Le cuisinier enfourne la tarte.', 'Le cuisinier n’enfourne pas la tarte.'],
  ['Le garçon observe son puzzle.', 'Le garçon n’observe pas son puzzle.'],
  ['Le renard observe le terrier.', 'Le renard n’observe pas le terrier.'],
  ['La louve allaite ses petits.', 'La louve n’allaite pas ses petits.'],
  ['Le castor abat le bouleau.', 'Le castor n’abat pas le bouleau.'],
  ['La loutre attrape le poisson.', 'La loutre n’attrape pas le poisson.'],
  ['L’ours avale le miel.', 'L’ours n’avale pas le miel.'],
  ['Le lapin écoute le vent.', 'Le lapin n’écoute pas le vent.'],
  ['La chèvre escalade le rocher.', 'La chèvre n’escalade pas le rocher.'],
  ['Le mouton broute l’herbe.', 'Le mouton ne broute pas l’herbe.'],
  ['La vache rumine.', 'La vache ne rumine pas.'],
  ['La poule picore les graines.', 'La poule ne picore pas les graines.'],
  ['L’aigle aperçoit le mulot.', 'L’aigle n’aperçoit pas le mulot.'],
  ['Le hibou écoute la forêt.', 'Le hibou n’écoute pas la forêt.'],
  ['Le hérisson avale le ver.', 'Le hérisson n’avale pas le ver.'],
  ['Le dauphin accompagne le bateau.', 'Le dauphin n’accompagne pas le bateau.'],
  ['La baleine expire l’air.', 'La baleine n’expire pas l’air.'],
  ['La grenouille attrape la mouche.', 'La grenouille n’attrape pas la mouche.'],
  ['Le crapaud avale l’insecte.', 'Le crapaud n’avale pas l’insecte.'],
  ['Le papillon effleure la fleur.', 'Le papillon n’effleure pas la fleur.'],
  ['L’abeille entretient la ruche.', 'L’abeille n’entretient pas la ruche.'],
  ['La fourmi emporte la miette.', 'La fourmi n’emporte pas la miette.'],
  ['La cigogne élève ses petits.', 'La cigogne n’élève pas ses petits.'],
  ['Le perroquet imite le sifflement.', 'Le perroquet n’imite pas le sifflement.'],
  ['Le jardinier arrose les salades.', 'Le jardinier n’arrose pas les salades.'],
  ['La fermière élève ses poules.', 'La fermière n’élève pas ses poules.'],
  ['Le vétérinaire examine le chat.', 'Le vétérinaire n’examine pas le chat.'],
  ['Le berger accompagne les moutons.', 'Le berger n’accompagne pas les moutons.'],
  ['La bergère observe le troupeau.', 'La bergère n’observe pas le troupeau.'],
  ['Le pêcheur appâte son hameçon.', 'Le pêcheur n’appâte pas son hameçon.'],
  ['La soigneuse alimente le panda.', 'La soigneuse n’alimente pas le panda.'],
  ['Le botaniste étudie la plante.', 'Le botaniste n’étudie pas la plante.'],
  ['La botaniste identifie le chêne.', 'La botaniste n’identifie pas le chêne.'],
  ['Le garde ouvre le portail.', 'Le garde n’ouvre pas le portail.'],
  ['Le pompier éteint le feu.', 'Le pompier n’éteint pas le feu.'],
  ['La pompière évacue les visiteurs.', 'La pompière n’évacue pas les visiteurs.'],
  ['Le facteur apporte le courrier.', 'Le facteur n’apporte pas le courrier.'],
  ['La boulangère enfourne le pain.', 'La boulangère n’enfourne pas le pain.'],
  ['Le cuisinier épluche la carotte.', 'Le cuisinier n’épluche pas la carotte.'],
  ['La médecin ausculte le bébé.', 'La médecin n’ausculte pas le bébé.'],
  ['Le pilote évite les nuages.', 'Le pilote n’évite pas les nuages.'],
  ['La conductrice arrête le bus.', 'La conductrice n’arrête pas le bus.'],
  ['Le soleil éclaire la prairie.', 'Le soleil n’éclaire pas la prairie.'],
  ['La pluie arrose les champs.', 'La pluie n’arrose pas les champs.'],
  ['Le ruisseau emporte la feuille.', 'Le ruisseau n’emporte pas la feuille.'],
  ['La rivière entoure l’île.', 'La rivière n’entoure pas l’île.'],
  ['Le vent agite les branches.', 'Le vent n’agite pas les branches.'],
  ['La brise effleure les roseaux.', 'La brise n’effleure pas les roseaux.'],
  ['La montagne abrite les bouquetins.', 'La montagne n’abrite pas les bouquetins.'],
  ['La rivière alimente le moulin.', 'La rivière n’alimente pas le moulin.'],
  ['Le chêne abrite les écureuils.', 'Le chêne n’abrite pas les écureuils.'],
  ['La forêt accueille les oiseaux.', 'La forêt n’accueille pas les oiseaux.'],
  ['Le sapin étend ses branches.', 'Le sapin n’étend pas ses branches.'],
  ['La fleur embaume le jardin.', 'La fleur n’embaume pas le jardin.'],
  ['Le jardinier élague le pommier.', 'Le jardinier n’élague pas le pommier.'],
  ['La biologiste étudie les insectes.', 'La biologiste n’étudie pas les insectes.'],
  ['Le marin amarre son bateau.', 'Le marin n’amarre pas son bateau.'],
  ['La guide explique la migration.', 'La guide n’explique pas la migration.'],
] as const;

const MARQUES_NEGATION = ['ne', 'n’', 'pas'];
const FORMES = ['Affirmative', 'Négative'] as const;
const QUESTIONS_FORME: readonly Question[] = PHRASES.map(([affirmative, negative], index) => {
  // Chaque phrase de base apparaît une seule fois dans le classement.
  const affirmativeChoisie = index % 2 === 0;
  return {
    enonce: affirmativeChoisie ? affirmative : negative,
    consigne: 'La phrase est-elle affirmative ou négative ?',
    choix: FORMES,
    indices: affirmativeChoisie ? [groupesNegation(negative).verbe] : MARQUES_NEGATION,
    solution: affirmativeChoisie ? 'Affirmative' : 'Négative',
    indice: affirmativeChoisie
      ? 'Le verbe ne porte pas les marques de la négation.'
      : indiceNegation(negative),
  };
});

function indiceNegation(negative: string) {
  return negative.includes(' n’')
    ? '« n’ » et « pas » entourent le verbe.'
    : '« ne » et « pas » entourent le verbe.';
}

function mots(texte: string): string[] {
  return texte.replace(/\.$/, '').split(' ');
}

function groupesNegation(solution: string) {
  const parties = /^(.*) (?:ne |n’)([^ ]+) pas(?: (.*))?\.$/.exec(solution);
  if (!parties) throw new Error(`Phrase négative mal formée : ${solution}`);
  return { sujet: parties[1], verbe: parties[2], complement: parties[3] };
}

const QUESTIONS_NEGATION: readonly Question[] = PHRASES.map(([enonce, solution]) => {
  const { sujet, verbe, complement } = groupesNegation(solution);
  return {
    enonce,
    consigne: 'Mets la phrase à la forme négative. Une tuile restera de côté.',
    solution,
    tuiles: [sujet, verbe, ...(complement ? [`${complement}.`] : []), 'ne', 'n’', complement ? 'pas' : 'pas.'],
    longueur: complement ? 5 : 4,
    indice: indiceNegation(solution),
    indices: [verbe],
    indicesSolution: { indices: MARQUES_NEGATION },
  };
});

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
  ['le mouton blanc', 'les moutons blancs'],
  ['la chèvre brune', 'les chèvres brunes'],
  ['un canard calme', 'des canards calmes'],
  ['une botte sale', 'des bottes sales'],
  ['le panier lourd', 'les paniers lourds'],
  ['la fenêtre ouverte', 'les fenêtres ouvertes'],
  ['une tartine beurrée', 'des tartines beurrées'],
  ['la rivière froide', 'les rivières froides'],
  ['une valise légère', 'des valises légères'],
  ['le tigre féroce', 'les tigres féroces'],
  ['la coccinelle rouge', 'les coccinelles rouges'],
  ['un écureuil agile', 'des écureuils agiles'],
  ['le moulin ancien', 'les moulins anciens'],
  ['la montagne haute', 'les montagnes hautes'],
  ['un nuage gris', 'des nuages gris'],
  ['une cabane solide', 'des cabanes solides'],
  ['le coussin carré', 'les coussins carrés'],
  ['la tasse cassée', 'les tasses cassées'],
  ['un livre passionnant', 'des livres passionnants'],
  ['une échelle longue', 'des échelles longues'],
  ['le tapis propre', 'les tapis propres'],
  ['la cloche dorée', 'les cloches dorées'],
  ['un singe malin', 'des singes malins'],
  ['une tomate mûre', 'des tomates mûres'],
  ['la poupée souriante', 'les poupées souriantes'],
  ['une chenille verte', 'des chenilles vertes'],
  ['la colline arrondie', 'les collines arrondies'],
  ['un flocon léger', 'des flocons légers'],
  ['une casserole chaude', 'des casseroles chaudes'],
  ['le marchand poli', 'les marchands polis'],
  ['une marmite pleine', 'des marmites pleines'],
  ['le jardin fleuri', 'les jardins fleuris'],
  ['la montagne enneigée', 'les montagnes enneigées'],
  ['un fromage frais', 'des fromages frais'],
  ['une éponge mouillée', 'des éponges mouillées'],
  ['la brebis laineuse', 'les brebis laineuses'],
  ['un bâton tordu', 'des bâtons tordus'],
  ['une boîte minuscule', 'des boîtes minuscules'],
  ['le chemin boueux', 'les chemins boueux'],
  ['la couverture chaude', 'les couvertures chaudes'],
  ['un crabe rouge', 'des crabes rouges'],
  ['une abeille dorée', 'des abeilles dorées'],
  ['le rocher plat', 'les rochers plats'],
  ['la barque bleue', 'les barques bleues'],
  ['un hérisson piquant', 'des hérissons piquants'],
  ['une marmotte endormie', 'des marmottes endormies'],
  ['le facteur pressé', 'les facteurs pressés'],
  ['la branche cassée', 'les branches cassées'],
  ['un escargot lent', 'des escargots lents'],
  ['une citrouille énorme', 'des citrouilles énormes'],
] as const;

function marquesNombre(texte: string, singulier: string, pluriel: boolean) {
  const motsSingulier = mots(singulier);
  return mots(texte).map((mot, index) => {
    if (index === 0) return mot;
    if (!pluriel) return '';
    const base = motsSingulier[index];
    return mot.startsWith(base) ? mot.slice(base.length) : mot;
  });
}

const NOMBRES = ['Singulier', 'Pluriel'] as const;
const QUESTIONS_NOMBRE: readonly Question[] = GROUPES.flatMap((groupe) =>
  groupe.map((enonce, i) => ({
    enonce,
    consigne: 'Le groupe est-il au singulier ou au pluriel ?',
    choix: NOMBRES,
    marques: marquesNombre(enonce, groupe[0], i === 1),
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
      /* Rangées, pas mélangées (demande de Vincent, 7 décembre 2026) : mot
         après mot dans l'ordre du groupe, le singulier puis le pluriel. Un
         mot invariable (« bus », « gros ») n'a qu'une tuile. */
      tuiles: [...new Set(mots(groupe[0]).flatMap((mot, rang) => [mot, mots(groupe[1])[rang]]))],
      ordonnees: true as const,
      longueur: cible.length,
      marques: marquesNombre(enonce, groupe[0], i === 1),
      indicesSolution: { marques: marquesNombre(solution, groupe[0], i === 0) },
      indice: `« ${mots(enonce)[0]} » devient « ${cible[0]} ». Accorde le nom et l’adjectif s’il y en a un.`,
    };
  }),
);

export const BANQUES = {
  forme: QUESTIONS_FORME,
  negation: QUESTIONS_NEGATION,
  nombre: QUESTIONS_NOMBRE,
  changement: QUESTIONS_CHANGEMENT,
  propre_commun: QUESTIONS_PROPRE_COMMUN,
};

export function assemblerTuiles(tuiles: readonly string[]): string {
  return tuiles.join(' ').replace(/’ /g, '’');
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
