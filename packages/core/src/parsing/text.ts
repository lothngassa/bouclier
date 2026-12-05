/**
 * Texte « cherchable » : ce que l'œil voit, sans les pièges d'écriture.
 *
 * Un fraudeur peut glisser des caractères invisibles dans un IBAN ou un mot surveillé, ou
 * remplacer les espaces par des espaces insécables : rien ne change à l'écran, mais une
 * recherche naïve échoue. On retire les invisibles, on ramène les espaces spéciales à une
 * espace simple et les apostrophes courbes à l'apostrophe droite.
 *
 * Chaque caractère gardé retient sa position dans le texte d'origine : une citation trouvée
 * dans le texte cherchable est toujours rendue telle qu'elle figure dans le message.
 */

const INVISIBLE = new Set(["\u00ad", "\u200b", "\u200c", "\u200d", "\u2060", "\ufeff"]);
const SPACES = new Set(["\u00a0", "\u2007", "\u2009", "\u200a", "\u202f"]);
const APOSTROPHES = new Set(["\u2018", "\u2019", "\u02bc"]);

export interface Searchable {
  readonly text: string;
  /** origin[i] : position, dans le texte d'origine, du i-ème caractère cherchable. */
  readonly origin: readonly number[];
}

function plain(ch: string): string {
  if (SPACES.has(ch)) return " ";
  if (APOSTROPHES.has(ch)) return "'";
  return ch;
}

export function searchable(raw: string): Searchable {
  let text = "";
  const origin: number[] = [];
  for (let i = 0; i < raw.length; i++) {
    const ch = raw.charAt(i);
    if (INVISIBLE.has(ch)) continue;
    text += plain(ch);
    origin.push(i);
  }
  return { text, origin };
}

/** Passage du texte d'origine qui correspond à [start, end[ dans le texte cherchable. */
export function originalSlice(raw: string, s: Searchable, start: number, end: number): string {
  const from = s.origin[start] ?? 0;
  const to = (s.origin[end - 1] ?? from) + 1;
  return raw.slice(from, to);
}

/** Cherche un motif dans le texte cherchable et rend le passage d'origine correspondant. */
export function findInText(raw: string, pattern: RegExp): string | null {
  const s = searchable(raw);
  const match = pattern.exec(s.text);
  if (!match?.[0]) return null;
  return originalSlice(raw, s, match.index, match.index + match[0].length);
}
