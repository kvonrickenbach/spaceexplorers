import { FONT } from './scenes';

/**
 * Picture prompts for children who can't read yet: a gold badge with a simple drawing
 * of what to do. Shown next to the presenter's instruction text.
 */
export type ActionKind = 'shout' | 'stir' | 'throw' | 'point' | 'sleep' | 'count' | 'guess' | 'look' | 'tap';

const INK = '#14202E';

/** Badge centred on (x, y) with diameter d. */
export function drawAction(ctx: CanvasRenderingContext2D, kind: ActionKind, x: number, y: number, d: number, now = 0, still = true) {
  const r = d / 2;
  ctx.save();
  ctx.translate(x, y);
  // badge
  ctx.fillStyle = '#FFD37A';
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(2, d * 0.05);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  const u = r / 50; // drawing units: the badge is ±50
  ctx.scale(u, u);
  ctx.strokeStyle = INK;
  ctx.fillStyle = INK;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const wob = still ? 0 : Math.sin(now / 260);
  switch (kind) {
    case 'shout': {
      // megaphone + sound waves
      ctx.beginPath();
      ctx.moveTo(-26, -8);
      ctx.lineTo(-8, -8);
      ctx.lineTo(12, -22);
      ctx.lineTo(12, 22);
      ctx.lineTo(-8, 8);
      ctx.lineTo(-26, 8);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-18, 8);
      ctx.lineTo(-14, 24);
      ctx.stroke();
      for (let i = 0; i < 3; i++) {
        ctx.globalAlpha = still ? 1 : 0.5 + 0.5 * Math.sin(now / 180 - i);
        ctx.beginPath();
        ctx.arc(14, 0, 14 + i * 9, -0.6, 0.6);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'stir': {
      // a circular arrow going round, a fingertip in the middle
      const a0 = still ? 0 : now / 300;
      ctx.beginPath();
      ctx.arc(0, 0, 26, a0, a0 + Math.PI * 1.6);
      ctx.stroke();
      const ae = a0 + Math.PI * 1.6;
      const ex = Math.cos(ae) * 26;
      const ey = Math.sin(ae) * 26;
      const tx = -Math.sin(ae);
      const ty = Math.cos(ae);
      ctx.beginPath();
      ctx.moveTo(ex + tx * 12, ey + ty * 12);
      ctx.lineTo(ex + Math.cos(ae) * 10 - tx * 2, ey + Math.sin(ae) * 10 - ty * 2);
      ctx.lineTo(ex - Math.cos(ae) * 10 - tx * 2, ey - Math.sin(ae) * 10 - ty * 2);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'throw': {
      // a rock flying along a dashed arc
      ctx.setLineDash([7, 8]);
      ctx.beginPath();
      ctx.moveTo(-32, 26);
      ctx.quadraticCurveTo(-10, -34, 18, -10);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      const rx = 22 + wob * 2;
      const ry = -4;
      ctx.moveTo(rx - 14, ry - 4);
      ctx.lineTo(rx - 4, ry - 14);
      ctx.lineTo(rx + 10, ry - 10);
      ctx.lineTo(rx + 14, ry + 4);
      ctx.lineTo(rx + 4, ry + 14);
      ctx.lineTo(rx - 10, ry + 10);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'point':
    case 'tap': {
      // a hand with the pointing finger up
      ctx.beginPath();
      ctx.roundRect(-16, -2, 32, 30, 9);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(-6, -36 + (kind === 'tap' ? wob * 3 : 0), 12, 40, 6);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(-26, 4, 14, 10, 5);
      ctx.fill();
      if (kind === 'tap') {
        ctx.lineWidth = 4;
        ctx.globalAlpha = still ? 1 : 0.4 + 0.4 * (1 + wob) / 2;
        ctx.beginPath();
        ctx.arc(0, -40, 10, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, -40, 18, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      break;
    }
    case 'sleep': {
      // closed eyes + z
      for (const sx of [-16, 16]) {
        ctx.beginPath();
        ctx.arc(sx, -2, 11, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
      ctx.font = `900 26px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('z', 22, -26 + wob * 2);
      ctx.font = `900 18px ${FONT}`;
      ctx.fillText('z', 8, -34 + wob * 2);
      break;
    }
    case 'count': {
      ctx.font = `900 30px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('1 2 3', 0, 2);
      break;
    }
    case 'guess': {
      ctx.font = `900 72px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', 0, 4);
      break;
    }
    case 'look': {
      ctx.beginPath();
      ctx.moveTo(-34, 0);
      ctx.quadraticCurveTo(0, -30, 34, 0);
      ctx.quadraticCurveTo(0, 30, -34, 0);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }
  ctx.restore();
}
