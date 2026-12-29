const ratio = (p) => p.width / p.height;
const TYPICAL = 1.4; // a typical landscape, between 4:3 and 3:2

/** Size of a set of photos sharing one height across `span` columns. */
function fit(ratios, span, colW, gap) {
  const width = span * colW + (span - 1) * gap - (ratios.length - 1) * gap;
  return width / ratios.reduce((a, b) => a + b, 0);
}

/**
 * Splits the portraits and squares into side-by-side sets. Three portraits over
 * two columns (or four or five over three) each cover about the same area as a
 * landscape in one column. Picks the split that keeps every photo closest to
 * that area, without joining photos that are far apart in time.
 */
function groupTall(photos, tall, cols, colW, gap) {
  const target = (colW * colW) / TYPICAL;
  const shapes = [[1, 1], [2, 2], [3, 2], [4, 3], [5, 3]].filter(([, span]) => span <= cols);
  const best = new Array(tall.length + 1).fill(null);
  best[tall.length] = { cost: 0 };
  for (let i = tall.length - 1; i >= 0; i--) {
    for (const [n, span] of shapes) {
      if (i + n > tall.length) continue;
      const items = tall.slice(i, i + n);
      const ratios = items.map((k) => ratio(photos[k]));
      const h = fit(ratios, span, colW, gap);
      const uneven = ratios.reduce((sum, r) => sum + Math.log((h * h * r) / target) ** 2, 0);
      const cost = uneven + (items[n - 1] - items[0]) * 0.01 + best[i + n].cost;
      if (!best[i] || cost < best[i].cost) best[i] = { cost, n, span, items, h };
    }
  }
  const groups = [];
  for (let i = 0; i < tall.length; i += best[i].n) groups.push(best[i]);
  return groups;
}

const MAX_WAIT = 10; // photos a set may be held back for, until columns line up

/**
 * The usual staggered columns, with portraits set side by side across two or
 * three of them. A set goes in once the columns above it are nearly level, and
 * whatever difference is left is shared out between the photos above.
 */
export function placeCards(photos, { cols, colW, gap, below }) {
  const boxes = new Array(photos.length);
  const isTall = (p) => ratio(p) < 1.05;
  const all = photos.map((_, i) => i);
  const groups = groupTall(photos, all.filter((i) => isTall(photos[i])), cols, colW, gap);
  const singles = all.filter((i) => !isTall(photos[i]));
  // Cards in each column since the last set, free to shift down a little.
  const loose = Array.from({ length: cols }, () => []);
  let tops = new Array(cols).fill(0);

  const heightOf = (i) => colW / ratio(photos[i]) + below;
  const shortest = (t) => t.indexOf(Math.min(...t));
  const placeSingle = (i) => {
    const c = shortest(tops);
    boxes[i] = { left: c * (colW + gap), top: tops[c], width: colW };
    loose[c].push(i);
    tops[c] += heightOf(i);
  };
  const bestSlot = (t, span) => {
    let slot = null;
    for (let x = 0; x + span <= cols; x++) {
      const under = t.slice(x, x + span);
      const y = Math.max(...under);
      const cost = y - Math.min(...under) + (y - Math.min(...t)) * 0.5;
      if (!slot || cost < slot.cost) slot = { x, y, cost };
    }
    return slot;
  };

  for (const { items, span, h } of groups) {
    const middle = items[items.length >> 1];
    while (singles.length && singles[0] < middle) placeSingle(singles.shift());

    let wait = { count: 0, cost: Infinity };
    const ahead = tops.slice();
    for (let n = 0; n <= Math.min(MAX_WAIT, singles.length); n++) {
      const cost = bestSlot(ahead, span).cost + n * 6;
      if (cost < wait.cost) wait = { count: n, cost };
      if (n < singles.length) ahead[shortest(ahead)] += heightOf(singles[n]);
    }
    for (let n = 0; n < wait.count; n++) placeSingle(singles.shift());

    const { x, y } = bestSlot(tops, span);
    for (let c = x; c < x + span; c++) {
      const slack = y - tops[c];
      loose[c].forEach((i, k) => (boxes[i].top += (slack * k) / loose[c].length));
      loose[c] = [];
      tops[c] = y + h + below;
    }
    let left = x * (colW + gap);
    for (const i of items) {
      const width = h * ratio(photos[i]);
      boxes[i] = { left, top: y, width };
      left += width + gap;
    }
  }
  singles.forEach(placeSingle);
  return { boxes, height: Math.max(0, ...tops) };
}
