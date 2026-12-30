import { canvasTexture, createCanvas } from '../../three-helpers';
import { t } from '../../i18n.js';

// The two paper posters on the insides of the locker doors.
export function hobbyPoster() {
  const { canvas, ctx } = createCanvas(768, 1152);
  ctx.fillStyle = '#e8e1ce';
  ctx.fillRect(0, 0, 768, 1152);
  ctx.strokeStyle = '#c2b9a2';
  ctx.lineWidth = 5;
  ctx.strokeRect(22, 22, 724, 1108);
  ctx.fillStyle = '#284536';
  ctx.fillRect(48, 48, 672, 20);
  ctx.fillStyle = '#657b61';
  ctx.font = '700 34px system-ui';
  ctx.textAlign = 'center';
  ctx.fillText(t('FUSSBALL / FC BRUGG'), 384, 170, 620);
  ctx.fillStyle = '#20392d';
  ctx.font = '700 78px Georgia';
  ctx.fillText(t('FUSSBALL'), 384, 312, 625);
  ctx.font = '700 64px Georgia';
  ctx.fillText(t('IST MEIN HOBBY'), 384, 410, 625);
  ctx.strokeStyle = '#a4ad96';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(145, 470);
  ctx.lineTo(623, 470);
  ctx.stroke();
  ctx.fillStyle = '#536452';
  ctx.font = '500 34px system-ui';
  ctx.fillText(t('Ich spiele mit Leidenschaft'), 384, 565, 600);
  ctx.fillText(t('Fussball beim FC Brugg.'), 384, 620, 600);
  // An illustrated pitch turns the lower half into a football poster.
  ctx.fillStyle = '#526f56';
  ctx.fillRect(118, 710, 532, 282);
  ctx.strokeStyle = '#e3e6d5';
  ctx.lineWidth = 5;
  ctx.strokeRect(137, 729, 494, 244);
  ctx.beginPath();
  ctx.moveTo(384, 729);
  ctx.lineTo(384, 973);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(384, 851, 50, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeRect(137, 785, 70, 132);
  ctx.strokeRect(561, 785, 70, 132);
  ctx.fillStyle = '#e3e6d5';
  ctx.beginPath();
  ctx.arc(384, 851, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#284536';
  ctx.fillRect(48, 1084, 672, 20);
  return canvasTexture(canvas);
}

export function gamePoster() {
  const { canvas, ctx } = createCanvas(768, 1152);
  ctx.fillStyle = '#eee8d9';
  ctx.fillRect(0, 0, 768, 1152);
  ctx.strokeStyle = '#c7bda6';
  ctx.lineWidth = 5;
  ctx.strokeRect(22, 22, 724, 1108);
  ctx.fillStyle = '#1b2931';
  ctx.fillRect(48, 48, 672, 16);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#687a70';
  ctx.font = '700 34px system-ui';
  ctx.fillText(t('GEMEINSAM ENTWICKELT'), 384, 145, 630);
  ctx.fillStyle = '#1b2931';
  ctx.font = '900 86px system-ui';
  ctx.fillText('GOOFY AHH', 384, 277, 640);
  ctx.font = '900 80px system-ui';
  ctx.fillText('PENALTIES', 384, 376, 640);
  ctx.fillStyle = '#d1aa46';
  ctx.fillRect(264, 423, 240, 8);
  ctx.fillStyle = '#263a34';
  ctx.font = '600 49px system-ui';
  ctx.fillText(t('Gemeinsam mit'), 384, 525, 620);
  ctx.fillText(t('meinem Kollegen'), 384, 590, 620);
  ctx.fillText(t('entwickelt.'), 384, 655, 620);
  ctx.fillStyle = '#1b2931';
  ctx.font = '750 38px system-ui';
  ctx.fillText('PHILIPPE SAXER', 384, 752, 620);
  ctx.fillText('& FLORIAN HALTER', 384, 810, 620);
  // A small controller icon identifies the project as a game.
  ctx.strokeStyle = '#647d6c';
  ctx.lineWidth = 9;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(278, 900);
  ctx.lineTo(490, 900);
  ctx.quadraticCurveTo(526, 900, 540, 934);
  ctx.lineTo(557, 984);
  ctx.quadraticCurveTo(565, 1014, 540, 1018);
  ctx.lineTo(487, 986);
  ctx.lineTo(281, 986);
  ctx.lineTo(228, 1018);
  ctx.quadraticCurveTo(203, 1014, 211, 984);
  ctx.lineTo(228, 934);
  ctx.quadraticCurveTo(242, 900, 278, 900);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(270, 944);
  ctx.lineTo(318, 944);
  ctx.moveTo(294, 920);
  ctx.lineTo(294, 968);
  ctx.stroke();
  ctx.fillStyle = '#647d6c';
  for (const [x, y] of [
    [459, 933],
    [488, 954],
  ]) {
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#1b2931';
  ctx.fillRect(48, 1084, 672, 20);
  return canvasTexture(canvas);
}
