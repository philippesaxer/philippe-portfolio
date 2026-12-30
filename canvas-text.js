import { language, isRTL } from './i18n.js';

function fontSize(ctx) {
  return Number(ctx.font.match(/(\d+(?:\.\d+)?)px/)?.[1] || 16);
}
function setFontSize(ctx, size) {
  ctx.font = ctx.font.replace(/(\d+(?:\.\d+)?)px/, size + 'px');
}
function prepareDirection(ctx) {
  ctx.direction = isRTL ? 'rtl' : 'ltr';
  if (ctx.textAlign === 'start' || ctx.textAlign === 'end') ctx.textAlign = 'left';
}
function segments(text) {
  if (typeof Intl.Segmenter === 'function')
    return [...new Intl.Segmenter(language, { granularity: 'word' }).segment(text)].map((item) => item.segment);
  return /\s/.test(text) ? text.split(/(\s+)/) : Array.from(text);
}
function splitLines(ctx, text, width) {
  const rows = [];
  let line = '';
  for (const token of segments(text)) {
    if (!line && /^\s+$/.test(token)) continue;
    const next = line + token;
    if (line && ctx.measureText(next).width > width) {
      rows.push(line.trimEnd());
      line = token.trimStart();
    } else line = next;
    if (line && ctx.measureText(line).width > width) {
      let piece = '';
      for (const char of Array.from(line)) {
        if (piece && ctx.measureText(piece + char).width > width) {
          rows.push(piece);
          piece = char;
        } else piece += char;
      }
      line = piece;
    }
  }
  if (line.trim()) rows.push(line.trimEnd());
  return rows;
}

export function fitCanvasText(ctx, text, x, y, maxWidth) {
  ctx.save();
  prepareDirection(ctx);
  const available = Math.max(1, maxWidth);
  const original = fontSize(ctx);
  const measured = ctx.measureText(text).width;
  if (measured > available) setFontSize(ctx, Math.max(8, (original * available) / measured));
  ctx.fillText(text, x, y, available);
  ctx.restore();
}

export function wrapCanvasText(ctx, text, x, y, width, lineHeight, maxLines) {
  ctx.save();
  prepareDirection(ctx);
  const initialSize = fontSize(ctx);
  let size = initialSize,
    rows = splitLines(ctx, text, width);
  while (rows.length > maxLines && size > 0.5) {
    size = Math.max(0.5, size * 0.85);
    setFontSize(ctx, size);
    rows = splitLines(ctx, text, width);
  }
  // Keep even unusually long translations inside the available height.
  // The final canvas width constraint still preserves all remaining text.
  if (rows.length > maxLines) {
    rows = [...rows.slice(0, maxLines - 1), rows.slice(maxLines - 1).join(' ')];
  }
  const spacing = (lineHeight * size) / initialSize;
  rows.forEach((row, index) => ctx.fillText(row, x, y + index * spacing, width));
  ctx.restore();
  return y + rows.length * spacing;
}
