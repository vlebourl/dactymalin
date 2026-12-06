import { describe, expect, it } from 'vitest';
import { MARQUEURS, NOMS, PRONOMS, VERBES, conjuguer, tirerPhrase, type Categorie } from './grammaire-temps';

/* Générateur à graine : mêmes tirages à chaque exécution. */
function aleaGraine(graine: number) {
  let etat = graine;
  return () => {
    etat = (etat * 1_664_525 + 1_013_904_223) % 4_294_967_296;
    return etat / 4_294_967_296;
  };
}

const verbe = (present3: string) => VERBES.find((v) => v.present[2] === present3)!;

describe('conjuguer', () => {
  it.each([
    ['chante', 'passe_compose', 0, 'ai chanté'],
    ['chante', 'imparfait', 3, 'chantions'],
    ['chante', 'futur_simple', 5, 'chanteront'],
    ['mange', 'present', 3, 'mangeons'],
    ['mange', 'imparfait', 2, 'mangeait'],
    ['mange', 'imparfait', 4, 'mangiez'],
    ['range', 'imparfait', 5, 'rangeaient'],
    ['finit', 'present', 5, 'finissent'],
    ['finit', 'imparfait', 0, 'finissais'],
    ['finit', 'futur_simple', 1, 'finiras'],
    ['voit', 'imparfait', 3, 'voyions'],
    ['voit', 'futur_simple', 2, 'verra'],
    ['fait', 'present', 4, 'faites'],
    ['fait', 'futur_simple', 3, 'ferons'],
    ['boit', 'present', 5, 'boivent'],
    ['boit', 'imparfait', 1, 'buvais'],
    ['prend', 'passe_compose', 5, 'ont pris'],
    ['ouvre', 'passe_compose', 2, 'a ouvert'],
    ['met', 'passe_compose', 3, 'avons mis'],
    ['écrit', 'present', 3, 'écrivons'],
    ['va', 'present', 5, 'vont'],
    ['va', 'imparfait', 0, 'allais'],
    ['va', 'futur_simple', 3, 'irons'],
    ['vient', 'futur_simple', 2, 'viendra'],
    ['vient', 'present', 5, 'viennent'],
    ['tient', 'futur_simple', 0, 'tiendrai'],
    ['reçoit', 'present', 3, 'recevons'],
    ['reçoit', 'passe_compose', 2, 'a reçu'],
    ['rit', 'imparfait', 3, 'riions'],
    ['court', 'futur_simple', 2, 'courra'],
    ['cueille', 'futur_simple', 5, 'cueilleront'],
    ['nage', 'imparfait', 5, 'nageaient'],
    ['dort', 'passe_compose', 5, 'ont dormi'],
  ] as const)('%s, %s, personne %i → %s', (present3, temps, personne, attendu) => {
    expect(conjuguer(verbe(present3), temps, personne)).toBe(attendu);
  });
});

describe('accord du participe avec « être »', () => {
  it.each([
    ['tombe', 2, 'm', 'est tombé'],
    ['tombe', 2, 'f', 'est tombée'],
    ['tombe', 5, 'm', 'sont tombés'],
    ['tombe', 5, 'f', 'sont tombées'],
    ['va', 2, 'f', 'est allée'],
    ['vient', 5, 'f', 'sont venues'],
    ['descend', 5, 'm', 'sont descendus'],
    ['part', 2, 'f', 'est partie'],
  ] as const)('%s, personne %i, %s → %s', (present3, personne, genre, attendu) => {
    expect(conjuguer(verbe(present3), 'passe_compose', personne, genre)).toBe(attendu);
  });

  it('un verbe à « être » ne reçoit jamais un sujet au genre inconnu', () => {
    const alea = aleaGraine(3);
    let vus = 0;
    for (let i = 0; i < 4_000; i++) {
      const { phrase } = tirerPhrase(['passe_compose'], alea);
      if (!/ (suis|es|est|sommes|êtes|sont) \p{L}+ /u.test(phrase)) continue;
      vus++;
      expect(phrase).toMatch(/^(Il|Elle|Ils|Elles|\p{Lu}\p{Ll}+ \p{L}|\p{Lu}\p{Ll}+ (est|sont))/u);
      expect(phrase).not.toMatch(/^(Je|Tu|On|Nous|Vous) /);
      /* Le féminin et le pluriel se lisent sur le participe. */
      if (/^(Elle|Maman|Ma |La |Léa|Inès|Jade|Chloé|Emma|Lina|Zoé|Toute) /.test(phrase)) expect(phrase).toMatch(/ est \p{L}+e /u);
      if (/^(Ils|Les garçons|Mes parents|Mes amis) /.test(phrase)) expect(phrase).toMatch(/ sont \p{L}+s /u);
      if (/^(Elles|Les filles|Mes sœurs|Mes cousines) /.test(phrase)) expect(phrase).toMatch(/ sont \p{L}+es /u);
    }
    expect(vus).toBeGreaterThan(100);
  });
});

describe('tirerPhrase', () => {
  it('niveau marqueurs : le marqueur ouvre la phrase, « je » s’élide', () => {
    expect(tirerPhrase(['marqueurs'], () => 0)).toEqual({
      phrase: 'Hier, j’ai chanté une chanson.',
      categorie: 'passe',
      indices: ['Hier', 'ai chanté'],
    });
  });

  it('niveau imparfait : pas de marqueur, majuscule au sujet', () => {
    expect(tirerPhrase(['imparfait'], () => 0)).toEqual({
      phrase: 'Je chantais une chanson.',
      categorie: 'passe',
      indices: ['chantais'],
    });
  });

  it('le marqueur ferme la phrase une fois sur deux, en minuscules', () => {
    /* niveau, catégorie futur, marqueur « Demain », en fin, nom, premier verbe, « Léa », premier complément */
    const lea = NOMS.findIndex(([nom]) => nom === 'Léa');
    const valeurs = [0, 0.99, 0, 0.6, 0.6, 0, (lea + 0.5) / NOMS.length, 0];
    let i = 0;
    expect(tirerPhrase(['marqueurs'], () => valeurs[i++]!)).toEqual({
      phrase: 'Léa chantera une chanson demain.',
      categorie: 'futur',
      indices: ['Demain', 'chantera'],
    });
  });

  it('sans niveau coché, la phrase n’a pas de marqueur', () => {
    const alea = aleaGraine(7);
    for (let i = 0; i < 200; i++) expect(tirerPhrase([], alea).indices).toHaveLength(1);
  });

  it('chaque phrase tirée est bien formée et porte ses indices', () => {
    const alea = aleaGraine(1);
    const vues = new Set<Categorie>();
    const sujets = new Set<string>();
    for (let i = 0; i < 3_000; i++) {
      const { phrase, categorie, indices } = tirerPhrase(['marqueurs', 'imparfait', 'passe_compose'], alea);
      vues.add(categorie);
      expect(phrase).toMatch(/^\p{Lu}.*[^ ]\.$/u);
      expect(phrase).not.toMatch(/ {2}|undefined|\bje [aeiouyéè]/i);
      for (const indice of indices!) expect(phrase.toLowerCase()).toContain(indice.toLowerCase());
      /* Un marqueur donne la catégorie : il ne peut pas la contredire. */
      if (indices!.length === 2) {
        const debut = indices![0]!.replace(/ \d+ \p{L}+$/u, '');
        expect(MARQUEURS[categorie]).toContain(debut);
      }
      sujets.add(phrase);
    }
    expect([...vues].sort()).toEqual(['futur', 'passe', 'present']);
    /* La banque est large : 3 000 tirages donnent bien plus de 1 000 phrases distinctes. */
    expect(sujets.size).toBeGreaterThan(1_000);
  });

  it('toutes les tables ont leurs six personnes, sans forme vide', () => {
    for (const v of VERBES) {
      for (const formes of [v.present, v.imparfait, v.futur]) {
        expect(formes).toHaveLength(6);
        for (const f of formes) expect(f).toMatch(/^\p{Ll}{2,}$/u);
      }
      expect(v.complements.length).toBeGreaterThan(0);
    }
    expect(PRONOMS.map(([, personne]) => personne)).toEqual([0, 1, 2, 2, 2, 3, 4, 5, 5]);
    /* Aucun verbe en double, aucun complément en double dans un verbe. */
    expect(new Set(VERBES.map((v) => v.futur[0])).size).toBe(VERBES.length);
    for (const v of VERBES) expect(new Set(v.complements).size).toBe(v.complements.length);
  });
});
