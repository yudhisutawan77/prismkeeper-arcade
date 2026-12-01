// The renderer: one canvas, painted every frame. The HUD lives on the same
// canvas as the playfield, so a screenshot always shows it: hearts in the
// top-left corner, the score big at the top centre, the wave number at the
// top right, and the combo and best score underneath.

import { FIELD, PALETTE, FONT, LIVES } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const stars = [];
  let seed = 1234567;
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  for (let i = 0; i < 90; i++) {
    stars.push({ x: rnd() * FIELD.width, y: rnd() * FIELD.height, r: rnd() * 1.6 + 0.4, tw: rnd() * Math.PI * 2 });
  }

  function fit() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth || FIELD.width;
    const h = canvas.clientHeight || FIELD.height;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    ctx.setTransform(scale, 0, 0, scale, (canvas.width - FIELD.width * scale) / 2, (canvas.height - FIELD.height * scale) / 2);
  }

  function background(time) {
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    g.addColorStop(0, PALETTE.backdropTop);
    g.addColorStop(1, PALETTE.backdropBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const s of stars) {
      const a = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(time * 1.4 + s.tw));
      ctx.globalAlpha = a;
      ctx.fillStyle = PALETTE.star;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = PALETTE.grid;
    ctx.lineWidth = 1;
    for (let x = 160; x < FIELD.width; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, FIELD.hudHeight);
      ctx.lineTo(x, FIELD.height);
      ctx.stroke();
    }
    for (let y = FIELD.hudHeight + 40; y < FIELD.height; y += 80) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(FIELD.width, y);
      ctx.stroke();
    }
  }

  function drawHeart(world, time) {
    const h = world.heart;
    const pulse = 1 + 0.08 * Math.sin(time * 3);
    ctx.save();
    ctx.translate(h.x, h.y);
    ctx.rotate(Math.PI / 4);
    ctx.shadowColor = PALETTE.heart;
    ctx.shadowBlur = 26;
    ctx.fillStyle = PALETTE.heart;
    const s = 17 * pulse;
    ctx.fillRect(-s, -s, s * 2, s * 2);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#eafcff';
    ctx.lineWidth = 2;
    ctx.strokeRect(-s, -s, s * 2, s * 2);
    ctx.restore();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('PRISM HEART', h.x, h.y + 52);
  }

  function drawBeam(points, time) {
    if (points.length < 2) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const flicker = 0.85 + 0.15 * Math.sin(time * 9);
    ctx.globalAlpha = 0.28 * flicker;
    ctx.strokeStyle = PALETTE.beamGlow;
    ctx.lineWidth = 13;
    ctx.shadowColor = PALETTE.beamGlow;
    ctx.shadowBlur = 22;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = PALETTE.beamCore;
    ctx.lineWidth = 4;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
    ctx.stroke();
    ctx.restore();
  }

  function drawMirrors(world, hover, selected) {
    world.mirrors.forEach((m, i) => {
      const mx = Math.cos(m.angle);
      const my = Math.sin(m.angle);
      const ax = m.x - mx * m.halfLen;
      const ay = m.y - my * m.halfLen;
      const bx = m.x + mx * m.halfLen;
      const by = m.y + my * m.halfLen;
      ctx.save();
      if (i === hover || i === selected) {
        ctx.globalAlpha = 0.22;
        ctx.fillStyle = PALETTE.gold;
        ctx.beginPath();
        ctx.arc(m.x, m.y, 46, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.lineCap = 'round';
      ctx.strokeStyle = PALETTE.mirrorEdge;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
      ctx.strokeStyle = PALETTE.mirror;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath();
      ctx.arc(m.x, m.y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  function drawLanterns(world, time) {
    for (const l of world.lanterns) {
      const glow = l.lit ? 0.75 + 0.25 * Math.sin(time * 4 + l.id) : 0.12;
      ctx.save();
      ctx.shadowColor = PALETTE.lanternLit;
      ctx.shadowBlur = l.lit ? 26 + l.glow * 20 : 6;
      ctx.fillStyle = l.lit ? PALETTE.lanternLit : PALETTE.lanternUnlit;
      ctx.globalAlpha = l.lit ? 0.95 : 0.85;
      ctx.beginPath();
      ctx.arc(l.x, l.y, l.radius * (l.lit ? 1 : 0.8), 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
      ctx.strokeStyle = l.lit ? '#fff3c4' : '#3a4260';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(l.x, l.y, l.radius + 7, 0, Math.PI * 2);
      ctx.stroke();
      if (l.lit) {
        ctx.fillStyle = '#fffbe8';
        ctx.beginPath();
        ctx.arc(l.x, l.y, 7, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = PALETTE.muted;
        ctx.font = `600 11px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText('LIGHT ME', l.x, l.y + l.radius + 22);
      }
      ctx.restore();
    }
  }

  function drawShades(world, time) {
    for (const s of world.shades) {
      ctx.save();
      ctx.translate(s.x, s.y);
      const squash = 1 + 0.06 * Math.sin(time * 5 + s.phase);
      ctx.scale(squash, 1 / squash);
      ctx.shadowColor = '#8b5cf6';
      ctx.shadowBlur = 16;
      ctx.fillStyle = PALETTE.shadeBody;
      ctx.beginPath();
      ctx.arc(0, 0, s.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#6d4bb0';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = PALETTE.shadeEye;
      ctx.beginPath();
      ctx.arc(-7, -4, 3.4, 0, Math.PI * 2);
      ctx.arc(7, -4, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#2a1f45';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 6, 7, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawParticles(world) {
    for (const p of world.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawFloats(world) {
    ctx.textAlign = 'center';
    for (const f of world.floats) {
      ctx.globalAlpha = Math.max(0, f.life / f.max);
      ctx.fillStyle = f.color;
      ctx.font = `700 20px ${FONT}`;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawHeartIcon(x, y, filled) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(0.9, 0.9);
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.bezierCurveTo(-11, -4, -7, -12, 0, -6);
    ctx.bezierCurveTo(7, -12, 11, -4, 0, 6);
    ctx.closePath();
    ctx.fillStyle = filled ? '#ff5d7a' : 'rgba(255,93,122,0.18)';
    ctx.fill();
    ctx.strokeStyle = filled ? '#ff8fa3' : '#5a2a38';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  // ---- HUD: hearts top-left, score top-centre, wave top-right ----
  function drawHud(world) {
    ctx.save();
    ctx.fillStyle = PALETTE.hudBar;
    ctx.fillRect(0, 0, FIELD.width, FIELD.hudHeight);
    ctx.strokeStyle = PALETTE.hudLine;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.hudHeight + 0.5);
    ctx.lineTo(FIELD.width, FIELD.hudHeight + 0.5);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 13px ${FONT}`;
    ctx.fillText('LIVES', 24, 26);
    for (let i = 0; i < LIVES; i++) drawHeartIcon(40 + i * 30, 48, i < world.lives);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 13px ${FONT}`;
    ctx.fillText(`BEST ${Math.max(world.best, world.score)}`, 24, 68);

    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 13px ${FONT}`;
    ctx.fillText('SCORE', FIELD.width / 2, 24);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 34px ${FONT}`;
    ctx.fillText(String(world.score).padStart(6, '0'), FIELD.width / 2, 58);
    if (world.combo > 1) {
      ctx.fillStyle = PALETTE.gold;
      ctx.font = `800 15px ${FONT}`;
      ctx.fillText(`COMBO x${world.combo}`, FIELD.width / 2, 74);
    }

    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 13px ${FONT}`;
    ctx.fillText('WAVE', FIELD.width - 24, 26);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 34px ${FONT}`;
    ctx.fillText(String(world.wave), FIELD.width - 24, 58);
    ctx.restore();
  }

  function drawBanner(world) {
    if (world.bannerTimer <= 0 || !world.banner) return;
    const a = Math.min(1, world.bannerTimer / 0.5);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.banner;
    ctx.font = `800 30px ${FONT}`;
    ctx.shadowColor = PALETTE.banner;
    ctx.shadowBlur = 18;
    ctx.fillText(world.banner, FIELD.width / 2, 150);
    ctx.restore();
  }

  function panel(x, y, w, h) {
    ctx.save();
    ctx.fillStyle = 'rgba(8, 12, 30, 0.88)';
    ctx.strokeStyle = PALETTE.hudLine;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 14);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawTitle(world, best) {
    ctx.save();
    ctx.fillStyle = 'rgba(6, 9, 24, 0.62)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(FIELD.width / 2 - 380, 128, 760, 430);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `800 58px ${FONT}`;
    ctx.shadowColor = PALETTE.gold;
    ctx.shadowBlur = 24;
    ctx.fillText('PRISMKEEPER', FIELD.width / 2, 208);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 20px ${FONT}`;
    ctx.fillText('Bend one beam of light through every lantern.', FIELD.width / 2, 250);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `400 17px ${FONT}`;
    ctx.fillText('The same beam burns the shades that block it —', FIELD.width / 2, 280);
    ctx.fillText('but a shade that reaches the Prism Heart costs a life.', FIELD.width / 2, 304);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 16px ${FONT}`;
    ctx.fillText('CLICK a mirror to turn it  ·  ARROWS pick a mirror, R turns it', FIELD.width / 2, 352);
    ctx.fillText('P pause  ·  M mute  ·  Light every lantern to clear the wave', FIELD.width / 2, 378);
    if (best > 0) {
      ctx.fillStyle = PALETTE.gold;
      ctx.font = `700 17px ${FONT}`;
      ctx.fillText(`BEST SCORE  ${best}`, FIELD.width / 2, 420);
    }
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 22px ${FONT}`;
    ctx.globalAlpha = 0.65 + 0.35 * Math.sin(Date.now() / 350);
    ctx.fillText('CLICK OR PRESS ENTER TO PLAY', FIELD.width / 2, 500);
    ctx.restore();
  }

  function drawPaused() {
    ctx.save();
    ctx.fillStyle = 'rgba(6, 9, 24, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(FIELD.width / 2 - 240, 260, 480, 180);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 40px ${FONT}`;
    ctx.fillText('PAUSED', FIELD.width / 2, 330);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `400 17px ${FONT}`;
    ctx.fillText('Press P or click to keep playing', FIELD.width / 2, 372);
    ctx.restore();
  }

  function drawOver(world, best) {
    ctx.save();
    ctx.fillStyle = 'rgba(10, 4, 12, 0.66)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(FIELD.width / 2 - 320, 150, 640, 400);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.danger;
    ctx.font = `800 52px ${FONT}`;
    ctx.shadowColor = PALETTE.danger;
    ctx.shadowBlur = 20;
    ctx.fillText('GAME OVER', FIELD.width / 2, 228);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 15px ${FONT}`;
    ctx.fillText('FINAL SCORE', FIELD.width / 2, 272);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 64px ${FONT}`;
    ctx.fillText(String(world.score), FIELD.width / 2, 340);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `700 19px ${FONT}`;
    ctx.fillText(`WAVE ${world.wave}  ·  BEST ${Math.max(best, world.score)}`, FIELD.width / 2, 380);
    if (world.score >= best && world.score > 0) {
      ctx.fillStyle = PALETTE.gold;
      ctx.font = `800 18px ${FONT}`;
      ctx.fillText('★ NEW BEST SCORE ★', FIELD.width / 2, 416);
    }
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 20px ${FONT}`;
    ctx.globalAlpha = 0.65 + 0.35 * Math.sin(Date.now() / 350);
    ctx.fillText('PRESS ENTER OR CLICK TO PLAY AGAIN', FIELD.width / 2, 486);
    ctx.restore();
  }

  return {
    draw(world, screen, best, hover, selected, time) {
      fit();
      ctx.save();
      if (world.shake > 0) {
        const s = world.shake * 7;
        ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
      }
      background(time);
      drawBeam(world.beam.points, time);
      drawHeart(world, time);
      drawMirrors(world, hover, selected);
      drawLanterns(world, time);
      drawShades(world, time);
      drawParticles(world);
      drawFloats(world);
      drawHud(world);
      if (screen === SCREEN_PLAY) drawBanner(world);
      if (world.flash > 0) {
        ctx.fillStyle = `rgba(255, 60, 60, ${world.flash * 0.16})`;
        ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      }
      if (screen === SCREEN_TITLE) drawTitle(world, best);
      else if (screen === SCREEN_PAUSED) drawPaused();
      else if (screen === SCREEN_OVER) drawOver(world, best);
      ctx.restore();
    },
  };
}
