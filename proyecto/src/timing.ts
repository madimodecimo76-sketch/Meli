// Tiempos medidos sobre voz.mp3 (silencedetect): cada frase empieza/termina
// en los silencios reales. Dentro de cada frase, el tiempo de cada palabra se
// reparte según su longitud hablada ("say").

type W = { t: string; say?: string; key?: boolean };
type Phrase = { start: number; end: number; pages: W[][] };

const w = (t: string, key = false, say?: string): W => ({ t, key, say });

export const PHRASES: Phrase[] = [
  {
    start: 0.05,
    end: 3.99,
    pages: [
      [w('¿Frío', true), w('en'), w('las'), w('noches')],
      [w('y'), w('no'), w('quieres'), w('una'), w('cobija')],
      [w('que'), w('pese'), w('una'), w('tonelada?', true)],
    ],
  },
  {
    start: 4.52,
    end: 8.41,
    pages: [
      [w('Este'), w('cobertor', true), w('matrimonial')],
      [w('es'), w('ligero,', true), w('suave', true)],
      [w('y'), w('calientito.', true)],
    ],
  },
  {
    start: 8.83,
    end: 12.29,
    pages: [
      [w('Tiene'), w('4.6', true, 'cuatro punto seis'), w('estrellas', true)],
      [w('y'), w('más'), w('de'), w('5', true, 'cinco'), w('mil', true), w('vendidos,', true)],
    ],
  },
  {
    start: 12.49,
    end: 15.9,
    pages: [
      [w('ahora'), w('con'), w('28%', true, 'veintiocho por ciento')],
      [w('de'), w('descuento', true)],
      [w('y'), w('envío', true), w('gratis.', true)],
    ],
  },
  {
    start: 16.34,
    end: 18.14,
    pages: [
      [w('Revisa'), w('el'), w('link', true), w('de'), w('compra')],
      [w('en'), w('la'), w('descripción.', true)],
    ],
  },
];

export type TimedWord = { text: string; key: boolean; start: number; end: number };
export type Page = { words: TimedWord[]; start: number; end: number };

const weight = (x: W) => (x.say ?? x.t).replace(/[^\p{L}\p{N} ]/gu, '').length + 1.5;

export const PAGES: Page[] = PHRASES.flatMap((p) => {
  const all = p.pages.flat();
  const total = all.reduce((s, x) => s + weight(x), 0);
  const dur = p.end - p.start;
  let cursor = p.start;
  return p.pages.map((pg) => {
    const words = pg.map((x) => {
      const d = (weight(x) / total) * dur;
      const tw = { text: x.t, key: !!x.key, start: cursor, end: cursor + d };
      cursor += d;
      return tw;
    });
    return { words, start: words[0].start, end: words[words.length - 1].end };
  });
});

export const wordStart = (text: string, after = 0): number =>
  PAGES.flatMap((p) => p.words).find((x) => x.text.startsWith(text) && x.start >= after)!.start;
