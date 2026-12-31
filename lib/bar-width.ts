// Zero shows an empty bar. Small amounts get at least 6% so they can be seen.
export function barWidth(value: number, largest: number) {
  if (value <= 0) return 0;
  return Math.max(6, Math.round((value / largest) * 100));
}
