import { POSTER_FORMATS } from '../data/catalog';
import { PosterDesign } from '../types/platform';

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 3
): string[] {
  if (!text.trim()) return [];
  const hasSpaces = text.includes(' ');
  const tokens = hasSpaces ? text.split(/\s+/) : Array.from(text);
  const joiner = hasSpaces ? ' ' : '';
  const lines: string[] = [];
  let current = '';

  for (const token of tokens) {
    const candidate = current ? `${current}${joiner}${token}` : token;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = token;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, maxLines);
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const imgRatio = img.width / img.height;
  const targetRatio = w / h;
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;

  if (imgRatio > targetRatio) {
    sw = img.height * targetRatio;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / targetRatio;
    sy = (img.height - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export async function exportPosterAsPng(
  design: PosterDesign,
  restaurantName: string,
  restaurantLogoUrl?: string
): Promise<void> {
  const spec = POSTER_FORMATS.find((f) => f.id === design.format) || POSTER_FORMATS[0];
  const canvas = document.createElement('canvas');
  canvas.width = spec.width;
  canvas.height = spec.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not initialize canvas renderer.');

  const W = spec.width;
  const H = spec.height;
  const minDim = Math.min(W, H);
  const pad = Math.round(minDim * 0.068);

  // Background base
  ctx.fillStyle = design.primaryColor || '#0F172A';
  ctx.fillRect(0, 0, W, H);

  const photo = await loadImage(design.imageUrl);
  const logoImg = design.showLogo && restaurantLogoUrl ? await loadImage(restaurantLogoUrl) : null;

  if (design.layoutStyle === 'editorial-split') {
    const imgW = W >= H ? W * 0.56 : W;
    const imgH = W >= H ? H : H * 0.54;
    if (photo) {
      drawCoverImage(ctx, photo, 0, 0, imgW, imgH);
    }
    const tx = W >= H ? imgW + pad * 0.8 : pad;
    const ty = W >= H ? pad * 1.15 : imgH + pad * 0.7;
    const tw = W >= H ? W - imgW - pad * 1.6 : W - pad * 2;

    if (design.showLogo) {
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 ${Math.round(minDim * 0.026)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText(restaurantName.toUpperCase(), tx, ty);
    }

    if (design.offerText) {
      ctx.fillStyle = design.accentColor || '#D97706';
      ctx.font = `700 ${Math.round(minDim * 0.03)}px "JetBrains Mono", monospace`;
      ctx.fillText(design.offerText, tx, ty + minDim * 0.075);
    }

    ctx.fillStyle = '#FFFFFF';
    const hSize = Math.round(minDim * 0.066);
    ctx.font = `800 ${hSize}px "Plus Jakarta Sans", sans-serif`;
    const hLines = wrapText(ctx, design.headline, tw, 3);
    let cy = ty + minDim * (design.offerText ? 0.16 : 0.11);
    for (const line of hLines) {
      ctx.fillText(line, tx, cy);
      cy += hSize * 1.12;
    }

    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    const sSize = Math.round(minDim * 0.028);
    ctx.font = `400 ${sSize}px "DM Sans", sans-serif`;
    const sLines = wrapText(ctx, design.subheadline, tw, 3);
    cy += minDim * 0.02;
    for (const line of sLines) {
      ctx.fillText(line, tx, cy);
      cy += sSize * 1.38;
    }

    if (design.ctaText) {
      ctx.font = `600 ${Math.round(minDim * 0.024)}px "Plus Jakarta Sans", sans-serif`;
      const btnW = Math.min(tw, ctx.measureText(design.ctaText).width + minDim * 0.08);
      const btnH = minDim * 0.068;
      const btnY = H - pad - btnH - (design.footerText ? minDim * 0.045 : 0);
      ctx.fillStyle = design.accentColor || '#D97706';
      drawRoundedRect(ctx, tx, btnY, btnW, btnH, 10);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(design.ctaText, tx + minDim * 0.04, btnY + btnH * 0.63);
    }

    if (design.footerText) {
      ctx.fillStyle = 'rgba(255,255,255,0.62)';
      ctx.font = `400 ${Math.round(minDim * 0.019)}px "DM Sans", sans-serif`;
      ctx.fillText(design.footerText, tx, H - pad * 0.65);
    }
  } else {
    // Full bleed photo base
    if (photo) {
      drawCoverImage(ctx, photo, 0, 0, W, H);
    }

    const alpha = Math.max(0.3, Math.min(0.92, design.scrimOpacity || 0.72));
    if (design.layoutStyle === 'minimal-top') {
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, `rgba(10,14,22,${alpha})`);
      grad.addColorStop(0.55, `rgba(10,14,22,${alpha * 0.3})`);
      grad.addColorStop(1, `rgba(10,14,22,${alpha * 0.8})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      let cy = pad * 1.1;
      if (design.showLogo) {
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.font = `700 ${Math.round(minDim * 0.024)}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillText(restaurantName.toUpperCase(), pad, cy);
        cy += minDim * 0.06;
      }

      if (design.offerText) {
        ctx.fillStyle = design.accentColor || '#D97706';
        ctx.font = `600 ${Math.round(minDim * 0.028)}px "JetBrains Mono", monospace`;
        ctx.fillText(design.offerText, pad, cy);
        cy += minDim * 0.065;
      }

      ctx.fillStyle = '#FFFFFF';
      const hSize = Math.round(minDim * 0.072);
      ctx.font = `800 ${hSize}px "Plus Jakarta Sans", sans-serif`;
      for (const line of wrapText(ctx, design.headline, W - pad * 2, 2)) {
        ctx.fillText(line, pad, cy);
        cy += hSize * 1.1;
      }

      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      const sSize = Math.round(minDim * 0.03);
      ctx.font = `400 ${sSize}px "DM Sans", sans-serif`;
      cy += minDim * 0.015;
      for (const line of wrapText(ctx, design.subheadline, W - pad * 2, 2)) {
        ctx.fillText(line, pad, cy);
        cy += sSize * 1.35;
      }

      if (design.ctaText) {
        ctx.font = `600 ${Math.round(minDim * 0.025)}px "Plus Jakarta Sans", sans-serif`;
        const bw = ctx.measureText(design.ctaText).width + minDim * 0.08;
        const bh = minDim * 0.068;
        ctx.fillStyle = design.accentColor || '#D97706';
        drawRoundedRect(ctx, pad, H - pad - bh - minDim * 0.04, bw, bh, 10);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(design.ctaText, pad + minDim * 0.04, H - pad - bh * 0.36 - minDim * 0.04);
      }

      if (design.footerText) {
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.font = `400 ${Math.round(minDim * 0.02)}px "DM Sans", sans-serif`;
        ctx.fillText(design.footerText, pad, H - pad * 0.65);
      }
    } else if (design.layoutStyle === 'framed-card') {
      ctx.fillStyle = `rgba(9,13,22,${alpha * 0.62})`;
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(255,255,255,0.38)';
      ctx.lineWidth = Math.max(2, Math.round(minDim * 0.003));
      ctx.strokeRect(pad * 0.7, pad * 0.7, W - pad * 1.4, H - pad * 1.4);

      const cardH = Math.round(H * 0.42);
      const cardY = H - pad - cardH;
      ctx.fillStyle = `rgba(12,17,28,0.86)`;
      drawRoundedRect(ctx, pad, cardY, W - pad * 2, cardH, 16);
      ctx.fill();

      const tx = pad * 1.5;
      const tw = W - pad * 3;
      let cy = cardY + pad * 0.9;

      if (design.showLogo) {
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        ctx.font = `700 ${Math.round(minDim * 0.022)}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillText(restaurantName.toUpperCase(), tx, cy);
        cy += minDim * 0.055;
      }

      ctx.fillStyle = '#FFFFFF';
      const hSize = Math.round(minDim * 0.062);
      ctx.font = `800 ${hSize}px "Plus Jakarta Sans", sans-serif`;
      for (const line of wrapText(ctx, design.headline, tw, 2)) {
        ctx.fillText(line, tx, cy);
        cy += hSize * 1.1;
      }

      ctx.fillStyle = 'rgba(255,255,255,0.82)';
      const sSize = Math.round(minDim * 0.027);
      ctx.font = `400 ${sSize}px "DM Sans", sans-serif`;
      cy += minDim * 0.014;
      for (const line of wrapText(ctx, design.subheadline, tw, 2)) {
        ctx.fillText(line, tx, cy);
        cy += sSize * 1.35;
      }

      if (design.offerText) {
        ctx.fillStyle = design.accentColor || '#D97706';
        ctx.font = `700 ${Math.round(minDim * 0.032)}px "JetBrains Mono", monospace`;
        ctx.fillText(design.offerText, tx, cardY + cardH - pad * 0.72);
      }

      if (design.ctaText) {
        ctx.font = `600 ${Math.round(minDim * 0.023)}px "Plus Jakarta Sans", sans-serif`;
        const bw = ctx.measureText(design.ctaText).width + minDim * 0.07;
        const bh = minDim * 0.062;
        ctx.fillStyle = design.accentColor || '#D97706';
        drawRoundedRect(ctx, W - pad * 1.5 - bw, cardY + cardH - pad * 0.48 - bh, bw, bh, 10);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(design.ctaText, W - pad * 1.5 - bw + minDim * 0.035, cardY + cardH - pad * 0.48 - bh * 0.36);
      }
    } else {
      // full-bleed or bold-bottom
      const grad = ctx.createLinearGradient(0, H * 0.2, 0, H);
      grad.addColorStop(0, 'rgba(9,13,22,0.12)');
      grad.addColorStop(0.55, `rgba(9,13,22,${alpha * 0.65})`);
      grad.addColorStop(1, `rgba(9,13,22,${Math.min(0.95, alpha + 0.14)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      if (design.showLogo) {
        ctx.fillStyle = 'rgba(255,255,255,0.94)';
        ctx.font = `700 ${Math.round(minDim * 0.024)}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillText(restaurantName.toUpperCase(), pad, pad * 1.05);
      }

      if (design.offerText) {
        ctx.font = `700 ${Math.round(minDim * 0.027)}px "JetBrains Mono", monospace`;
        const tw = ctx.measureText(design.offerText).width;
        const bx = W - pad - tw - minDim * 0.05;
        const by = pad * 0.68;
        ctx.fillStyle = design.accentColor || '#D97706';
        drawRoundedRect(ctx, bx, by, tw + minDim * 0.05, minDim * 0.062, 10);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(design.offerText, bx + minDim * 0.025, by + minDim * 0.041);
      }

      const contentW = W - pad * 2;
      ctx.fillStyle = '#FFFFFF';
      const hSize = Math.round(minDim * 0.072);
      ctx.font = `800 ${hSize}px "Plus Jakarta Sans", sans-serif`;
      const hLines = wrapText(ctx, design.headline, contentW, 2);

      const sSize = Math.round(minDim * 0.029);
      ctx.font = `400 ${sSize}px "DM Sans", sans-serif`;
      const sLines = wrapText(ctx, design.subheadline, contentW, 2);

      const footerOffset = design.footerText ? minDim * 0.055 : 0;
      const ctaOffset = design.ctaText ? minDim * 0.095 : 0;
      let y = H - pad - footerOffset - ctaOffset - sLines.length * sSize * 1.38 - hLines.length * hSize * 1.08;

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 ${hSize}px "Plus Jakarta Sans", sans-serif`;
      for (const line of hLines) {
        ctx.fillText(line, pad, y);
        y += hSize * 1.08;
      }

      y += minDim * 0.012;
      ctx.fillStyle = 'rgba(255,255,255,0.86)';
      ctx.font = `400 ${sSize}px "DM Sans", sans-serif`;
      for (const line of sLines) {
        ctx.fillText(line, pad, y);
        y += sSize * 1.38;
      }

      if (design.ctaText) {
        ctx.font = `600 ${Math.round(minDim * 0.025)}px "Plus Jakarta Sans", sans-serif`;
        const bw = ctx.measureText(design.ctaText).width + minDim * 0.085;
        const bh = minDim * 0.068;
        const by = H - pad - footerOffset - bh;
        ctx.fillStyle = design.accentColor || '#D97706';
        drawRoundedRect(ctx, pad, by, bw, bh, 10);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(design.ctaText, pad + minDim * 0.042, by + bh * 0.63);
      }

      if (design.footerText) {
        ctx.fillStyle = 'rgba(255,255,255,0.72)';
        ctx.font = `400 ${Math.round(minDim * 0.02)}px "DM Sans", sans-serif`;
        ctx.fillText(design.footerText, pad, H - pad * 0.55);
      }
    }
  }

  // Optional uploaded logo badge in top-right when not colliding
  if (logoImg && design.showLogo && design.layoutStyle !== 'editorial-split') {
    const ls = Math.round(minDim * 0.085);
    const lx = design.offerText ? pad : W - pad - ls;
    const ly = design.offerText ? pad * 1.35 : pad * 0.65;
    ctx.save();
    drawRoundedRect(ctx, lx, ly, ls, ls, 14);
    ctx.clip();
    drawCoverImage(ctx, logoImg, lx, ly, ls, ls);
    ctx.restore();
  }

  const safeName = (design.title || 'poster').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const link = document.createElement('a');
  link.download = `${safeName}-${spec.width}x${spec.height}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
