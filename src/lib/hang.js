/**
 * Works out which photos hang together. Everything here is in units of the
 * available width, so `height: 0.33` means a third as tall as the page is wide.
 *
 * A row is a list of cells, all as tall as each other. A cell is one photo, or
 * two stacked, which only happens next to a big one.
 */
const GAP = 0.04;

const WIDE = { height: 0.33, tallest: 0.55, most: 5, narrowest: 0.12 };
const PHONE = { height: 0.4, tallest: 1.8, most: 3, narrowest: 0.3 };
const SHEET = { height: 0.13, tallest: 0.33, most: 12, narrowest: 0 };
const PHONE_SHEET = { height: 0.22, tallest: 1, most: 5, narrowest: 0 };
export const spec = (narrow, sheet) =>
  sheet ? (narrow ? PHONE_SHEET : SHEET) : narrow ? PHONE : WIDE;

/**
 * A cell's width is `shape` x the row's height, less `gaps` x the gap: a stack
 * loses some height, and so width, to the gap between its two photos.
 */
export const cellFit = (ratios) => {
  const shape = 1 / ratios.reduce((sum, r) => sum + 1 / r, 0);
  return { shape, gaps: (ratios.length - 1) * shape };
};

export const rowFit = (cells) => {
  const fits = cells.map(cellFit);
  return {
    fits,
    shape: fits.reduce((sum, f) => sum + f.shape, 0),
    // gaps between cells, less those inside stacks
    gaps: cells.length - 1 - fits.reduce((sum, f) => sum + f.gaps, 0),
  };
};

const off = (a, b) => Math.log(a / b) ** 2;

const BIG = 1.3; // how much more area a big photo should have

/**
 * How far a row is from ideal: even sizes, big ones a little bigger, no empty
 * space. `line` is an area no big photo should be under and no other one over.
 */
function rowCost(cells, { height, tallest, narrowest }, line) {
  const { fits, shape, gaps } = rowFit(cells.map((cell) => cell.map((p) => p.ratio)));
  const full = (1 - gaps * GAP) / shape;
  const h = Math.min(full, tallest);
  const empty = 1 - h / full;
  let cost = 15 * empty ** 2;
  // only a landscape at full size is meant to leave space beside it
  if (cells.length === 1 && cells[0][0].full) return cost;
  if (cells.length === 1) cost += 1.5;
  let largest = 0;
  let smallest = Infinity;
  cells.forEach((cell, c) => {
    const width = fits[c].shape * h - fits[c].gaps * GAP;
    if (width < narrowest) cost += 0.5 * cell.length;
    cell.forEach((p) => {
      const area = width ** 2 / p.ratio;
      largest = Math.max(largest, area);
      smallest = Math.min(smallest, area);
      cost += p.big ? off(area, BIG * 1.5 * height ** 2) : off(width / p.ratio, height);
      if (line && (p.big ? area < line * 0.99 : area > line * 1.01)) cost += 2 + 20 * off(area, line);
    });
  });
  // big means a little bigger, not dwarfing its neighbours
  return cost + 1.5 * off(Math.max(largest / smallest, 2.4), 2.4);
}

/**
 * Every way to hang these photos as one row, in order. Next to a big one, pairs
 * of the others can be stacked.
 */
function arrangements(photos) {
  if (photos.some((p) => p.full)) return photos.length === 1 ? [[photos]] : [];
  if (!photos.some((p) => p.big)) return [photos.map((p) => [p])];
  const from = (i) => {
    if (i === photos.length) return [[]];
    const ways = from(i + 1).map((rest) => [[photos[i]], ...rest]);
    const pair = photos.slice(i, i + 2);
    if (pair.length === 2 && !pair.some((p) => p.big)) {
      ways.push(...from(i + 2).map((rest) => [pair, ...rest]));
    }
    return ways;
  };
  return from(0);
}

function bestRows(photos, spec, line) {
  const n = photos.length;
  const best = new Array(n + 1).fill(null);
  best[n] = { cost: 0 };
  for (let i = n - 1; i >= 0; i--) {
    for (let end = i + 1; end <= Math.min(n, i + Math.max(5, spec.most)); end++) {
      for (const cells of arrangements(photos.slice(i, end))) {
        if (cells.length > spec.most) continue;
        const cost = rowCost(cells, spec, line) + best[end].cost;
        if (!best[i] || cost < best[i].cost) best[i] = { cost, end, cells };
      }
    }
  }
  const rows = [];
  for (let i = 0; i < n; i = best[i].end) rows.push(best[i].cells);
  return { rows, cost: best[0].cost };
}

/**
 * Splits photos, each { ratio, big, full }, into the rows that come out best
 * overall without changing their order.
 */
export function rowsOf(photos, spec) {
  if (!photos.some((p) => p.big)) return bestRows(photos, spec).rows;
  const usual = 1.5 * spec.height ** 2;
  return [0.4, 0.5, 0.6, 0.7, 0.8, 0.87, 0.94, 1, 1.1, 1.25, 1.4]
    .map((size) => bestRows(photos, spec, size * usual))
    .reduce((a, b) => (b.cost < a.cost ? b : a)).rows;
}
