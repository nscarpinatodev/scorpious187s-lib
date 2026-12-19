/**
 * Token geometry helpers.
 */

const doc = token => token?.document ?? token;

/**
 * Distance between two tokens' nearest occupied grid spaces, in scene units,
 * elevation included. On gridless scenes it is centre to centre, less each
 * token's half-size, so adjacent tokens measure one grid unit apart.
 *
 * @param {Token|TokenDocument} a
 * @param {Token|TokenDocument} b
 * @returns {number} Infinity when either token is missing or they are on
 *                   different scenes.
 */
export function tokenDistance(a, b) {
  a = doc(a); b = doc(b);
  const grid = canvas?.grid;
  if (!a || !b || !grid || a.parent !== b.parent) return Infinity;
  const at = (token, point) => ({ ...point, elevation: token.elevation ?? 0 });
  if (!grid.isGridless && a.getOccupiedGridSpaceOffsets && b.getOccupiedGridSpaceOffsets) {
    let best = Infinity;
    for (const oa of a.getOccupiedGridSpaceOffsets()) {
      for (const ob of b.getOccupiedGridSpaceOffsets()) {
        const d = grid.measurePath([at(a, grid.getCenterPoint(oa)), at(b, grid.getCenterPoint(ob))]).distance;
        if (d < best) best = d;
      }
    }
    return best;
  }
  // Gridless: centre to centre, less each token's half-size.
  const center = t => t.object?.center ?? { x: t.x + (t.width * grid.size) / 2, y: t.y + (t.height * grid.size) / 2 };
  const d = grid.measurePath([at(a, center(a)), at(b, center(b))]).distance;
  return Math.max(0, d - ((a.width + b.width) / 2) * grid.distance + grid.distance);
}
