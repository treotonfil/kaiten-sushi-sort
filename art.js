// High-DPI procedural cartoon artwork for Kaiten Sushi Sort
(function (global) {
  const SUSHI_TYPES = [
    'onigiri',
    'salmon',
    'tako',
    'tamago',
    'ebi',
    'unagi',
    'maguro',
    'kappa',
    'ikura'
  ];

  const SUSHI_META = {
    onigiri: { name: 'Onigiri', color: '#f7f7f2' },
    salmon:  { name: 'Lax',     color: '#ff7b3b' },
    tako:    { name: 'Bläckfisk', color: '#f46ca1' },
    tamago:  { name: 'Tamago',  color: '#ffd93b' },
    ebi:     { name: 'Räka',    color: '#ff9d94' },
    unagi:   { name: 'Ål',      color: '#d95724' },
    maguro:  { name: 'Tonfisk', color: '#e63956' },
    kappa:   { name: 'Gurka',   color: '#6ed442' },
    ikura:   { name: 'Rom',     color: '#ff491c' }
  };

  const CUSTOMER_STYLES = [
    {
      id: 'girl_orange',
      skin: '#ffd7ba',
      skinShade: '#eab08c',
      hair: '#6b3f24',
      hairLight: '#945c39',
      shirt: '#f47a27',
      shirtAccent: '#ffad66',
      hairType: 'girl_clip',
      accessory: 'blue_clip'
    },
    {
      id: 'boy_green',
      skin: '#dfa478',
      skinShade: '#c28357',
      hair: '#5c3b24',
      hairLight: '#855838',
      shirt: '#ffffff',
      shirtAccent: '#3da843',
      hairType: 'boy_spiky',
      accessory: 'green_vest'
    },
    {
      id: 'woman_red',
      skin: '#ffe0c8',
      skinShade: '#ebb896',
      hair: '#c84222',
      hairLight: '#ee6f49',
      shirt: '#3a343b',
      shirtAccent: '#ffffff',
      hairType: 'woman_wavy',
      accessory: 'blazer'
    },
    {
      id: 'woman_brown',
      skin: '#f6c8a4',
      skinShade: '#daa179',
      hair: '#7a4d32',
      hairLight: '#a8714e',
      shirt: '#d97676',
      shirtAccent: '#f8bcbc',
      hairType: 'woman_long',
      accessory: 'cyan_earrings'
    },
    {
      id: 'girl_buns',
      skin: '#ffe0c6',
      skinShade: '#eab58f',
      hair: '#2f2633',
      hairLight: '#56475e',
      shirt: '#f7c548',
      shirtAccent: '#e24c4b',
      hairType: 'twin_buns',
      accessory: 'red_ribbon'
    },
    {
      id: 'boy_cap',
      skin: '#f5c7a3',
      skinShade: '#d99e77',
      hair: '#4a3121',
      hairLight: '#734f38',
      shirt: '#3b6ea5',
      shirtAccent: '#69a2db',
      hairType: 'cap',
      accessory: 'red_cap'
    },
    {
      id: 'woman_lavender',
      skin: '#e8b38c',
      skinShade: '#c98e67',
      hair: '#3b251e',
      hairLight: '#694438',
      shirt: '#9b72cf',
      shirtAccent: '#d3b8f5',
      hairType: 'bob',
      accessory: 'gold_earrings'
    },
    {
      id: 'grandpa_teal',
      skin: '#f8cfb1',
      skinShade: '#dca684',
      hair: '#d5d8de',
      hairLight: '#f4f6fa',
      shirt: '#328286',
      shirtAccent: '#f7ead9',
      hairType: 'grandpa',
      accessory: 'glasses'
    }
  ];

  // Utility: rounded rect path
  function roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  // Sprite cache so every sushi is ultra-sharp and renders in <0.05ms
  const rawSpriteCache = {};
  const finishedSpriteCache = {};

  function getSushiSprite(type, mode, size = 128) {
    const cache = mode === 'raw' ? rawSpriteCache : finishedSpriteCache;
    const key = type + '_' + size;
    if (cache[key]) return cache[key];

    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    ctx.save();
    ctx.translate(size / 2, size / 2);
    const s = size / 100;
    ctx.scale(s, s);
    if (mode === 'raw') {
      drawRawIngredientVector(ctx, type);
    } else {
      drawFinishedSushiVector(ctx, type);
    }
    ctx.restore();
    cache[key] = c;
    return c;
  }

  // Shared rice cushion helper for nigiri
  function drawRiceBase(ctx, rx = 28, ry = 15, y = 7) {
    // Drop shadow
    ctx.save();
    ctx.fillStyle = 'rgba(40, 22, 10, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, y + 11, rx * 0.96, ry * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rice body
    const g = ctx.createLinearGradient(0, y - ry, 0, y + ry);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.65, '#f6f2e8');
    g.addColorStop(1, '#dfd6c7');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#6f5a48';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Subtle rice grain texture
    ctx.fillStyle = 'rgba(180, 165, 145, 0.35)';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.ellipse(i * 9, y + 4 + (i % 2) * 2, 2.5, 1.3, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawNoriBand(ctx, width = 15, topY = -14, botY = 21) {
    ctx.save();
    const g = ctx.createLinearGradient(-width / 2, topY, width / 2, botY);
    g.addColorStop(0, '#2c3830');
    g.addColorStop(0.5, '#19211b');
    g.addColorStop(1, '#101612');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#0c110d';
    ctx.lineWidth = 2;
    roundRect(ctx, -width / 2, topY, width, botY - topY, 3);
    ctx.fill();
    ctx.stroke();
    // Tiny highlight on nori
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-width / 2 + 3, topY + 3);
    ctx.lineTo(-width / 2 + 3, botY - 4);
    ctx.stroke();
    ctx.restore();
  }

  // Raw ingredients shown inside the 5 bottom wooden columns
  function drawRawIngredientVector(ctx, type) {
    ctx.save();
    // Soft shadow under ingredient
    ctx.fillStyle = 'rgba(85, 50, 18, 0.18)';
    ctx.beginPath();
    ctx.ellipse(0, 16, 28, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    if (type === 'onigiri') {
      // Plump white triangle rice ball
      ctx.beginPath();
      ctx.moveTo(0, -28);
      ctx.quadraticCurveTo(22, -16, 30, 16);
      ctx.quadraticCurveTo(32, 26, 20, 27);
      ctx.lineTo(-20, 27);
      ctx.quadraticCurveTo(-32, 26, -30, 16);
      ctx.quadraticCurveTo(-22, -16, 0, -28);
      ctx.closePath();
      const g = ctx.createRadialGradient(-8, -8, 4, 0, 6, 38);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.7, '#f5f2eb');
      g.addColorStop(1, '#d8d2c6');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = '#928575';
      ctx.lineWidth = 2.6;
      ctx.stroke();
      // Rice bumps
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      ctx.ellipse(-7, -8, 5, 3, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(175,165,150,0.35)';
      [[-12, 12], [9, 14], [0, 6], [-4, 18], [13, 3]].forEach(([x, y]) => {
        ctx.beginPath();
        ctx.ellipse(x, y, 2.8, 1.6, 0.2, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (type === 'salmon') {
      ctx.rotate(-0.22);
      const g = ctx.createLinearGradient(-32, -14, 32, 16);
      g.addColorStop(0, '#ff9a52');
      g.addColorStop(0.45, '#ff7236');
      g.addColorStop(1, '#e64d19');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#9c2f0c';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-32, 6);
      ctx.quadraticCurveTo(-30, -16, 0, -17);
      ctx.quadraticCurveTo(32, -16, 33, 6);
      ctx.quadraticCurveTo(30, 17, 0, 16);
      ctx.quadraticCurveTo(-30, 17, -32, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // White marbling stripes
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = 'rgba(255, 240, 224, 0.88)';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      for (let x = -22; x <= 24; x += 11) {
        ctx.beginPath();
        ctx.moveTo(x - 6, -18);
        ctx.quadraticCurveTo(x + 2, 0, x - 3, 18);
        ctx.stroke();
      }
      // Gloss
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.beginPath();
      ctx.ellipse(-4, -8, 18, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (type === 'tako') {
      // Curled pink octopus tentacle with white suction cups
      ctx.save();
      const g = ctx.createLinearGradient(-25, -22, 24, 24);
      g.addColorStop(0, '#ff9fc4');
      g.addColorStop(0.5, '#f25d94');
      g.addColorStop(1, '#c93870');
      ctx.strokeStyle = '#8a234b';
      ctx.lineWidth = 2.6;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-26, 12);
      ctx.bezierCurveTo(-32, -18, 6, -30, 24, -12);
      ctx.bezierCurveTo(34, -2, 26, 18, 10, 17);
      ctx.bezierCurveTo(-2, 16, -2, 2, 8, 2);
      ctx.bezierCurveTo(13, 2, 13, 8, 8, 9);
      ctx.bezierCurveTo(15, 11, 20, 4, 15, -4);
      ctx.bezierCurveTo(6, -15, -16, -8, -14, 12);
      ctx.quadraticCurveTo(-14, 20, -21, 19);
      ctx.quadraticCurveTo(-26, 18, -26, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Suction cups (white dots)
      const cups = [
        [-21, 4, 4.2], [-18, -8, 4.0], [-7, -16, 3.8], [7, -15, 3.6], [19, -7, 3.4], [19, 6, 3.1]
      ];
      cups.forEach(([x, y, r]) => {
        ctx.fillStyle = '#fff5f8';
        ctx.strokeStyle = '#d15a88';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
      ctx.restore();
    } else if (type === 'tamago') {
      // Rolled golden yellow omelet slice with spiral
      ctx.rotate(-0.14);
      const g = ctx.createLinearGradient(-26, -20, 26, 20);
      g.addColorStop(0, '#fff078');
      g.addColorStop(0.5, '#ffd736');
      g.addColorStop(1, '#e8a809');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#9c6b08';
      ctx.lineWidth = 2.6;
      roundRect(ctx, -30, -18, 60, 36, 14);
      ctx.fill();
      ctx.stroke();

      // Inner lighter egg face
      ctx.fillStyle = '#fff394';
      roundRect(ctx, -23, -12, 46, 24, 9);
      ctx.fill();

      // Swirl line
      ctx.strokeStyle = '#d48d11';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-16, 0);
      ctx.bezierCurveTo(-16, -8, 16, -8, 16, 0);
      ctx.bezierCurveTo(16, 7, -8, 7, -8, 1);
      ctx.bezierCurveTo(-8, -3, 6, -3, 6, 1);
      ctx.stroke();
    } else if (type === 'ebi') {
      // Pale pink & white striped shrimp with forked tail
      ctx.rotate(-0.12);
      // Forked tail on right
      ctx.fillStyle = '#ff6b6b';
      ctx.strokeStyle = '#a83434';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(20, 0);
      ctx.lineTo(35, -11);
      ctx.quadraticCurveTo(32, -1, 25, 2);
      ctx.lineTo(35, 11);
      ctx.quadraticCurveTo(25, 10, 19, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Curved shrimp body
      const g = ctx.createLinearGradient(-30, -14, 24, 14);
      g.addColorStop(0, '#fff7f5');
      g.addColorStop(0.5, '#ffdad4');
      g.addColorStop(1, '#ffa599');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#a84742';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-31, 6);
      ctx.quadraticCurveTo(-24, -18, 2, -15);
      ctx.quadraticCurveTo(22, -12, 24, 2);
      ctx.quadraticCurveTo(20, 12, 2, 10);
      ctx.quadraticCurveTo(-18, 9, -24, 15);
      ctx.quadraticCurveTo(-32, 14, -31, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Pink-orange shrimp stripes
      ctx.save();
      ctx.clip();
      ctx.fillStyle = '#ff7b6b';
      [-20, -8, 4, 14].forEach((x) => {
        ctx.beginPath();
        ctx.ellipse(x, -4, 4.2, 16, 0.2, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    } else if (type === 'unagi') {
      // Rich caramelized grilled eel / seared stripe fillet
      ctx.rotate(-0.2);
      const g = ctx.createLinearGradient(-32, -15, 32, 16);
      g.addColorStop(0, '#f2873a');
      g.addColorStop(0.5, '#cc4b1b');
      g.addColorStop(1, '#8c2808');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#5c1805';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-32, 4);
      ctx.quadraticCurveTo(-28, -16, 0, -16);
      ctx.quadraticCurveTo(29, -16, 32, 5);
      ctx.quadraticCurveTo(28, 16, 0, 15);
      ctx.quadraticCurveTo(-28, 16, -32, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Caramelized diagonal stripes + sesame dots
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = '#ffd194';
      ctx.lineWidth = 3.5;
      for (let x = -20; x <= 20; x += 12) {
        ctx.beginPath();
        ctx.moveTo(x - 6, -18);
        ctx.lineTo(x + 4, 18);
        ctx.stroke();
      }
      // Glossy glaze
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.beginPath();
      ctx.ellipse(-2, -7, 17, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (type === 'maguro') {
      // Deep crimson/ruby tuna slice
      ctx.rotate(-0.22);
      const g = ctx.createLinearGradient(-30, -14, 30, 16);
      g.addColorStop(0, '#ff5c77');
      g.addColorStop(0.5, '#e02847');
      g.addColorStop(1, '#a8132d');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#730c1e';
      ctx.lineWidth = 2.6;
      roundRect(ctx, -32, -15, 64, 30, 14);
      ctx.fill();
      ctx.stroke();
      // Subtle tuna muscle shine
      ctx.strokeStyle = 'rgba(255, 195, 206, 0.45)';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-18, -6);
      ctx.quadraticCurveTo(0, -10, 18, -5);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.26)';
      ctx.beginPath();
      ctx.ellipse(-8, -7, 13, 3.5, -0.1, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === 'kappa') {
      // Fresh round green cucumber slice
      const g = ctx.createRadialGradient(-6, -6, 4, 0, 0, 27);
      g.addColorStop(0, '#e3ffc2');
      g.addColorStop(0.68, '#a6eb67');
      g.addColorStop(0.86, '#59b832');
      g.addColorStop(1, '#398a1d');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#256111';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Inner seed star
      ctx.fillStyle = '#f2ffd9';
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        ctx.save();
        ctx.rotate(a);
        ctx.beginPath();
        ctx.ellipse(9, 0, 4.5, 2.3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      // Shine
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.arc(-9, -10, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === 'ikura') {
      // Shiso green leaf peeking beneath gleaming roe pearls
      ctx.fillStyle = '#48b538';
      ctx.strokeStyle = '#266e1b';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(-14, -10, 14, 9, -0.5, 0, Math.PI * 2);
      ctx.ellipse(15, -9, 13, 8, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cluster of shiny orange-red salmon roe pearls
      const pearls = [
        [-16, 8], [-6, 12], [6, 12], [16, 8],
        [-20, -1], [-10, 2], [0, 3], [10, 2], [20, -1],
        [-12, -9], [0, -10], [12, -9],
        [-5, -3], [6, -3], [0, -15]
      ];
      pearls.forEach(([px, py]) => {
        const pg = ctx.createRadialGradient(px - 2.5, py - 2.5, 1, px, py, 8);
        pg.addColorStop(0, '#ffae42');
        pg.addColorStop(0.45, '#ff4d14');
        pg.addColorStop(1, '#b51d05');
        ctx.fillStyle = pg;
        ctx.strokeStyle = '#8c1704';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(px, py, 7.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Specular pearl glint
        ctx.fillStyle = 'rgba(255,255,255,0.88)';
        ctx.beginPath();
        ctx.arc(px - 2.4, py - 2.4, 2.1, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    ctx.restore();
  }

  // Finished sushi pieces riding the conveyor belt & displayed inside customer speech bubbles
  function drawFinishedSushiVector(ctx, type) {
    ctx.save();
    if (type === 'onigiri') {
      // Drop shadow
      ctx.fillStyle = 'rgba(40, 22, 10, 0.22)';
      ctx.beginPath();
      ctx.ellipse(0, 24, 26, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // White rice triangle
      ctx.beginPath();
      ctx.moveTo(0, -28);
      ctx.quadraticCurveTo(22, -16, 30, 15);
      ctx.quadraticCurveTo(31, 25, 19, 26);
      ctx.lineTo(-19, 26);
      ctx.quadraticCurveTo(-31, 25, -30, 15);
      ctx.quadraticCurveTo(-22, -16, 0, -28);
      ctx.closePath();
      const g = ctx.createRadialGradient(-6, -10, 4, 0, 6, 38);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.75, '#f5f1e8');
      g.addColorStop(1, '#d8d0c3');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = '#6f5f50';
      ctx.lineWidth = 2.6;
      ctx.stroke();

      // Classic black nori wrap at bottom center
      const ng = ctx.createLinearGradient(0, 2, 0, 27);
      ng.addColorStop(0, '#2a362e');
      ng.addColorStop(1, '#121814');
      ctx.fillStyle = ng;
      ctx.strokeStyle = '#0d120e';
      ctx.lineWidth = 2;
      roundRect(ctx, -16, 2, 32, 24, 5);
      ctx.fill();
      ctx.stroke();
      // Subtle highlight
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-12, 6);
      ctx.lineTo(-12, 22);
      ctx.stroke();
    } else if (type === 'salmon') {
      drawRiceBase(ctx, 27, 15, 9);
      ctx.save();
      ctx.translate(0, -4);
      const g = ctx.createLinearGradient(-32, -14, 32, 16);
      g.addColorStop(0, '#ffa059');
      g.addColorStop(0.5, '#ff7033');
      g.addColorStop(1, '#de4614');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#992b09';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-33, 4);
      ctx.quadraticCurveTo(-29, -18, 0, -18);
      ctx.quadraticCurveTo(30, -18, 33, 4);
      ctx.quadraticCurveTo(28, 15, 0, 14);
      ctx.quadraticCurveTo(-28, 15, -33, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.clip();
      ctx.strokeStyle = 'rgba(255, 242, 228, 0.9)';
      ctx.lineWidth = 3.2;
      for (let x = -22; x <= 24; x += 11) {
        ctx.beginPath();
        ctx.moveTo(x - 5, -20);
        ctx.quadraticCurveTo(x + 3, 0, x - 2, 18);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.beginPath();
      ctx.ellipse(-4, -9, 17, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (type === 'tako') {
      drawRiceBase(ctx, 27, 15, 9);
      // Pink octopus topping draped across rice
      ctx.save();
      ctx.translate(0, -4);
      const g = ctx.createLinearGradient(-30, -14, 30, 14);
      g.addColorStop(0, '#ffaccb');
      g.addColorStop(0.55, '#f25c94');
      g.addColorStop(1, '#c7346c');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#872149';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-32, 6);
      ctx.quadraticCurveTo(-26, -16, 0, -16);
      ctx.quadraticCurveTo(28, -16, 32, 4);
      ctx.quadraticCurveTo(27, 14, 15, 11);
      ctx.quadraticCurveTo(0, 13, -16, 11);
      ctx.quadraticCurveTo(-28, 15, -32, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // White sucker bumps on left/right edge
      [[-22, 2], [-15, -6], [16, -6], [23, 1]].forEach(([x, y]) => {
        ctx.fillStyle = '#fff3f8';
        ctx.strokeStyle = '#c74c7d';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(x, y, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
      ctx.restore();
      drawNoriBand(ctx, 14, -20, 23);
    } else if (type === 'tamago') {
      drawRiceBase(ctx, 26, 14, 10);
      ctx.save();
      ctx.translate(0, -6);
      const g = ctx.createLinearGradient(-28, -15, 28, 15);
      g.addColorStop(0, '#fff27d');
      g.addColorStop(0.55, '#ffd62e');
      g.addColorStop(1, '#e6a305');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#996705';
      ctx.lineWidth = 2.6;
      roundRect(ctx, -31, -15, 62, 29, 10);
      ctx.fill();
      ctx.stroke();
      // Gloss on tamago
      ctx.fillStyle = 'rgba(255,255,255,0.42)';
      roundRect(ctx, -25, -11, 50, 7, 4);
      ctx.fill();
      ctx.restore();
      drawNoriBand(ctx, 15, -21, 23);
    } else if (type === 'ebi') {
      drawRiceBase(ctx, 26, 14, 9);
      ctx.save();
      ctx.translate(-3, -4);
      // Forked shrimp tail on right
      ctx.fillStyle = '#ff6961';
      ctx.strokeStyle = '#9e2e2e';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(22, -2);
      ctx.lineTo(37, -12);
      ctx.quadraticCurveTo(33, -1, 27, 1);
      ctx.lineTo(37, 10);
      ctx.quadraticCurveTo(26, 9, 21, 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Shrimp body over rice
      const g = ctx.createLinearGradient(-28, -14, 24, 12);
      g.addColorStop(0, '#fff7f4');
      g.addColorStop(0.6, '#ffdad4');
      g.addColorStop(1, '#ffa89e');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#a3433d';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-30, 5);
      ctx.quadraticCurveTo(-24, -17, 2, -15);
      ctx.quadraticCurveTo(23, -12, 25, 2);
      ctx.quadraticCurveTo(20, 12, 0, 11);
      ctx.quadraticCurveTo(-23, 12, -30, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.clip();
      ctx.fillStyle = '#ff7966';
      [-18, -6, 6, 16].forEach((x) => {
        ctx.beginPath();
        ctx.ellipse(x, -3, 4.2, 16, 0.15, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    } else if (type === 'unagi') {
      drawRiceBase(ctx, 27, 14, 9);
      ctx.save();
      ctx.translate(0, -4);
      const g = ctx.createLinearGradient(-32, -14, 32, 14);
      g.addColorStop(0, '#f2873a');
      g.addColorStop(0.5, '#cc4b1b');
      g.addColorStop(1, '#8c2808');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#5c1805';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-33, 5);
      ctx.quadraticCurveTo(-28, -16, 0, -16);
      ctx.quadraticCurveTo(28, -16, 33, 5);
      ctx.quadraticCurveTo(27, 14, 0, 13);
      ctx.quadraticCurveTo(-27, 14, -33, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.clip();
      ctx.strokeStyle = '#ffd194';
      ctx.lineWidth = 3.2;
      for (let x = -22; x <= 22; x += 11) {
        ctx.beginPath();
        ctx.moveTo(x - 4, -18);
        ctx.lineTo(x + 4, 18);
        ctx.stroke();
      }
      ctx.restore();
      drawNoriBand(ctx, 14, -20, 23);
    } else if (type === 'maguro') {
      drawRiceBase(ctx, 27, 15, 9);
      ctx.save();
      ctx.translate(0, -5);
      const g = ctx.createLinearGradient(-30, -14, 30, 14);
      g.addColorStop(0, '#ff5c78');
      g.addColorStop(0.5, '#e02646');
      g.addColorStop(1, '#a31029');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#6e0b1c';
      ctx.lineWidth = 2.5;
      roundRect(ctx, -33, -14, 66, 28, 13);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.beginPath();
      ctx.ellipse(-6, -7, 16, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (type === 'kappa') {
      // Cucumber Maki Roll (cylinder seen from slightly above)
      ctx.fillStyle = 'rgba(40, 22, 10, 0.22)';
      ctx.beginPath();
      ctx.ellipse(0, 20, 25, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      // Nori cylinder side
      const ng = ctx.createLinearGradient(-24, 0, 24, 0);
      ng.addColorStop(0, '#1b2b20');
      ng.addColorStop(0.45, '#2b4232');
      ng.addColorStop(1, '#121f16');
      ctx.fillStyle = ng;
      ctx.strokeStyle = '#0d1710';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 12, 24, 13, 0, 0, Math.PI);
      ctx.lineTo(-24, -6);
      ctx.ellipse(0, -6, 24, 13, 0, Math.PI, 0, true);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Top rice circle
      ctx.fillStyle = '#faf7f0';
      ctx.strokeStyle = '#1b2b20';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.ellipse(0, -6, 22, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Bright green cucumber center
      ctx.fillStyle = '#5dc734';
      ctx.strokeStyle = '#2d7514';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, -6, 11.5, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#d6ff9e';
      ctx.beginPath();
      ctx.ellipse(0, -6, 6.5, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === 'ikura') {
      // Ikura Gunkan Maki (nori cup overflowing with glowing roe pearls)
      ctx.fillStyle = 'rgba(40, 22, 10, 0.24)';
      ctx.beginPath();
      ctx.ellipse(0, 22, 26, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      // Nori cup body
      const ng = ctx.createLinearGradient(-26, 0, 26, 0);
      ng.addColorStop(0, '#1a291f');
      ng.addColorStop(0.4, '#2d4535');
      ng.addColorStop(1, '#121d16');
      ctx.fillStyle = ng;
      ctx.strokeStyle = '#0d140f';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-25, -5);
      ctx.lineTo(-23, 13);
      ctx.quadraticCurveTo(0, 25, 23, 13);
      ctx.lineTo(25, -5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Rim back
      ctx.fillStyle = '#16241a';
      ctx.beginPath();
      ctx.ellipse(0, -5, 25, 11, 0, 0, Math.PI * 2);
      ctx.fill();

      // Overflowing glowing orange-red roe pearls
      const pearls = [
        [-15, -4], [-6, -2], [5, -2], [15, -4],
        [-17, -10], [-8, -9], [1, -9], [10, -9], [17, -10],
        [-11, -16], [0, -17], [11, -16],
        [-4, -13], [6, -13], [0, -21]
      ];
      pearls.forEach(([px, py]) => {
        const pg = ctx.createRadialGradient(px - 2, py - 2, 1, px, py, 7);
        pg.addColorStop(0, '#ffb648');
        pg.addColorStop(0.45, '#ff4810');
        pg.addColorStop(1, '#ab1a04');
        ctx.fillStyle = pg;
        ctx.strokeStyle = '#7d1203';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(px, py, 6.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.beginPath();
        ctx.arc(px - 2, py - 2, 1.8, 0, Math.PI * 2);
        ctx.fill();
      });

      // Front nori lip overlapping bottom pearls
      ctx.strokeStyle = '#253b2c';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, -4, 24.5, 9.5, 0, 0.15, Math.PI - 0.15);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Draw cute cartoon customer avatar with live emotions & eating chopsticks
  function drawCustomer(ctx, customer, x, y, scale, time) {
    const st = customer.style;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Subtle idle breathing & bounce on eating/happy
    const eatPhase = customer.eatTimer > 0 ? Math.sin(time * 24) : 0;
    const bounceY = customer.eatTimer > 0
      ? -Math.abs(Math.sin(time * 16)) * 4
      : Math.sin(time * 2.6 + customer.seatIndex * 1.4) * 1.6;
    ctx.translate(0, bounceY);

    // Back hair layer
    ctx.fillStyle = st.hair;
    ctx.strokeStyle = '#3b2216';
    ctx.lineWidth = 2.6;
    if (st.hairType === 'woman_wavy' || st.hairType === 'woman_long') {
      ctx.beginPath();
      ctx.moveTo(-28, -10);
      ctx.bezierCurveTo(-40, 8, -36, 36, -24, 42);
      ctx.lineTo(24, 42);
      ctx.bezierCurveTo(36, 36, 40, 8, 28, -10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (st.hairType === 'girl_clip') {
      ctx.beginPath();
      ctx.moveTo(-25, -8);
      ctx.quadraticCurveTo(-33, 18, -24, 40);
      ctx.lineTo(24, 40);
      ctx.quadraticCurveTo(33, 18, 25, -8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (st.hairType === 'twin_buns') {
      ctx.beginPath();
      ctx.arc(-25, -24, 12, 0, Math.PI * 2);
      ctx.arc(25, -24, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Red ribbons
      ctx.fillStyle = st.shirtAccent;
      ctx.beginPath();
      ctx.arc(-20, -18, 4.5, 0, Math.PI * 2);
      ctx.arc(20, -18, 4.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (st.hairType === 'bob') {
      ctx.beginPath();
      ctx.arc(0, -4, 30, Math.PI * 0.75, Math.PI * 2.25);
      ctx.lineTo(26, 26);
      ctx.lineTo(-26, 26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Shoulders & Torso
    ctx.fillStyle = st.shirt;
    ctx.strokeStyle = '#3b2216';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-26, 44);
    ctx.quadraticCurveTo(-24, 20, 0, 20);
    ctx.quadraticCurveTo(24, 20, 26, 44);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Outfit accents
    if (st.accessory === 'green_vest') {
      ctx.fillStyle = st.shirtAccent;
      ctx.beginPath();
      ctx.moveTo(-24, 44);
      ctx.quadraticCurveTo(-22, 23, -8, 22);
      ctx.lineTo(-5, 44);
      ctx.closePath();
      ctx.moveTo(24, 44);
      ctx.quadraticCurveTo(22, 23, 8, 22);
      ctx.lineTo(5, 44);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (st.accessory === 'blazer') {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-8, 22);
      ctx.lineTo(0, 38);
      ctx.lineTo(8, 22);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = st.shirtAccent;
      ctx.beginPath();
      ctx.arc(0, 24, 8, 0, Math.PI);
      ctx.fill();
    }

    // Neck
    ctx.fillStyle = st.skinShade;
    roundRect(ctx, -6, 13, 12, 11, 4);
    ctx.fill();

    // Ears
    ctx.fillStyle = st.skin;
    ctx.strokeStyle = '#5c3824';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-23, -1, 5.5, 0, Math.PI * 2);
    ctx.arc(23, -1, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Earrings
    if (st.accessory === 'cyan_earrings' || st.accessory === 'gold_earrings') {
      ctx.fillStyle = st.accessory === 'cyan_earrings' ? '#4de1ff' : '#ffd54f';
      ctx.strokeStyle = '#256c7a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(-23, 5, 3.6, 0, Math.PI * 2);
      ctx.arc(23, 5, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Head
    const headGrad = ctx.createRadialGradient(-6, -12, 5, 0, -4, 30);
    headGrad.addColorStop(0, st.skin);
    headGrad.addColorStop(1, st.skinShade);
    ctx.fillStyle = headGrad;
    ctx.strokeStyle = '#5c3824';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, -4, 23, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rosy cheeks (puff slightly while chewing!)
    const cheekBoost = customer.eatTimer > 0 ? 1.25 : 1;
    ctx.fillStyle = 'rgba(255, 118, 122, 0.38)';
    ctx.beginPath();
    ctx.ellipse(-13, 4, 5.5 * cheekBoost, 3.4 * cheekBoost, 0, 0, Math.PI * 2);
    ctx.ellipse(13, 4, 5.5 * cheekBoost, 3.4 * cheekBoost, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eyes (blinking or happy closed ^ ^ while eating!)
    const blink = (Math.sin(time * 0.9 + customer.seatIndex * 2.7) > 0.97);
    const happyEyes = customer.eatTimer > 0 || customer.celebrateTimer > 0;
    ctx.strokeStyle = '#361f14';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    if (happyEyes) {
      // Cute happy arches ^ ^
      [-9, 9].forEach((ex) => {
        ctx.beginPath();
        ctx.arc(ex, -2, 5.2, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
      });
    } else if (blink) {
      [-9, 9].forEach((ex) => {
        ctx.beginPath();
        ctx.moveTo(ex - 4.5, -2);
        ctx.lineTo(ex + 4.5, -2);
        ctx.stroke();
      });
    } else {
      [-9, 9].forEach((ex) => {
        // White sclera
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(ex, -3, 5.4, 6.2, 0, 0, Math.PI * 2);
        ctx.fill();
        // Iris
        ctx.fillStyle = '#3b2418';
        ctx.beginPath();
        ctx.ellipse(ex, -2.6, 3.6, 4.4, 0, 0, Math.PI * 2);
        ctx.fill();
        // Specular shine
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex - 1.5, -4.4, 1.6, 0, Math.PI * 2);
        ctx.fill();
        // Upper lash
        ctx.strokeStyle = '#361f14';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ex, -3, 5.4, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
      });
    }

    // Eyebrows
    ctx.strokeStyle = st.hair;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-14, -11);
    ctx.quadraticCurveTo(-9, -13, -4, -11);
    ctx.moveTo(4, -11);
    ctx.quadraticCurveTo(9, -13, 14, -11);
    ctx.stroke();

    // Glasses for grandpa
    if (st.accessory === 'glasses') {
      ctx.strokeStyle = '#5c4632';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(-9, -2.5, 7, 0, Math.PI * 2);
      ctx.arc(9, -2.5, 7, 0, Math.PI * 2);
      ctx.moveTo(-2, -2.5);
      ctx.lineTo(2, -2.5);
      ctx.stroke();
    }

    // Mouth (chewing / open excited / smiling)
    if (customer.eatTimer > 0) {
      const openAmt = 2.5 + Math.abs(eatPhase) * 3.5;
      ctx.fillStyle = '#d94c5b';
      ctx.strokeStyle = '#5c2128';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 8, 5, openAmt, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (customer.celebrateTimer > 0) {
      ctx.fillStyle = '#e04f5f';
      ctx.strokeStyle = '#5c2128';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 6, 6.5, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.strokeStyle = '#7a3b2c';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 5.5, 5.5, 0.18 * Math.PI, 0.82 * Math.PI);
      ctx.stroke();
    }

    // Front hair / bangs
    ctx.fillStyle = st.hair;
    ctx.strokeStyle = '#3b2216';
    ctx.lineWidth = 2.4;
    if (st.hairType === 'boy_spiky') {
      ctx.beginPath();
      ctx.moveTo(-24, -6);
      ctx.quadraticCurveTo(-26, -28, -10, -28);
      ctx.lineTo(-4, -34);
      ctx.lineTo(4, -29);
      ctx.lineTo(14, -34);
      ctx.quadraticCurveTo(27, -26, 24, -6);
      ctx.quadraticCurveTo(14, -18, 0, -16);
      ctx.quadraticCurveTo(-14, -18, -24, -6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (st.hairType === 'cap') {
      ctx.beginPath();
      ctx.arc(0, -11, 24, Math.PI, 0);
      ctx.closePath();
      ctx.fillStyle = '#e04338';
      ctx.fill();
      ctx.stroke();
      // Backwards brim
      ctx.beginPath();
      ctx.ellipse(18, -12, 13, 4.5, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (st.hairType === 'grandpa') {
      ctx.beginPath();
      ctx.arc(-18, -14, 9, Math.PI * 0.5, Math.PI * 1.8);
      ctx.arc(18, -14, 9, Math.PI * 1.2, Math.PI * 0.5);
      ctx.fill();
      ctx.stroke();
    } else {
      // Swept parted bangs (girl_clip, woman_wavy, woman_long, bob, twin_buns)
      ctx.beginPath();
      ctx.moveTo(-25, -4);
      ctx.bezierCurveTo(-28, -28, -8, -32, 0, -28);
      ctx.bezierCurveTo(10, -32, 28, -28, 25, -4);
      ctx.quadraticCurveTo(14, -15, 2, -16);
      ctx.quadraticCurveTo(-10, -12, -25, -4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Hair highlight sheen
      ctx.strokeStyle = st.hairLight;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(-6, -18, 10, Math.PI * 1.1, Math.PI * 1.55);
      ctx.stroke();
    }

    // Cute blue hair clip for top-left girl
    if (st.accessory === 'blue_clip') {
      ctx.save();
      ctx.translate(15, -15);
      ctx.rotate(0.4);
      ctx.fillStyle = '#47b8ff';
      ctx.strokeStyle = '#1d699e';
      ctx.lineWidth = 1.6;
      roundRect(ctx, -6, -3.5, 12, 7, 3);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Chopsticks animation when eating!
    if (customer.eatTimer > 0) {
      ctx.save();
      const chopY = 12 + eatPhase * 2.5;
      ctx.strokeStyle = '#a8652e';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-24, chopY + 12);
      ctx.lineTo(-4, chopY - 2);
      ctx.moveTo(-22, chopY + 17);
      ctx.lineTo(-3, chopY + 2);
      ctx.stroke();
      // Little hand holding chopsticks
      ctx.fillStyle = st.skin;
      ctx.strokeStyle = '#5c3824';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(-18, chopY + 13, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  // Draw the adorable central female Sushi Chef & kitchen island
  function drawKitchenAndChef(ctx, rect, time, chefState) {
    const { x, y, w, h } = rect;
    ctx.save();

    // Inner kitchen floor / background
    roundRect(ctx, x, y, w, h, 14);
    ctx.save();
    ctx.clip();

    // Cool blue kitchen tiled wall
    const wallGrad = ctx.createLinearGradient(x, y, x, y + h);
    wallGrad.addColorStop(0, '#c2d7ec');
    wallGrad.addColorStop(0.55, '#9ab7d4');
    wallGrad.addColorStop(1, '#7c94ad');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(x, y, w, h);

    // Subtle wall tile lines
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1;
    for (let ty = y + 14; ty < y + h * 0.65; ty += 16) {
      ctx.beginPath();
      ctx.moveTo(x, ty);
      ctx.lineTo(x + w, ty);
      ctx.stroke();
    }

    // Refrigerated Seafood / Fish Tank behind chef
    const tankX = x + w * 0.1;
    const tankY = y + h * 0.06;
    const tankW = w * 0.8;
    const tankH = h * 0.34;
    ctx.fillStyle = '#6c859e';
    roundRect(ctx, tankX - 4, tankY - 4, tankW + 8, tankH + 14, 8);
    ctx.fill();

    // Glowing water inside tank
    const waterGrad = ctx.createLinearGradient(tankX, tankY, tankX, tankY + tankH);
    waterGrad.addColorStop(0, '#a8e4ff');
    waterGrad.addColorStop(0.5, '#59b5eb');
    waterGrad.addColorStop(1, '#3184c4');
    ctx.fillStyle = waterGrad;
    roundRect(ctx, tankX, tankY, tankW, tankH, 6);
    ctx.fill();

    // Two swimming fish inside tank
    const f1x = tankX + tankW * 0.25 + Math.sin(time * 0.9) * 14;
    const f1y = tankY + tankH * 0.45 + Math.cos(time * 1.4) * 3;
    drawMiniFish(ctx, f1x, f1y, Math.cos(time * 0.9) >= 0 ? 1 : -1, '#ff7759');
    const f2x = tankX + tankW * 0.74 + Math.cos(time * 0.75) * 16;
    const f2y = tankY + tankH * 0.62 + Math.sin(time * 1.2) * 3;
    drawMiniFish(ctx, f2x, f2y, -Math.sin(time * 0.75) >= 0 ? 1 : -1, '#ffd166');

    // Tank glass reflection streaks
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(tankX + 12, tankY + 6);
    ctx.lineTo(tankX + 6, tankY + tankH - 8);
    ctx.moveTo(tankX + tankW - 18, tankY + 6);
    ctx.lineTo(tankX + tankW - 24, tankY + tankH - 12);
    ctx.stroke();

    // Center divider in tank
    ctx.fillStyle = '#7e97b0';
    ctx.fillRect(tankX + tankW * 0.5 - 2, tankY, 4, tankH);

    // Side metallic counters
    ctx.fillStyle = '#adbdd0';
    ctx.fillRect(x, y + h * 0.43, w * 0.22, h * 0.42);
    ctx.fillRect(x + w * 0.78, y + h * 0.43, w * 0.22, h * 0.42);

    // === FEMALE SUSHI CHEF ===
    const cx = x + w * 0.5;
    const cy = y + h * 0.47;
    const chefScale = Math.min(w, h) / 145;
    drawChefCharacter(ctx, cx, cy, chefScale, time, chefState);

    // === FRONT WOODEN GLASS SUSHI DISPLAY CASE (Neta Case) ===
    const caseX = x + w * 0.08;
    const caseY = y + h * 0.74;
    const caseW = w * 0.84;
    const caseH = h * 0.23;

    // Wooden frame
    ctx.fillStyle = '#c9884c';
    ctx.strokeStyle = '#75441a';
    ctx.lineWidth = 2.2;
    roundRect(ctx, caseX, caseY, caseW, caseH, 6);
    ctx.fill();
    ctx.stroke();

    // Interior display bed
    ctx.fillStyle = '#f2e6d5';
    roundRect(ctx, caseX + 5, caseY + 4, caseW - 10, caseH - 8, 4);
    ctx.fill();

    // Neat sashimi trays inside glass display
    const trayColors = ['#e63956', '#ff7b3b', '#ff9d94', '#ffd93b'];
    const trayW = (caseW - 22) / 4;
    for (let i = 0; i < 4; i++) {
      const tx = caseX + 8 + i * (trayW + 2);
      ctx.fillStyle = '#48a846'; // green shiso garnish
      ctx.fillRect(tx + 2, caseY + 8, trayW - 4, caseH - 15);
      ctx.fillStyle = trayColors[i];
      for (let r = 0; r < 2; r++) {
        roundRect(ctx, tx + 3 + r * (trayW * 0.42), caseY + 7 + r * 3, trayW * 0.44, caseH - 16, 3);
        ctx.fill();
      }
    }

    // Glass sheen over display case
    ctx.fillStyle = 'rgba(220, 244, 255, 0.34)';
    roundRect(ctx, caseX + 4, caseY + 3, caseW - 8, caseH * 0.48, 3);
    ctx.fill();

    // Wooden inner border shadow
    ctx.strokeStyle = 'rgba(55, 34, 18, 0.28)';
    ctx.lineWidth = 5;
    roundRect(ctx, x, y, w, h, 14);
    ctx.stroke();

    ctx.restore();
    ctx.restore();
  }

  function drawMiniFish(ctx, x, y, dir, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir, 1);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(0, 0, 8, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-7, 0);
    ctx.lineTo(-12, -4);
    ctx.lineTo(-12, 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(4, -1, 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawChefCharacter(ctx, x, y, scale, time, chefState) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    const isBusy = chefState.busyTimer > 0;
    const bob = isBusy ? Math.sin(time * 28) * 2.2 : Math.sin(time * 3) * 1.5;
    const lean = isBusy ? 3.5 : 0;
    ctx.translate(0, bob + lean);

    // Back wavy auburn hair
    ctx.fillStyle = '#b5602d';
    ctx.strokeStyle = '#52250e';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-25, -18);
    ctx.bezierCurveTo(-38, -6, -34, 18, -22, 20);
    ctx.lineTo(22, 20);
    ctx.bezierCurveTo(34, 18, 38, -6, 25, -18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // White chef coat torso
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#4f3a2e';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-24, 48);
    ctx.quadraticCurveTo(-23, 18, 0, 17);
    ctx.quadraticCurveTo(23, 18, 24, 48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Double-breasted buttons
    ctx.fillStyle = '#47362b';
    [[-6, 29], [6, 29], [-6, 39], [6, 39]].forEach(([bx, by]) => {
      ctx.beginPath();
      ctx.arc(bx, by, 2.2, 0, Math.PI * 2);
      ctx.fill();
    });

    // Red neckerchief scarf
    ctx.fillStyle = '#e63b2e';
    ctx.strokeStyle = '#7d1b14';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-12, 17);
    ctx.quadraticCurveTo(0, 25, 12, 17);
    ctx.lineTo(10, 24);
    ctx.quadraticCurveTo(0, 31, -10, 24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Scarf knot tails
    ctx.beginPath();
    ctx.moveTo(-2, 25);
    ctx.lineTo(-9, 34);
    ctx.lineTo(-1, 31);
    ctx.lineTo(7, 34);
    ctx.lineTo(2, 25);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // White Chef Bandana / Cap behind top of head
    ctx.fillStyle = '#fcfaf5';
    ctx.strokeStyle = '#6b5546';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, -18, 25, Math.PI * 0.95, Math.PI * 2.05);
    ctx.quadraticCurveTo(28, -22, 22, -12);
    ctx.lineTo(-22, -12);
    ctx.quadraticCurveTo(-28, -22, -25, -18);
    ctx.fill();
    ctx.stroke();

    // Face
    const fg = ctx.createRadialGradient(-5, -12, 4, 0, -5, 25);
    fg.addColorStop(0, '#ffe4cf');
    fg.addColorStop(1, '#f2bfa0');
    ctx.fillStyle = fg;
    ctx.strokeStyle = '#5c341f';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, -6, 21, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rosy cheeks
    ctx.fillStyle = 'rgba(255, 110, 120, 0.36)';
    ctx.beginPath();
    ctx.ellipse(-12, 1, 4.8, 3, 0, 0, Math.PI * 2);
    ctx.ellipse(12, 1, 4.8, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    const blink = Math.sin(time * 1.15) > 0.99;
    if (blink) {
      ctx.strokeStyle = '#3b2114';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-13, -5);
      ctx.lineTo(-5, -5);
      ctx.moveTo(5, -5);
      ctx.lineTo(13, -5);
      ctx.stroke();
    } else {
      [-9, 9].forEach((ex) => {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(ex, -6, 5.2, 5.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#472613';
        ctx.beginPath();
        ctx.ellipse(ex, -5.5, 3.4, 4.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex - 1.4, -7.2, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#3b2114';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ex, -6, 5.2, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
      });
    }

    // Happy smile
    ctx.fillStyle = '#e65564';
    ctx.strokeStyle = '#632229';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.arc(0, 3, 5.8, 0.08 * Math.PI, 0.92 * Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Front parted wavy bangs
    ctx.fillStyle = '#c46b35';
    ctx.strokeStyle = '#52250e';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-22, -6);
    ctx.bezierCurveTo(-24, -26, -6, -30, 0, -24);
    ctx.bezierCurveTo(6, -30, 24, -26, 22, -6);
    ctx.quadraticCurveTo(14, -17, 2, -16);
    ctx.quadraticCurveTo(0, -10, -2, -16);
    ctx.quadraticCurveTo(-14, -17, -22, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Hair highlight
    ctx.strokeStyle = '#e8955d';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-8, -19, 8, Math.PI * 1.15, Math.PI * 1.65);
    ctx.stroke();

    // Arms & Two Chef Knives (playfully crossed when idle, chopping when busy!)
    const knifeSwing = isBusy ? Math.sin(time * 32) * 0.42 : Math.sin(time * 3.2) * 0.14;
    // Left knife
    ctx.save();
    ctx.translate(-14, 34);
    ctx.rotate(-0.65 + knifeSwing);
    drawChefKnife(ctx);
    ctx.restore();
    // Right knife
    ctx.save();
    ctx.translate(14, 34);
    ctx.scale(-1, 1);
    ctx.rotate(-0.65 - knifeSwing);
    drawChefKnife(ctx);
    ctx.restore();

    // Cute hands
    ctx.fillStyle = '#ffe0c8';
    ctx.strokeStyle = '#5c341f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-13, 35 + (isBusy ? Math.sin(time * 32) * 3 : 0), 5.5, 0, Math.PI * 2);
    ctx.arc(13, 35 - (isBusy ? Math.sin(time * 32) * 3 : 0), 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  function drawChefKnife(ctx) {
    // Handle
    ctx.fillStyle = '#b82d25';
    ctx.strokeStyle = '#4f120e';
    ctx.lineWidth = 1.6;
    roundRect(ctx, -4, 0, 8, 12, 3);
    ctx.fill();
    ctx.stroke();
    // Gleaming blade
    const bg = ctx.createLinearGradient(-4, -22, 5, -4);
    bg.addColorStop(0, '#ffffff');
    bg.addColorStop(0.5, '#d5e4f0');
    bg.addColorStop(1, '#98afc2');
    ctx.fillStyle = bg;
    ctx.strokeStyle = '#506475';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-3.5, 0);
    ctx.lineTo(-4.5, -21);
    ctx.quadraticCurveTo(0, -27, 4.5, -18);
    ctx.lineTo(3.5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Draw pink cherry blossom bonsai decoration on left/right counters
  function drawSakuraPlant(ctx, x, y, scale, time, flip = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale * flip, scale);

    // Ceramic pot
    ctx.fillStyle = '#c4814b';
    ctx.strokeStyle = '#6e401d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-14, 14);
    ctx.lineTo(14, 14);
    ctx.lineTo(10, 28);
    ctx.lineTo(-10, 28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Branch
    ctx.strokeStyle = '#5e3922';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.quadraticCurveTo(-4, 2, 4, -8);
    ctx.moveTo(0, 6);
    ctx.lineTo(-10, -2);
    ctx.stroke();

    // Swaying blossom clusters
    const sway = Math.sin(time * 1.8 + flip) * 1.6;
    const blossoms = [
      [-10 + sway, -6, 10],
      [6 + sway, -12, 11],
      [-2 + sway, -16, 9],
      [12 + sway, -2, 8],
      [-12 + sway, 4, 8]
    ];
    blossoms.forEach(([bx, by, r], i) => {
      ctx.fillStyle = i % 2 === 0 ? '#ffb7d2' : '#ffd4e5';
      ctx.strokeStyle = '#d9739a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff5f9';
      ctx.beginPath();
      ctx.arc(bx - 2, by - 2, r * 0.35, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.restore();
  }

  // Draw customer speech bubble with desired sushi icon & remaining number
  function drawOrderBubble(ctx, x, y, sushiType, count, tailDirX, tailDirY, popScale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(popScale, popScale);

    const r = 24;
    // Soft drop shadow
    ctx.fillStyle = 'rgba(46, 25, 10, 0.22)';
    ctx.beginPath();
    ctx.arc(0, 3, r + 1, 0, Math.PI * 2);
    ctx.fill();

    // Speech tail pointing toward customer
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#c4a889';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(tailDirX * 8 - tailDirY * 7, tailDirY * 8 + tailDirX * 7);
    ctx.lineTo(tailDirX * (r + 9), tailDirY * (r + 9));
    ctx.lineTo(tailDirX * 8 + tailDirY * 7, tailDirY * 8 - tailDirX * 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Main circular bubble
    const bg = ctx.createRadialGradient(-6, -8, 4, 0, 0, r);
    bg.addColorStop(0, '#ffffff');
    bg.addColorStop(1, '#f4efe7');
    ctx.fillStyle = bg;
    ctx.strokeStyle = '#c4a889';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cover inner tail seam cleanly
    ctx.fillStyle = '#faf7f2';
    ctx.beginPath();
    ctx.arc(0, 0, r - 2, 0, Math.PI * 2);
    ctx.fill();

    // Sushi icon inside bubble (shifted slightly up-left so count badge never overlaps!)
    const sp = getSushiSprite(sushiType, 'finished', 96);
    ctx.drawImage(sp, -20, -21, 35, 35);

    // Bold outlined count badge at bottom-right of bubble (matching video!)
    ctx.font = '900 17px "Fredoka", "Nunito", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const nx = 14;
    const ny = 13;
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = '#472a17';
    ctx.lineJoin = 'round';
    ctx.strokeText(String(count), nx, ny);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(String(count), nx, ny);

    ctx.restore();
  }

  global.SushiArt = {
    SUSHI_TYPES,
    SUSHI_META,
    CUSTOMER_STYLES,
    roundRect,
    getSushiSprite,
    drawCustomer,
    drawKitchenAndChef,
    drawSakuraPlant,
    drawOrderBubble
  };
})(window);
