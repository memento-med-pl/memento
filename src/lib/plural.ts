// Polska odmiana liczebników: 1 zaliczenie, 2 zaliczenia, 5 zaliczeń.

export function pluralPl(n: number, one: string, few: string, many: string): string {
  const abs = Math.abs(n);
  if (!Number.isInteger(abs)) return few; // np. „2,5 punktu” – ułamki biorą formę dopełniacza l.p.; tu upraszczamy
  if (abs === 1) return one;
  const lastTwo = abs % 100;
  const last = abs % 10;
  if (last >= 2 && last <= 4 && !(lastTwo >= 12 && lastTwo <= 14)) return few;
  return many;
}

/** „3 nieobecności”, „1 nieobecność” */
export function countPl(n: number, one: string, few: string, many: string): string {
  return `${n} ${pluralPl(n, one, few, many)}`;
}
