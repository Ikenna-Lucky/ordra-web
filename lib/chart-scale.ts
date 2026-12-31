// Top of a chart's money axis: the first round number that fits the largest value.
// Every step halves cleanly, so the middle line is a round number too.
export function axisTop(largest: number) {
  if (largest <= 0) return 0;
  const size = 10 ** Math.floor(Math.log10(largest));
  const step = [1, 1.2, 1.6, 2, 3, 4, 5, 6, 8, 10].find(
    (round) => round * size >= largest,
  );
  return (step ?? 10) * size;
}
