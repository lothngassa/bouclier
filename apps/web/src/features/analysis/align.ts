export type AlignedPair = { readonly a: string | null; readonly b: string | null; readonly same: boolean };

/** Alignement caractère par caractère (Levenshtein avec retour arrière), pour montrer les écarts. */
export function alignStrings(a: string, b: string): AlignedPair[] {
  const d = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  );
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i]![j] = Math.min(
        d[i - 1]![j]! + 1,
        d[i]![j - 1]! + 1,
        d[i - 1]![j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
  }
  const out: AlignedPair[] = [];
  let i = a.length;
  let j = b.length;
  while (i > 0 || j > 0) {
    const here = d[i]![j]!;
    if (i > 0 && j > 0 && here === d[i - 1]![j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1)) {
      out.push({ a: a[i - 1]!, b: b[j - 1]!, same: a[i - 1] === b[j - 1] });
      i--;
      j--;
    } else if (i > 0 && here === d[i - 1]![j]! + 1) {
      out.push({ a: a[i - 1]!, b: null, same: false });
      i--;
    } else {
      out.push({ a: null, b: b[j - 1]!, same: false });
      j--;
    }
  }
  return out.reverse();
}
