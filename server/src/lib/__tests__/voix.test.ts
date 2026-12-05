import { chmodSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { creerSynthese, FILE_MAX } from '../voix';

/* #124 — le VRAI Piper n'existe que dans l'image de production. Ici, un faux
   binaire de quelques lignes tient son rôle : il RESTE lancé, lit une demande
   JSON par ligne, écrit un « WAV » à l'endroit demandé et répond par son
   chemin, comme Piper avec `--json-input`. Il note chaque demande, et chaque
   LANCEMENT : ces journaux disent si le cache a servi, et si le modèle n'a été
   chargé qu'une fois. */
let dossier: string;
let journal: string;

function fauxPiper(corps: string): string {
  const chemin = join(dossier, 'piper');
  writeFileSync(chemin, `#!/bin/sh\n${corps}\n`);
  chmodSync(chemin, 0o755);
  return chemin;
}

const HONNETE = `
echo lance >> "${'$'}{JOURNAL}.lancements"
while IFS= read -r ligne; do
  mot=$(printf '%s' "$ligne" | sed 's/^{"text":"\\(.*\\)","output_file":".*$/\\1/')
  sortie=$(printf '%s' "$ligne" | sed 's/^.*","output_file":"\\(.*\\)"}$/\\1/')
  echo "$mot" >> "${'$'}{JOURNAL}"
  printf 'RIFF%s' "$mot" > "$sortie"
  echo "$sortie"
done`;

beforeEach(() => {
  dossier = mkdtempSync(join(tmpdir(), 'voix-test-'));
  journal = join(dossier, 'journal');
  writeFileSync(journal, '');
  process.env.JOURNAL = journal;
});

const appels = () => readFileSync(journal, 'utf8').split('\n').filter(Boolean);
const lancements = () =>
  existsSync(`${journal}.lancements`) ? readFileSync(`${journal}.lancements`, 'utf8').split('\n').filter(Boolean).length : 0;

describe('synthèse vocale du serveur', () => {
  it("n'existe pas sans Piper : la dictée n'a alors que les sons déjà gardés", () => {
    expect(creerSynthese({}, dossier)).toBeNull();
    expect(creerSynthese({ PIPER_BIN: '/nulle/part', PIPER_MODELE: '/rien.onnx' }, dossier)).toBeNull();
  });

  it('rend le son du mot', async () => {
    const dire = creerSynthese({ PIPER_BIN: fauxPiper(HONNETE), PIPER_MODELE: __filename }, dossier)!;
    const son = await dire('papillon');
    expect(son?.subarray(0, 4).toString()).toBe('RIFF');
    expect(appels()).toEqual(['papillon.']);
  });

  it('ne resynthétise pas un mot déjà dit', async () => {
    const dire = creerSynthese({ PIPER_BIN: fauxPiper(HONNETE), PIPER_MODELE: __filename }, dossier)!;
    const premier = await dire('chat');
    const second = await dire('chat');
    expect(second).toEqual(premier);
    expect(appels()).toHaveLength(1);
  });

  it('ne lance qu’UNE synthèse pour un mot demandé deux fois en même temps', async () => {
    const dire = creerSynthese({ PIPER_BIN: fauxPiper(HONNETE), PIPER_MODELE: __filename }, dossier)!;
    const [a, b] = await Promise.all([dire('lune'), dire('lune')]);
    expect(a).toEqual(b);
    expect(appels()).toHaveLength(1);
  });

  /* Le modèle se charge au lancement (~250 ms) : relancer Piper à chaque mot
     faisait payer ce chargement à chaque mot d'une liste. */
  it('garde Piper lancé : une liste entière ne charge le modèle qu’une fois', async () => {
    const dire = creerSynthese({ PIPER_BIN: fauxPiper(HONNETE), PIPER_MODELE: __filename }, dossier)!;
    await Promise.all(['chat', 'lune', 'midi', 'porte'].map((mot) => dire(mot)));
    expect(appels()).toEqual(['chat.', 'lune.', 'midi.', 'porte.']);
    expect(lancements()).toBe(1);
  });

  it('relance Piper quand il est mort entre deux mots', async () => {
    const dire = creerSynthese({ PIPER_BIN: fauxPiper(`${HONNETE.replace('done', 'exit 0; done')}`), PIPER_MODELE: __filename }, dossier)!;
    expect(await dire('chat')).not.toBeNull();
    await new Promise((ok) => setTimeout(ok, 100));
    expect(await dire('lune')).not.toBeNull();
    expect(lancements()).toBe(2);
  });

  it('rend null quand Piper échoue, et ne garde rien du raté', async () => {
    const chemin = fauxPiper('exit 3');
    const dire = creerSynthese({ PIPER_BIN: chemin, PIPER_MODELE: __filename }, dossier)!;
    expect(await dire('chat')).toBeNull();
    // Piper réparé : le mot se synthétise, le raté n'a pas empoisonné le cache
    fauxPiper(HONNETE);
    expect((await dire('chat'))?.subarray(0, 4).toString()).toBe('RIFF');
  });

  /* Revue #124 : `/api/listes` n'a pas de limite de débit. Une boucle de listes
     de mots aléatoires allongeait la file sans fin, et les vrais enfants
     attendaient derrière. Au-delà du plafond, on REFUSE — le client a son repli. */
  it('refuse de faire la queue au-delà du plafond, plutôt que de faire attendre tout le monde', async () => {
    const dire = creerSynthese({ PIPER_BIN: fauxPiper(HONNETE), PIPER_MODELE: __filename }, dossier)!;
    const sons = await Promise.all(Array.from({ length: FILE_MAX + 20 }, (_, k) => dire(`mot${k}`)));
    expect(sons.filter((son) => son === null)).toHaveLength(20);
    expect(appels()).toHaveLength(FILE_MAX);
    // la file vidée, le serveur reprend les demandes
    expect(await dire('encore')).not.toBeNull();
  }, 30_000);

  /* Le dossier des sons est un volume persistant en production : un serveur
     redémarré (un déploiement) retrouve les sons, Piper n'est pas relancé. */
  it('retrouve les sons après un redémarrage, sans relancer Piper', async () => {
    const env = { PIPER_BIN: fauxPiper(HONNETE), PIPER_MODELE: __filename, VOIX_CACHE: join(dossier, 'volume') };
    const premier = await creerSynthese(env)!('chat');
    const apres = await creerSynthese(env)!('chat');
    expect(apres).toEqual(premier);
    expect(lancements()).toBe(1);
  });

  it('volume impossible à écrire : la voix marche quand même, sur le disque temporaire', async () => {
    const fichier = join(dossier, 'pas-un-dossier');
    writeFileSync(fichier, '');
    const dire = creerSynthese({ PIPER_BIN: fauxPiper(HONNETE), PIPER_MODELE: __filename, VOIX_CACHE: fichier });
    expect((await dire!('volume-en-panne'))?.subarray(0, 4).toString()).toBe('RIFF');
  });

  it('garde un son par LENTEUR : la même phrase, lente et vive, ne se confond pas', async () => {
    const dire = creerSynthese({ PIPER_BIN: fauxPiper(HONNETE), PIPER_MODELE: __filename }, dossier)!;
    await dire('papa', 1.35);
    await dire('papa', 1.1);
    await dire('papa', 1.1);
    expect(appels()).toHaveLength(2);
  });

  it('ne double pas la ponctuation d’une phrase déjà finie', async () => {
    const dire = creerSynthese({ PIPER_BIN: fauxPiper(HONNETE), PIPER_MODELE: __filename }, dossier)!;
    await dire('Appuie sur la touche A.');
    expect(appels()).toEqual(['Appuie sur la touche A.']);
  });

  it('dit UNE phrase : un retour à la ligne glissé dans un mot ne devient pas deux énoncés', async () => {
    const dire = creerSynthese({ PIPER_BIN: fauxPiper(HONNETE), PIPER_MODELE: __filename }, dossier)!;
    await dire('un\ntemps');
    expect(appels()).toEqual(['un temps.']);
  });
});
