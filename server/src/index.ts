import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { fileURLToPath } from 'node:url';
import { creerApp, IDENTIFIANT } from './app';
import { creerAuth } from './auth';
import { creerBase, sondeDe } from './db/client';
import { lireEnv } from './env';
import { creerSynthese } from './lib/voix';
import type { Synthese } from './lib/voix';

const env = lireEnv();
/* Sans base (développement), l'app tourne quand même : le healthcheck le dit
   (`db: "absente"`) et les routes de comptes répondront 503 le moment venu. */
const base = env.DATABASE_URL ? creerBase(env.DATABASE_URL) : undefined;
/* `null` hors de l'image de production : Piper n'y est pas (#124). */
const piper = creerSynthese(env);
/* Un mot d'essai AU DÉMARRAGE : un binaire présent mais incapable de tourner
   (bibliothèque manquante, modèle corrompu) annoncerait une voix qui ne dit
   rien — et la dictée, qui n'a pas d'autre voix, serait muette. */
const synthese = piper && (await piper('bonjour')) ? piper : null;
const syntheses = new Set<Promise<Buffer | null>>();
const syntheseSuivie: Synthese | null = synthese && ((mot, lenteur) => {
  const travail = synthese(mot, lenteur);
  syntheses.add(travail);
  void travail.finally(() => syntheses.delete(travail)).catch(() => {});
  return travail;
});
if (piper && !synthese) console.error('Piper est là mais ne synthétise rien : la dictée reste fermée sur les appareils qui n’ont pas déjà ses sons.');
const racineClient = fileURLToPath(new URL('../../dist', import.meta.url));

/* `serveStatic` rend la main quand le fichier n'existe pas : le repli SPA de
   `creerApp` prend alors le relais. */
const app = creerApp({
  env,
  racineClient,
  statique: serveStatic({ root: './dist' }),
  synthese: syntheseSuivie,
  ...(base ? { base, pingBase: sondeDe(base), auth: creerAuth(base, env) } : {}),
});

const serveur = serve({ fetch: app.fetch, port: env.PORT }, (info) => {
  /* Le commit et l'heure de démarrage dans la première ligne des logs :
     c'est là qu'on les cherche quand on doute de ce qui tourne (#105). */
  console.log(
    /* …et si la voix du serveur est là : sans elle, la dictée ne s'ouvre que
       sur les appareils qui ont déjà ses sons — autant le lire ici que le
       deviner. Lettres et consignes, elles, passent au navigateur. */
    `DactyMalin ${IDENTIFIANT.version} ${IDENTIFIANT.commit ?? 'sans commit'} ` +
      `démarré ${IDENTIFIANT.demarre} — http://localhost:${info.port} (${env.NODE_ENV}, ` +
      `voix ${synthese ? 'Piper' : 'absente'})`,
  );
});

let fermetureEnCours = false;
async function fermer(): Promise<void> {
  if (fermetureEnCours) return;
  fermetureEnCours = true;
  console.log('Arrêt demandé : attente des requêtes et synthèses en cours.');
  const fini = new Promise<void>((resoudre) => serveur.close(() => resoudre()));
  await Promise.race([fini, new Promise<void>((resoudre) => setTimeout(resoudre, 7_000))]);
  await Promise.race([
    Promise.allSettled([...syntheses]),
    new Promise<void>((resoudre) => setTimeout(resoudre, 1_000)),
  ]);
  if (base) await base.$client.end({ timeout: 1 });
  process.exitCode = 0;
}
process.once('SIGTERM', () => { void fermer().catch((e) => { console.error('Arrêt incomplet :', e); process.exitCode = 1; }); });
process.once('SIGINT', () => { void fermer().catch((e) => { console.error('Arrêt incomplet :', e); process.exitCode = 1; }); });
