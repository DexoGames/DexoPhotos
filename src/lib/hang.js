/**
 * Splits things to hang into rows. `pattern` is how many go in each row,
 * repeating; with `min` 2 it avoids leaving one alone at the end.
 */
export function rowsOf(items, pattern, min = 1) {
  const most = Math.max(...pattern);
  const rows = [];
  for (let i = 0; i < items.length; ) {
    const rest = items.length - i;
    let n = Math.min(pattern[rows.length % pattern.length], rest);
    if (rest - n > 0 && rest - n < min) n = rest <= most ? rest : Math.max(1, n - 1);
    rows.push(items.slice(i, i + n));
    i += n;
  }
  return rows;
}

/** Rows of about `per`, as even as possible, so the last isn't left short. */
export function evenRows(items, per) {
  const count = Math.max(1, Math.round(items.length / per));
  return Array.from({ length: count }, (_, r) =>
    items.slice(
      Math.round((r * items.length) / count),
      Math.round(((r + 1) * items.length) / count)
    )
  );
}

/**
 * Widths for one row of photos. `even` 'area' gives every photo the same area,
 * 'height' the same height. `width` is the widest the row can be, in units of
 * the tallest photo's height, so CSS can keep it all on screen.
 */
export function fitRow(ratios, even = 'area') {
  const grow = ratios.map((r) => (even === 'height' ? r : Math.sqrt(r)));
  const total = grow.reduce((a, b) => a + b, 0);
  return {
    grow,
    shares: grow.map((g) => g / total),
    width: total * Math.min(...ratios.map((r, i) => r / grow[i])),
  };
}
