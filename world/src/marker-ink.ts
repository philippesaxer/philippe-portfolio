export const markerStorageKey = 'whiteboard-marker-strokes-v1';
export type MarkerPoint = [number, number];
export type MarkerStroke = MarkerPoint[];

export function readMarkerInk(): MarkerStroke[] {
  const value = JSON.parse(localStorage.getItem(markerStorageKey) || '[]');
  if (!Array.isArray(value)) return [];
  return value.slice(0, 500).flatMap((stroke: unknown) => {
    if (!Array.isArray(stroke)) return [];
    const points = stroke
      .slice(0, 1500)
      .filter(
        (point: unknown): point is MarkerPoint =>
          Array.isArray(point) &&
          point.length === 2 &&
          point.every((n) => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 1),
      );
    return points.length ? [points] : [];
  });
}
export function saveMarkerInk(strokes: MarkerStroke[]) {
  localStorage.setItem(markerStorageKey, JSON.stringify(strokes));
}
export function drawMarkerInk(ctx: CanvasRenderingContext2D, width: number, height: number, strokes: MarkerStroke[]) {
  ctx.save();
  ctx.strokeStyle = '#234d39';
  ctx.fillStyle = '#234d39';
  ctx.lineWidth = Math.max(2, width * 0.0075);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const stroke of strokes) {
    if (!stroke.length) continue;
    ctx.beginPath();
    ctx.moveTo(stroke[0][0] * width, stroke[0][1] * height);
    for (const [x, y] of stroke.slice(1)) ctx.lineTo(x * width, y * height);
    if (stroke.length === 1) {
      ctx.arc(stroke[0][0] * width, stroke[0][1] * height, ctx.lineWidth / 2, 0, Math.PI * 2);
      ctx.fill();
    } else ctx.stroke();
  }
  ctx.restore();
}
