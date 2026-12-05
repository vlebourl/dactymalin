import type { Page } from '@playwright/test';

/**
 * Piper n'existe que dans l'image de production : ses routes sont jouées par
 * le harnais. La dictée n'a pas d'autre voix, donc sans cet appel elle est
 * fermée — le serveur de test répond « pas de voix ».
 */
export async function voixDuServeur(page: Page): Promise<void> {
  await page.route('**/api/voix/etat', (r) => r.fulfill({ json: { disponible: true } }));
  await page.route('**/api/voix/mot*', (r) =>
    r.fulfill({ status: 200, contentType: 'audio/wav', body: Buffer.from('RIFF') }),
  );
}

export async function espionnerLaVoix(page: Page, voix: 'presente' | 'absente'): Promise<void> {
  await page.addInitScript((regime) => {
    const francaise = { lang: 'fr-FR', name: 'Voix de test' };
    const voixConnues = regime === 'presente' ? [francaise] : [];
    const dits: Array<{ texte: string; debit: number }> = [];
    const w = window as unknown as Record<string, unknown>;
    w.__dits = dits;
    /* Une vraie `SpeechSynthesisUtterance` refuse une voix qui n'en est pas
       une : la phrase est remplacée avec la synthèse. */
    w.SpeechSynthesisUtterance = class {
      lang = '';
      rate = 1;
      voice: unknown = null;
      constructor(public text: string) {}
    };
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: {
        getVoices: () => voixConnues,
        speak: (p: { text: string; rate: number }) => dits.push({ texte: p.text, debit: p.rate }),
        cancel: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
      },
    });
    /* Les mots de dictée et les noms de lettre sont des sons Piper, joués
       depuis la mémoire (`blob:`) : l'élément porte ce qu'il dit. Rien n'est joué. */
    const joues: string[] = [];
    w.__joues = joues;
    HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
      if (this.src.startsWith('blob:')) joues.push(this.dataset.dit ?? '');
      return Promise.resolve();
    };
  }, voix);
}

