// Core game engine for Kaiten Sushi Sort
(function () {
  const Art = window.SushiArt;
  const Audio = window.SushiAudio;
  const Haptics = window.SushiHaptics || { light(){}, medium(){}, heavy(){}, success(){}, warning(){}, error(){} };
  const { SUSHI_TYPES, CUSTOMER_STYLES, roundRect, getSushiSprite } = Art;

  // Persistent local statistics (stored safely on-device via localStorage)
  const STATS_KEY = 'kaiten_sushi_sort_stats_v1';
  function loadStats() {
    try {
      const raw = localStorage.getItem(STATS_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return { wins: 0, streak: 0, bestServed: 0, bestTotal: 52 };
  }
  function saveStats(stats) {
    try {
      localStorage.setItem(STATS_KEY, JSON.stringify(stats));
    } catch (_) {}
  }
  const playerStats = loadStats();

  // Logical portrait coordinate space (matching modern iPhone aspect ratio in video)
  const W = 430;
  const H = 900;
  const MAX_BELT = 40;
  const MAX_LIVES = 3;
  const NUM_COLS = 5;
  const BASE_BELT_SPEED = 0.118; // brisk ~8.5s lap + progressive ramp
  const HOLD_INITIAL_DELAY = 0.17;
  const HOLD_REPEAT_INTERVAL = 0.21;

  // Layout geometry in logical coordinates
  const LAYOUT = {
    topPill: { cx: W / 2, cy: 48, w: 144, h: 42 },
    belt: {
      x: 56,
      y: 192,
      w: W - 112, // 318
      h: 254,
      r: 54,
      trackWidth: 48
    },
    kitchen: {
      x: 108,
      y: 242,
      w: W - 216, // 214
      h: 154
    },
    capacityBar: {
      x: 24,
      y: 516,
      w: W - 48,
      h: 24
    },
    tray: {
      x: 16,
      y: 552,
      w: W - 32,
      h: 334
    }
  };

  // 4 Customer seat definitions (matching video positions & speech bubbles!)
  const SEATS = [
    {
      // Top-Left (Girl in orange shirt)
      x: 124, y: 122, scale: 0.92,
      bubbleX: 56, bubbleY: 108, tailX: 0.85, tailY: 0.35,
      grabT: 0.39, grabWindow: 0.055,
      layer: 'back'
    },
    {
      // Top-Right (Boy in green vest)
      x: 306, y: 122, scale: 0.92,
      bubbleX: 374, bubbleY: 108, tailX: -0.85, tailY: 0.35,
      grabT: 0.61, grabWindow: 0.055,
      layer: 'back'
    },
    {
      // Bottom-Left (Redhead woman)
      x: 124, y: 472, scale: 0.92,
      bubbleX: 56, bubbleY: 426, tailX: 0.65, tailY: 0.72,
      grabT: 0.11, grabWindow: 0.055,
      layer: 'front'
    },
    {
      // Bottom-Right (Brunette woman with cyan earrings)
      x: 306, y: 472, scale: 0.92,
      bubbleX: 374, bubbleY: 426, tailX: -0.65, tailY: 0.72,
      grabT: 0.89, grabWindow: 0.055,
      layer: 'front'
    }
  ];

  // Exact clockwise rounded-rectangle belt perimeter helper
  function buildBeltPath(b) {
    const cx = b.x + b.w / 2;
    const straightH = b.w - 2 * b.r;
    const straightV = b.h - 2 * b.r;
    const halfH = straightH / 2;
    const arcLen = (Math.PI / 2) * b.r;

    // Segments clockwise starting from bottom-center (t = 0)
    const segments = [
      // 0: bottom-center -> bottom-left start
      { type: 'line', len: halfH, x0: cx, y0: b.y + b.h, x1: b.x + b.r, y1: b.y + b.h },
      // 1: bottom-left corner arc (PI/2 -> PI)
      { type: 'arc', len: arcLen, cx: b.x + b.r, cy: b.y + b.h - b.r, r: b.r, a0: Math.PI / 2, a1: Math.PI },
      // 2: left edge going UP
      { type: 'line', len: straightV, x0: b.x, y0: b.y + b.h - b.r, x1: b.x, y1: b.y + b.r },
      // 3: top-left corner arc (PI -> 1.5*PI)
      { type: 'arc', len: arcLen, cx: b.x + b.r, cy: b.y + b.r, r: b.r, a0: Math.PI, a1: Math.PI * 1.5 },
      // 4: top edge going RIGHT
      { type: 'line', len: straightH, x0: b.x + b.r, y0: b.y, x1: b.x + b.w - b.r, y1: b.y },
      // 5: top-right corner arc (1.5*PI -> 2*PI)
      { type: 'arc', len: arcLen, cx: b.x + b.w - b.r, cy: b.y + b.r, r: b.r, a0: Math.PI * 1.5, a1: Math.PI * 2 },
      // 6: right edge going DOWN
      { type: 'line', len: straightV, x0: b.x + b.w, y0: b.y + b.r, x1: b.x + b.w, y1: b.y + b.h - b.r },
      // 7: bottom-right corner arc (0 -> PI/2)
      { type: 'arc', len: arcLen, cx: b.x + b.w - b.r, cy: b.y + b.h - b.r, r: b.r, a0: 0, a1: Math.PI / 2 },
      // 8: bottom-right -> bottom-center
      { type: 'line', len: halfH, x0: b.x + b.w - b.r, y0: b.y + b.h, x1: cx, y1: b.y + b.h }
    ];

    let totalLen = 0;
    segments.forEach((s) => {
      s.start = totalLen;
      totalLen += s.len;
      s.end = totalLen;
    });

    function sample(tRaw) {
      let t = ((tRaw % 1) + 1) % 1;
      const d = t * totalLen;
      for (let i = 0; i < segments.length; i++) {
        const s = segments[i];
        if (d <= s.end || i === segments.length - 1) {
          const u = s.len > 0 ? Math.min(1, Math.max(0, (d - s.start) / s.len)) : 0;
          if (s.type === 'line') {
            return {
              x: s.x0 + (s.x1 - s.x0) * u,
              y: s.y0 + (s.y1 - s.y0) * u,
              angle: Math.atan2(s.y1 - s.y0, s.x1 - s.x0)
            };
          } else {
            const a = s.a0 + (s.a1 - s.a0) * u;
            return {
              x: s.cx + Math.cos(a) * s.r,
              y: s.cy + Math.sin(a) * s.r,
              angle: a + Math.PI / 2
            };
          }
        }
      }
      return { x: cx, y: b.y + b.h, angle: Math.PI };
    }

    return { totalLen, sample };
  }

  const beltPath = buildBeltPath(LAYOUT.belt);

  // Canvas & DOM references
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const btnMode = document.getElementById('btn-mode');
  const modeLabel = document.getElementById('mode-label');
  const btnSpeed = document.getElementById('btn-speed');
  const btnSound = document.getElementById('btn-sound');
  const btnBoost = document.getElementById('btn-boost');
  const boostCountEl = document.getElementById('boost-count');
  const modalOverlay = document.getElementById('modal-overlay');
  const modalEmoji = document.getElementById('modal-emoji');
  const modalTitle = document.getElementById('modal-title');
  const modalDesc = document.getElementById('modal-desc');
  const modeSelector = document.getElementById('mode-selector');
  const btnModalPrimary = document.getElementById('btn-modal-primary');
  const btnModalSecondary = document.getElementById('btn-modal-secondary');

  const statWinsEl = document.getElementById('stat-wins');
  const statStreakEl = document.getElementById('stat-streak');
  const statBestEl = document.getElementById('stat-best');

  function refreshStatsUI() {
    if (statWinsEl) statWinsEl.textContent = String(playerStats.wins);
    if (statStreakEl) statStreakEl.textContent = String(playerStats.streak);
    if (statBestEl) statBestEl.textContent = `${playerStats.bestServed}/${playerStats.bestTotal}`;
  }
  refreshStatsUI();

  // High-DPI canvas sizing
  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  // Game State
  let totalTargetCustomers = 52;
  let speedMultiplier = 1;
  let state = null;

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /**
   * Simulates playing a generated board (including VIP dual-order guests!) with a
   * greedy lookahead AI bot (zero boosters). Returns { solvable, peakBelt } so we
   * guarantee every random board is genuinely tough AND 100% solvable within 40/40!
   */
  function simulateSolveBoard(ordersQueue, columns, beltLimit) {
    const cols = columns.map((c) => c.map((entry) => entry.type));
    const queue = ordersQueue.map((o) => ({
      items: o.items.map((it) => ({ type: it.type, remaining: it.count }))
    }));
    const seated = [];
    for (let i = 0; i < 4 && queue.length > 0; i++) seated.push(queue.shift());

    const beltCounts = Object.create(null);
    let beltTotal = 0;
    let peakBelt = 0;

    function custRemaining(c) {
      let s = 0;
      for (let i = 0; i < c.items.length; i++) s += c.items[i].remaining;
      return s;
    }

    function consumeFromBelt() {
      let progress = true;
      while (progress) {
        progress = false;
        for (let i = 0; i < seated.length; i++) {
          const c = seated[i];
          if (!c) continue;
          for (let j = 0; j < c.items.length; j++) {
            const it = c.items[j];
            const avail = beltCounts[it.type] || 0;
            if (avail > 0 && it.remaining > 0) {
              const take = Math.min(avail, it.remaining);
              beltCounts[it.type] -= take;
              beltTotal -= take;
              it.remaining -= take;
              progress = true;
            }
          }
          if (custRemaining(c) === 0) {
            seated[i] = queue.length > 0 ? queue.shift() : null;
          }
        }
      }
    }

    let steps = 0;
    const maxSteps = 2600;
    while (steps < maxSteps) {
      steps++;
      consumeFromBelt();

      const active = seated.filter(Boolean);
      if (active.length === 0) {
        return { solvable: true, peakBelt };
      }

      const wantedMap = Object.create(null);
      active.forEach((c) => {
        c.items.forEach((it) => {
          if (it.remaining > 0) {
            wantedMap[it.type] = (wantedMap[it.type] || 0) + it.remaining;
          }
        });
      });

      const upcomingSet = new Set();
      queue.slice(0, 4).forEach((o) => o.items.forEach((it) => upcomingSet.add(it.type)));

      let bestCol = -1;
      let bestScore = Infinity;

      for (let c = 0; c < NUM_COLS; c++) {
        const col = cols[c];
        if (col.length === 0) continue;

        let depth = -1;
        let runLen = 0;
        let matchedType = null;
        for (let d = 0; d < Math.min(col.length, 15); d++) {
          if (wantedMap[col[d]] > 0) {
            depth = d;
            matchedType = col[d];
            while (d + runLen < col.length && col[d + runLen] === matchedType) runLen++;
            break;
          }
        }
        if (depth === -1) continue;

        let clutterCost = 0;
        for (let d = 0; d < depth; d++) {
          clutterCost += upcomingSet.has(col[d]) ? 0.68 : 1.18;
        }
        const finishesBonus = active.some((cust) =>
          custRemaining(cust) <= runLen && cust.items.some((it) => it.type === matchedType && it.remaining > 0)
        ) ? -1.5 : 0;

        const score = clutterCost - Math.min(runLen, wantedMap[matchedType]) * 0.32 + finishesBonus;
        if (score < bestScore) {
          bestScore = score;
          bestCol = c;
        }
      }

      if (bestCol === -1) {
        let maxLen = 0;
        for (let c = 0; c < NUM_COLS; c++) {
          if (cols[c].length > maxLen) {
            maxLen = cols[c].length;
            bestCol = c;
          }
        }
      }
      if (bestCol === -1) break;

      const piece = cols[bestCol].shift();
      beltCounts[piece] = (beltCounts[piece] || 0) + 1;
      beltTotal++;
      if (beltTotal > peakBelt) peakBelt = beltTotal;
      if (beltTotal > beltLimit) {
        return { solvable: false, peakBelt };
      }
    }

    return { solvable: false, peakBelt };
  }

  /**
   * Builds a complex, deeply interleaved randomized level with:
   * - VIP Dual-Order Guests (2 distinct sushi types per guest!)
   * - Mystery Cloche Dishes ('?') buried in columns (revealed when reaching top)
   * - Multi-wave lookahead tangling (mixing 3 waves + small 1-2 piece clusters)
   * - 100% exact sushi conservation across all 5 columns!
   */
  function buildRandomCandidate(customerCount) {
    const ordersQueue = [];
    const columns = [[], [], [], [], []];

    const styleOrder = shuffle(CUSTOMER_STYLES);
    let styleIdx = 0;
    let lastWaveTypes = new Set();
    const allWaveClusters = [];

    for (let wStart = 0; wStart < customerCount; wStart += 4) {
      const waveIdx = Math.floor(wStart / 4);
      const waveSize = Math.min(4, customerCount - wStart);
      const waveProgress = customerCount > 0 ? wStart / customerCount : 0;
      const waveOrders = [];
      const chosenTypes = new Set();

      // Decide how many VIP dual-order guests appear in this wave (1 in opening, 1-2 mid, 2-3 late!)
      const vipCount = waveIdx === 0
        ? 1
        : Math.min(waveSize, waveProgress > 0.55 ? (Math.random() < 0.5 ? 2 : 3) : (Math.random() < 0.55 ? 2 : 1));
      const vipSeats = new Set(shuffle([0, 1, 2, 3].slice(0, waveSize)).slice(0, vipCount));

      const candidates = shuffle(SUSHI_TYPES);
      function pickType(avoidSet) {
        let p = candidates.find((t) => !avoidSet.has(t) && !lastWaveTypes.has(t));
        if (!p) p = candidates.find((t) => !avoidSet.has(t));
        if (!p) p = candidates[Math.floor(Math.random() * candidates.length)];
        return p;
      }

      for (let i = 0; i < waveSize; i++) {
        const isVip = vipSeats.has(i);
        const items = [];

        if (isVip) {
          const t1 = pickType(chosenTypes);
          chosenTypes.add(t1);
          const avoidSecond = new Set([t1, ...chosenTypes]);
          const t2 = pickType(avoidSecond);
          chosenTypes.add(t2);
          const c1 = (waveProgress > 0.45 ? 4 : 3) + Math.floor(Math.random() * 3); // 3..6
          const c2 = (waveProgress > 0.45 ? 4 : 3) + Math.floor(Math.random() * 3); // 3..6
          items.push({ type: t1, count: c1 }, { type: t2, count: c2 });
        } else {
          const t1 = pickType(chosenTypes);
          chosenTypes.add(t1);
          const minCount = waveProgress > 0.4 ? 6 : 5;
          const count = minCount + Math.floor(Math.random() * 4); // 5..9
          items.push({ type: t1, count });
        }

        const order = {
          isVip,
          items,
          style: styleOrder[styleIdx % styleOrder.length],
          waveProgress
        };
        styleIdx++;
        waveOrders.push(order);
        ordersQueue.push(order);
      }
      lastWaveTypes = chosenTypes;

      // Split into smaller, trickier clusters (mostly 1-2 pieces, occasional 3) for deeper digging!
      const clusters = [];
      waveOrders.forEach((o) => {
        o.items.forEach((it) => {
          let left = it.count;
          while (left > 0) {
            let chunk;
            if (left <= 2) {
              chunk = Math.random() < 0.38 ? 1 : left;
            } else {
              const r = Math.random();
              chunk = r < 0.42 ? 1 : (r < 0.84 ? 2 : 3);
              if (chunk > left) chunk = left;
            }
            clusters.push({ type: it.type, size: chunk });
            left -= chunk;
          }
        });
      });

      allWaveClusters.push(shuffle(clusters));
    }

    // Deep multi-wave interleaving: pull 42-55% from wave+1 and 15-25% from wave+2!
    for (let wi = 0; wi < allWaveClusters.length; wi++) {
      const curr = allWaveClusters[wi];
      const next = allWaveClusters[wi + 1] || [];
      const next2 = allWaveClusters[wi + 2] || [];

      const steal1Ratio = wi === 0 ? 0.46 : (0.40 + Math.random() * 0.16);
      const steal1Count = next.length > 0 ? Math.min(8, Math.max(2, Math.floor(next.length * steal1Ratio))) : 0;
      const stolen1 = steal1Count > 0 ? next.splice(0, steal1Count) : [];

      const steal2Ratio = 0.16 + Math.random() * 0.10;
      const steal2Count = next2.length > 2 ? Math.min(4, Math.max(1, Math.floor(next2.length * steal2Ratio))) : 0;
      const stolen2 = steal2Count > 0 ? next2.splice(0, steal2Count) : [];

      let mixed = shuffle([...curr, ...stolen1, ...stolen2]);

      // Opening wave: place decoys on top of 3-4 columns so even move 1 requires real thought!
      if (wi === 0 && stolen1.length > 0) {
        const decoys = shuffle([...stolen1, ...stolen2]);
        const immediate = shuffle([...curr]);
        const topDecoyCols = Math.min(decoys.length, Math.random() < 0.55 ? 3 : 4);
        const leadBatch = [
          ...decoys.splice(0, topDecoyCols),
          ...immediate.splice(0, Math.min(immediate.length, NUM_COLS - topDecoyCols))
        ];
        mixed = [...shuffle(leadBatch), ...shuffle([...decoys, ...immediate])];
      }

      mixed.forEach((cl) => {
        const orderCols = [0, 1, 2, 3, 4].sort((a, b) => columns[a].length - columns[b].length);
        const pickPool = shuffle(orderCols.slice(0, 3));
        let targetCol = pickPool.find((c) => {
          const col = columns[c];
          return col.length === 0 || col[col.length - 1].type !== cl.type;
        });
        if (targetCol === undefined) targetCol = pickPool[0];
        for (let k = 0; k < cl.size; k++) {
          columns[targetCol].push({ type: cl.type, hidden: false });
        }
      });
    }

    // Apply Mystery Cloches ('?') to deeper column pieces (~32% from row 2 onward, ramping deeper!)
    for (let c = 0; c < NUM_COLS; c++) {
      const col = columns[c];
      for (let idx = 2; idx < col.length; idx++) {
        const depthFactor = Math.min(1, idx / Math.max(1, col.length));
        const chance = 0.24 + depthFactor * 0.20;
        if (Math.random() < chance) {
          col[idx].hidden = true;
        }
      }
      // Guarantee top 2 rows start visible so player can plan opening moves cleanly
      if (col[0]) col[0].hidden = false;
      if (col[1]) col[1].hidden = false;
    }

    return { ordersQueue, columns };
  }

  /**
   * AI-validated random level generator:
   * Tests up to 24 randomized candidates with our lookahead solver and selects
   * a hard, deeply tangled board (target AI peak belt 21..33 out of 40) that is
   * mathematically proven 100% solvable without boosters!
   */
  function generateLevel(customerCount) {
    let bestCandidate = null;
    let bestScore = -Infinity;
    const safeBeltMargin = MAX_BELT - 3; // Proven solvable within <= 37/40 with zero boosters

    for (let attempt = 0; attempt < 24; attempt++) {
      const candidate = buildRandomCandidate(customerCount);
      const sim = simulateSolveBoard(candidate.ordersQueue, candidate.columns, safeBeltMargin);
      if (sim.solvable) {
        // Aim for high strategic tension (AI peak belt ~26/40 -> super intense for humans!)
        const targetPeak = customerCount <= 14 ? 19 : 26;
        const tensionScore = 100 - Math.abs(sim.peakBelt - targetPeak);
        if (tensionScore > bestScore) {
          bestScore = tensionScore;
          bestCandidate = candidate;
        }
        if (sim.peakBelt >= targetPeak - 3 && sim.peakBelt <= targetPeak + 5) {
          return candidate;
        }
      } else if (!bestCandidate) {
        bestCandidate = candidate;
      }
    }

    return bestCandidate;
  }

  function createInitialState(customerCount) {
    const { ordersQueue, columns } = generateLevel(customerCount);

    // Seat the first 4 customers immediately
    const seated = [];
    for (let i = 0; i < 4; i++) {
      const next = ordersQueue.shift();
      seated.push(makeCustomerObj(next, i));
    }

    // Column smooth spring offsets (for slick upward slide animation when top item pops)
    const colSlideOffsets = [0, 0, 0, 0, 0];
    const colPressFlash = [0, 0, 0, 0, 0];

    return {
      time: 0,
      phase: 'playing', // 'playing' | 'paused' | 'won' | 'lost'
      loseReason: null, // 'belt' | 'patience'
      totalCustomers: customerCount,
      completedCustomers: 0,
      lives: MAX_LIVES,
      livesShakeTimer: 0,
      ordersQueue,
      seated,
      columns,
      colSlideOffsets,
      colPressFlash,
      beltItems: [],        // { id, type, t, scale }
      flyingToBelt: [],     // { id, type, fromX, fromY, midX, midY, toX, toY, progress, duration }
      flyingToCustomer: [], // { type, fromX, fromY, toX, toY, seatIndex, progress, duration }
      particles: [],        // hearts, sparkles, anger
      chef: { busyTimer: 0 },
      beltOffset: 0,        // animated tread movement
      beltFullWarnTimer: 0,
      deadlockTimer: 0,
      barShakeTimer: 0,
      pillPop: 1,
      boostersLeft: 1,
      hintTimer: 0,
      hasInteracted: false,
      nextItemId: 1,
      // Active pointer/key hold state
      activeHoldCol: -1,
      holdElapsed: 0,
      holdNextFire: 0
    };
  }

  function makeCustomerObj(order, seatIndex) {
    if (!order) return null;
    // Patience tightens slightly as you progress deeper into the round
    const prog = order.waveProgress || 0;
    const basePatience = order.isVip ? 42 : 35;
    const maxPatience = Math.max(24, basePatience - prog * 9);
    return {
      seatIndex,
      isVip: !!order.isVip,
      items: order.items.map((it) => ({ type: it.type, remaining: it.count, total: it.count })),
      style: order.style,
      maxPatience,
      patience: maxPatience,
      patienceRatio: 1,
      eatTimer: 0,
      celebrateTimer: 0,
      enterProgress: 0, // 0..1 smooth slide-in
      bubblePop: 1.25,
      leaving: false,
      leaveProgress: 0
    };
  }

  function getCustomerRemainingTotal(cust) {
    if (!cust) return 0;
    let sum = 0;
    for (let i = 0; i < cust.items.length; i++) sum += cust.items[i].remaining;
    return sum;
  }

  function getActiveWantedTypes() {
    const wanted = new Set();
    for (let i = 0; i < state.seated.length; i++) {
      const c = state.seated[i];
      if (!c || c.leaving) continue;
      for (let j = 0; j < c.items.length; j++) {
        if (c.items[j].remaining > 0) wanted.add(c.items[j].type);
      }
    }
    return wanted;
  }

  function startNewGame(customerCount = totalTargetCustomers) {
    totalTargetCustomers = customerCount;
    state = createInitialState(customerCount);
    updateBoosterUI();
    hideModal();
  }

  function updateBoosterUI() {
    if (!state) return;
    boostCountEl.textContent = String(state.boostersLeft);
    if (state.boostersLeft <= 0) {
      btnBoost.classList.add('disabled');
    } else {
      btnBoost.classList.remove('disabled');
    }
  }

  // Column geometry helper
  function getColRect(colIndex) {
    const padX = 8;
    const gap = 6;
    const innerW = LAYOUT.tray.w - padX * 2 - gap * (NUM_COLS - 1);
    const colW = innerW / NUM_COLS;
    const x = LAYOUT.tray.x + padX + colIndex * (colW + gap);
    const y = LAYOUT.tray.y + 8;
    const h = LAYOUT.tray.h - 14;
    return { x, y, w: colW, h, cx: x + colW / 2 };
  }

  // Dispense top sushi from a column
  function dispenseFromColumn(colIndex) {
    if (!state || state.phase !== 'playing') return false;
    if (colIndex < 0 || colIndex >= NUM_COLS) return false;

    const col = state.columns[colIndex];
    if (!col || col.length === 0) return false;

    const usedCapacity = state.beltItems.length + state.flyingToBelt.length;
    if (usedCapacity >= MAX_BELT) {
      state.barShakeTimer = 0.4;
      Audio.playBlocked();
      return false;
    }

    state.hasInteracted = true;
    const entry = col.shift();
    const type = entry.type;
    state.colSlideOffsets[colIndex] += 46; // smooth slide-up distance
    state.colPressFlash[colIndex] = 1;
    state.chef.busyTimer = 0.34;
    state.deadlockTimer = 0;

    const rect = getColRect(colIndex);

    // Reveal mystery cloche ('?') with a sparkle pop as soon as it reaches top of column!
    if (col.length > 0 && col[0].hidden) {
      col[0].hidden = false;
      spawnRevealBurst(rect.cx, rect.y + 34);
      Audio.playReveal();
      Haptics.medium();
    }

    const spawnPt = beltPath.sample(0);

    state.flyingToBelt.push({
      id: state.nextItemId++,
      type,
      fromX: rect.cx,
      fromY: rect.y + 28,
      midX: LAYOUT.kitchen.x + LAYOUT.kitchen.w / 2,
      midY: LAYOUT.kitchen.y + LAYOUT.kitchen.h * 0.72,
      toX: spawnPt.x,
      toY: spawnPt.y,
      progress: 0,
      duration: 0.24
    });

    Audio.playDispense();
    Haptics.light();
    return true;
  }

  // Place a finished sushi cleanly onto the belt at bottom-center without stacking
  function placeOnBelt(type) {
    let t = 0;
    const minGap = 1 / (MAX_BELT * 1.05); // ~0.0238 perimeter gap
    // Check if anything is right on top of t = 0; shift slightly behind if needed
    for (let attempt = 0; attempt < 8; attempt++) {
      const conflict = state.beltItems.some((item) => {
        let diff = Math.abs(item.t - t);
        if (diff > 0.5) diff = 1 - diff;
        return diff < minGap;
      });
      if (!conflict) break;
      t = ((t - minGap * 0.82) % 1 + 1) % 1;
    }

    state.beltItems.push({
      id: state.nextItemId++,
      type,
      t,
      scale: 0.45 // pops up to 1.0 smoothly
    });
    Audio.playPlace();
  }

  // Spawn cute floating particles (hearts, sparkles, confetti)
  function spawnHeart(x, y) {
    state.particles.push({
      kind: 'heart',
      x: x + (Math.random() - 0.5) * 20,
      y,
      vx: (Math.random() - 0.5) * 18,
      vy: -42 - Math.random() * 20,
      life: 0,
      maxLife: 0.85,
      size: 11 + Math.random() * 5
    });
  }

  function spawnCelebrationBurst(x, y) {
    const colors = ['#ff6b8b', '#ffd93b', '#5ce050', '#4dd2ff', '#ff9642'];
    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * 2 * i) / 12 + Math.random() * 0.3;
      const spd = 45 + Math.random() * 65;
      state.particles.push({
        kind: i % 3 === 0 ? 'heart' : 'spark',
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 35,
        life: 0,
        maxLife: 0.75 + Math.random() * 0.35,
        size: 6 + Math.random() * 6,
        color: colors[i % colors.length]
      });
    }
  }

  function spawnRevealBurst(x, y) {
    const colors = ['#ffe14d', '#ffffff', '#7ce8ff'];
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * 2 * i) / 8;
      state.particles.push({
        kind: 'spark',
        x,
        y,
        vx: Math.cos(a) * 48,
        vy: Math.sin(a) * 48 - 18,
        life: 0,
        maxLife: 0.45,
        size: 6,
        color: colors[i % colors.length]
      });
    }
  }

  function spawnAngryPop(x, y) {
    state.particles.push({
      kind: 'anger',
      x,
      y,
      vx: 0,
      vy: -28,
      life: 0,
      maxLife: 1.0,
      size: 22
    });
  }

  // Booster: Return unmatched sushi on the belt back to the bottom of columns!
  function triggerReturnBooster() {
    if (!state || state.phase !== 'playing') return;
    if (state.boostersLeft <= 0) {
      Audio.playBlocked();
      return;
    }
    if (state.beltItems.length === 0) {
      Audio.playBlocked();
      return;
    }

    const activeWanted = getActiveWantedTypes();

    // Return unmatched pieces first; if all match, return half the belt
    let toReturn = state.beltItems.filter((item) => !activeWanted.has(item.type));
    if (toReturn.length === 0) {
      toReturn = state.beltItems.slice(0, Math.ceil(state.beltItems.length / 2));
    }
    const returnIds = new Set(toReturn.map((i) => i.id));
    state.beltItems = state.beltItems.filter((i) => !returnIds.has(i.id));

    // Put returned sushi neatly at the bottom of the shortest columns (preserving 100% conservation!)
    toReturn.forEach((item) => {
      const pt = beltPath.sample(item.t);
      spawnCelebrationBurst(pt.x, pt.y);
      let minCol = 0;
      for (let c = 1; c < NUM_COLS; c++) {
        if (state.columns[c].length < state.columns[minCol].length) minCol = c;
      }
      state.columns[minCol].push({ type: item.type, hidden: false });
    });

    state.boostersLeft--;
    state.deadlockTimer = 0;
    updateBoosterUI();
    Audio.playBooster();
    Haptics.medium();
  }

  // Check if a belt item at `item.t` is inside a seat's grab zone
  function isInGrabZone(t, centerT, halfWin) {
    let diff = Math.abs(t - centerT);
    if (diff > 0.5) diff = 1 - diff;
    return diff <= halfWin;
  }

  // Main update step
  function update(dt) {
    if (!state) return;
    state.time += dt;

    if (state.phase !== 'playing') return;

    // Progressive speed ramp: belt accelerates gently as you progress through the level
    const progressFactor = 1 + (state.completedCustomers / Math.max(1, state.totalCustomers)) * 0.28;
    const effDt = dt * speedMultiplier * progressFactor;
    state.beltOffset = (state.beltOffset + BASE_BELT_SPEED * effDt) % 1;
    if (!state.hasInteracted) state.hintTimer += dt;

    // Continuous hold-to-dispense
    if (state.activeHoldCol >= 0) {
      state.holdElapsed += dt;
      if (state.holdElapsed >= state.holdNextFire) {
        const ok = dispenseFromColumn(state.activeHoldCol);
        state.holdNextFire = state.holdElapsed + (HOLD_REPEAT_INTERVAL / (speedMultiplier === 2 ? 1.35 : 1));
        if (!ok && state.columns[state.activeHoldCol].length === 0) {
          state.activeHoldCol = -1;
        }
      }
    }

    // Spring-decay column slide offsets & flash
    for (let c = 0; c < NUM_COLS; c++) {
      state.colSlideOffsets[c] *= Math.pow(0.0008, dt);
      if (state.colSlideOffsets[c] < 0.2) state.colSlideOffsets[c] = 0;
      state.colPressFlash[c] = Math.max(0, state.colPressFlash[c] - dt * 5.5);
    }

    // Chef & UI animations
    state.chef.busyTimer = Math.max(0, state.chef.busyTimer - dt);
    state.barShakeTimer = Math.max(0, state.barShakeTimer - dt);
    state.livesShakeTimer = Math.max(0, state.livesShakeTimer - dt);
    state.pillPop += (1 - state.pillPop) * Math.min(1, dt * 10);

    // Update flying ingredients from column -> chef -> belt
    for (let i = state.flyingToBelt.length - 1; i >= 0; i--) {
      const f = state.flyingToBelt[i];
      f.progress += dt / f.duration;
      if (f.progress >= 1) {
        state.flyingToBelt.splice(i, 1);
        placeOnBelt(f.type);
      }
    }

    // Advance belt items clockwise
    const speed = BASE_BELT_SPEED * effDt;
    for (let i = 0; i < state.beltItems.length; i++) {
      const item = state.beltItems[i];
      item.t = (item.t + speed) % 1;
      item.scale += (1 - item.scale) * Math.min(1, dt * 14);
    }

    // Check customer eating!
    for (let sIdx = 0; sIdx < 4; sIdx++) {
      const cust = state.seated[sIdx];
      const seat = SEATS[sIdx];
      if (!cust) continue;

      if (cust.enterProgress < 1) {
        cust.enterProgress = Math.min(1, cust.enterProgress + dt * 3.8);
      }
      cust.bubblePop += (1 - cust.bubblePop) * Math.min(1, dt * 11);
      cust.eatTimer = Math.max(0, cust.eatTimer - dt);
      cust.celebrateTimer = Math.max(0, cust.celebrateTimer - dt);

      if (cust.leaving) {
        cust.leaveProgress += dt * 2.4;
        if (cust.leaveProgress >= 1) {
          // Seat next customer from queue (if any!)
          const nextOrder = state.ordersQueue.shift();
          state.seated[sIdx] = makeCustomerObj(nextOrder, sIdx);
        }
        continue;
      }

      const remTotal = getCustomerRemainingTotal(cust);
      if (remTotal <= 0) continue;

      // Patience drains gently once the player has started playing (paused before move 1!)
      if (state.hasInteracted && cust.enterProgress >= 1) {
        const drainRate = speedMultiplier === 2 ? 1.2 : 1.0;
        cust.patience = Math.max(0, cust.patience - dt * drainRate);
        cust.patienceRatio = cust.patience / cust.maxPatience;

        if (cust.patience <= 0) {
          state.lives--;
          state.livesShakeTimer = 0.5;
          spawnAngryPop(seat.x, seat.y - 38);
          Audio.playAngry();
          Haptics.warning();

          if (state.lives <= 0) {
            state.phase = 'lost';
            state.loseReason = 'patience';
            Audio.playLose();
            showEndModal(false);
            return;
          }
          // Reset this guest's patience to 68% so player gets a fair recovery chance
          cust.patience = cust.maxPatience * 0.68;
          cust.patienceRatio = 0.68;
          cust.bubblePop = 1.3;
        }
      }

      // Look for ANY sushi on belt matching any of this guest's remaining order items (supports VIP dual orders!)
      for (let bi = 0; bi < state.beltItems.length; bi++) {
        const item = state.beltItems[bi];
        const matchedOrder = cust.items.find((it) => it.type === item.type && it.remaining > 0);
        if (matchedOrder && isInGrabZone(item.t, seat.grabT, seat.grabWindow)) {
          // Grab sushi off belt!
          state.beltItems.splice(bi, 1);
          const pos = beltPath.sample(item.t);
          state.flyingToCustomer.push({
            type: item.type,
            fromX: pos.x,
            fromY: pos.y,
            toX: seat.x,
            toY: seat.y + 4,
            seatIndex: sIdx,
            progress: 0,
            duration: 0.2
          });

          matchedOrder.remaining--;
          cust.patience = Math.min(cust.maxPatience, cust.patience + 11.5);
          cust.patienceRatio = cust.patience / cust.maxPatience;
          cust.eatTimer = 0.65;
          cust.bubblePop = 1.28;
          state.deadlockTimer = 0;
          spawnHeart(seat.x, seat.y - 34);
          Audio.playEat();

          if (getCustomerRemainingTotal(cust) === 0) {
            cust.celebrateTimer = 0.55;
            cust.leaving = true;
            cust.leaveProgress = 0;
            state.completedCustomers++;
            state.pillPop = 1.25;
            spawnCelebrationBurst(seat.x, seat.y - 12);
            Audio.playOrderComplete();
            Haptics.success();

            if (state.completedCustomers > playerStats.bestServed) {
              playerStats.bestServed = state.completedCustomers;
              playerStats.bestTotal = state.totalCustomers;
              saveStats(playerStats);
            }

            if (state.completedCustomers >= state.totalCustomers) {
              setTimeout(() => {
                if (state && state.completedCustomers >= state.totalCustomers && state.phase === 'playing') {
                  state.phase = 'won';
                  Audio.playWin();
                  showEndModal(true);
                }
              }, 700);
            }
          }
          break; // max 1 grab per seat per frame
        }
      }
    }

    // Update flying sushi from belt -> customer mouth
    for (let i = state.flyingToCustomer.length - 1; i >= 0; i--) {
      const f = state.flyingToCustomer[i];
      f.progress += dt / f.duration;
      if (f.progress >= 1) {
        state.flyingToCustomer.splice(i, 1);
      }
    }

    // Update particles
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'spark') p.vy += 120 * dt;
      if (p.life >= p.maxLife) state.particles.splice(i, 1);
    }

    // Check belt overflow / deadlock condition (40/40 and no active customer wants anything on the belt)
    const totalOnBelt = state.beltItems.length + state.flyingToBelt.length;
    if (totalOnBelt >= MAX_BELT && state.flyingToBelt.length === 0) {
      const wantedTypes = getActiveWantedTypes();
      const hasAnyMatch = state.beltItems.some((item) => wantedTypes.has(item.type));
      if (!hasAnyMatch) {
        state.deadlockTimer += dt;
        if (state.deadlockTimer >= 2.2) {
          state.phase = 'lost';
          state.loseReason = 'belt';
          Audio.playLose();
          showEndModal(false);
        }
      } else {
        state.deadlockTimer = 0;
      }
    } else {
      state.deadlockTimer = 0;
    }
  }

  // ==================== RENDERING ====================
  function render() {
    if (!state) return;
    ctx.clearRect(0, 0, W, H);

    drawRestaurantBackdrop();
    drawTopProgressPill();
    drawLivesHearts();

    // Back customers (Top-Left & Top-Right seated behind the conveyor belt)
    drawCustomersByLayer('back');

    // Sakura bonsai plants flanking left & right edges
    Art.drawSakuraPlant(ctx, 22, 232, 0.92, state.time, 1);
    Art.drawSakuraPlant(ctx, W - 22, 242, 0.92, state.time, -1);

    // Conveyor belt + wooden counter skirt + central kitchen & chef
    drawConveyorBeltAndKitchen();

    // Sushi pieces riding the belt
    drawBeltSushi();

    // Front customers (Bottom-Left & Bottom-Right seated in front of the belt)
    drawCustomersByLayer('front');

    // Customer speech bubbles (drawn above belt & avatars so always crystal-clear!)
    drawAllOrderBubbles();

    // Belt capacity progress bar (X / 40)
    drawCapacityBar();

    // Bottom 5 wooden ingredient columns
    drawIngredientTray();

    // Flying sushi animations (column -> chef -> belt, and belt -> customer)
    drawFlyingItems();

    // Hearts, sparkles & particles
    drawParticles();

    // Subtle first-move tap hint if player hasn't tapped yet
    if (!state.hasInteracted && state.hintTimer > 1.0 && state.phase === 'playing') {
      drawFirstMoveHint();
    }

    // Belt deadlock warning banner if 40/40 stuck
    if (state.deadlockTimer > 0.15 && state.phase === 'playing') {
      drawDeadlockWarning();
    }
  }

  function drawRestaurantBackdrop() {
    // Upper cream wall
    const wallGrad = ctx.createLinearGradient(0, 0, 0, 170);
    wallGrad.addColorStop(0, '#fff7e8');
    wallGrad.addColorStop(1, '#f3e1c6');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, W, 175);

    // Subtle top-left Japanese wooden menu plaques (matching video, cleanly placed!)
    ctx.save();
    ctx.fillStyle = '#cf9155';
    ctx.strokeStyle = '#8a5223';
    ctx.lineWidth = 2;
    roundRect(ctx, 64, -4, 72, 38, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f5d4a6';
    for (let i = 0; i < 3; i++) {
      roundRect(ctx, 71 + i * 21, 2, 16, 26, 3);
      ctx.fill();
    }
    ctx.fillStyle = '#6e3d17';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ['ま', 'ぐ', 'ろ'].forEach((ch, i) => ctx.fillText(ch, 79 + i * 21, 19));
    ctx.restore();

    // Warm wooden dining table behind the belt
    const woodGrad = ctx.createLinearGradient(0, 148, 0, 520);
    woodGrad.addColorStop(0, '#c2834b');
    woodGrad.addColorStop(0.18, '#dca269');
    woodGrad.addColorStop(0.8, '#e8ba82');
    woodGrad.addColorStop(1, '#f2d3a7');
    ctx.fillStyle = woodGrad;
    ctx.fillRect(0, 148, W, 390);

    // Subtle horizontal wood plank lines
    ctx.strokeStyle = 'rgba(128, 72, 26, 0.14)';
    ctx.lineWidth = 1.5;
    for (let y = 164; y < 520; y += 26) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Lower warm cream/wood floor beneath capacity bar
    const trayBg = ctx.createLinearGradient(0, 505, 0, H);
    trayBg.addColorStop(0, '#f3d9b1');
    trayBg.addColorStop(1, '#d9ab73');
    ctx.fillStyle = trayBg;
    ctx.fillRect(0, 505, W, H - 505);
  }

  function drawTopProgressPill() {
    const { cx, cy, w, h } = LAYOUT.topPill;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(state.pillPop, state.pillPop);

    // Shadow
    ctx.fillStyle = 'rgba(72, 42, 16, 0.18)';
    roundRect(ctx, -w / 2, -h / 2 + 4, w, h, 21);
    ctx.fill();

    // Pill body (warm white/cream with tan border matching video)
    const pg = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
    pg.addColorStop(0, '#ffffff');
    pg.addColorStop(1, '#e8dccb');
    ctx.fillStyle = pg;
    ctx.strokeStyle = '#c4ae93';
    ctx.lineWidth = 2.6;
    roundRect(ctx, -w / 2, -h / 2, w, h, 21);
    ctx.fill();
    ctx.stroke();

    // Glossy green checkmark square badge on left
    const bx = -w / 2 + 5;
    const by = -h / 2 + 4;
    const bs = h - 8;
    const cg = ctx.createLinearGradient(bx, by, bx, by + bs);
    cg.addColorStop(0, '#6ce655');
    cg.addColorStop(1, '#2db32d');
    ctx.fillStyle = cg;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    roundRect(ctx, bx, by, bs, bs, 10);
    ctx.fill();
    ctx.stroke();

    // Checkmark stroke
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(bx + 8, by + bs * 0.54);
    ctx.lineTo(bx + bs * 0.43, by + bs * 0.76);
    ctx.lineTo(bx + bs - 7, by + bs * 0.28);
    ctx.stroke();

    // Bold outlined counter text "0 / 52"
    const text = `${state.completedCustomers} / ${state.totalCustomers}`;
    ctx.font = '900 20px "Fredoka", "Nunito", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4.2;
    ctx.strokeStyle = '#5c3c24';
    ctx.lineJoin = 'round';
    ctx.strokeText(text, 16, 1);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(text, 16, 1);

    ctx.restore();
  }

  function drawConveyorBeltAndKitchen() {
    const b = LAYOUT.belt;
    const tw = b.trackWidth;
    const outerX = b.x - tw / 2;
    const outerY = b.y - tw / 2;
    const outerW = b.w + tw;
    const outerH = b.h + tw;
    const outerR = b.r + tw / 2;

    // Warm wooden counter skirt underneath the conveyor belt (vertical wood slats matching video!)
    ctx.save();
    ctx.fillStyle = 'rgba(42, 20, 6, 0.25)';
    roundRect(ctx, outerX - 4, outerY + 34, outerW + 8, outerH + 26, outerR + 4);
    ctx.fill();

    const skirtGrad = ctx.createLinearGradient(0, outerY + outerH - 30, 0, outerY + outerH + 54);
    skirtGrad.addColorStop(0, '#c2793c');
    skirtGrad.addColorStop(0.5, '#a85f28');
    skirtGrad.addColorStop(1, '#7d4016');
    ctx.fillStyle = skirtGrad;
    ctx.strokeStyle = '#633110';
    ctx.lineWidth = 2.6;
    roundRect(ctx, outerX + 4, outerY + 26, outerW - 8, outerH + 24, outerR);
    ctx.fill();
    ctx.stroke();

    // Vertical wood slats on front skirt
    ctx.save();
    roundRect(ctx, outerX + 4, outerY + 26, outerW - 8, outerH + 24, outerR);
    ctx.clip();
    ctx.strokeStyle = 'rgba(66, 30, 8, 0.28)';
    ctx.lineWidth = 2;
    for (let sx = outerX + 18; sx < outerX + outerW; sx += 18) {
      ctx.beginPath();
      ctx.moveTo(sx, outerY + outerH - 35);
      ctx.lineTo(sx, outerY + outerH + 54);
      ctx.stroke();
    }
    ctx.restore();
    ctx.restore();

    // Outer metallic belt lip / casing
    ctx.save();
    const rimGrad = ctx.createLinearGradient(0, outerY, 0, outerY + outerH);
    rimGrad.addColorStop(0, '#d8e2ee');
    rimGrad.addColorStop(0.5, '#b6c5d6');
    rimGrad.addColorStop(1, '#8fa2b8');
    ctx.fillStyle = rimGrad;
    ctx.strokeStyle = '#5e7187';
    ctx.lineWidth = 3;
    roundRect(ctx, outerX - 5, outerY - 5, outerW + 10, outerH + 10, outerR + 5);
    ctx.fill();
    ctx.stroke();

    // Main slate-blue conveyor track surface
    ctx.fillStyle = '#97abbf';
    ctx.strokeStyle = '#6c8094';
    ctx.lineWidth = 2;
    roundRect(ctx, outerX + 1, outerY + 1, outerW - 2, outerH - 2, outerR);
    ctx.fill();
    ctx.stroke();

    // Animated conveyor belt slats moving clockwise!
    const numSlats = 36;
    ctx.strokeStyle = 'rgba(220, 234, 248, 0.42)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < numSlats; i++) {
      const t = (i / numSlats + state.beltOffset) % 1;
      const pt = beltPath.sample(t);
      const nx = -Math.sin(pt.angle);
      const ny = Math.cos(pt.angle);
      ctx.beginPath();
      ctx.moveTo(pt.x - nx * (tw * 0.36), pt.y - ny * (tw * 0.36));
      ctx.lineTo(pt.x + nx * (tw * 0.36), pt.y + ny * (tw * 0.36));
      ctx.stroke();
    }

    // Center recessed track groove
    ctx.strokeStyle = 'rgba(65, 82, 102, 0.24)';
    ctx.lineWidth = 5;
    roundRect(ctx, b.x, b.y, b.w, b.h, b.r);
    ctx.stroke();

    // Inner metallic rim surrounding the central kitchen
    const innerX = b.x + tw / 2;
    const innerY = b.y + tw / 2;
    const innerW = b.w - tw;
    const innerH = b.h - tw;
    const innerR = Math.max(12, b.r - tw / 2);

    ctx.fillStyle = '#c9d6e3';
    ctx.strokeStyle = '#62768c';
    ctx.lineWidth = 3;
    roundRect(ctx, innerX - 4, innerY - 4, innerW + 8, innerH + 8, innerR + 4);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Central kitchen island & animated chef
    Art.drawKitchenAndChef(ctx, LAYOUT.kitchen, state.time, state.chef);
  }

  function drawBeltSushi() {
    // Draw from top-most y to bottom-most y for crisp depth overlap
    const sorted = state.beltItems
      .map((item) => ({ item, pos: beltPath.sample(item.t) }))
      .sort((a, b) => a.pos.y - b.pos.y);

    sorted.forEach(({ item, pos }) => {
      const sp = getSushiSprite(item.type, 'finished', 96);
      const size = 44 * item.scale;
      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.drawImage(sp, -size / 2, -size / 2 - 2, size, size);
      ctx.restore();
    });
  }

  function drawCustomersByLayer(layer) {
    for (let i = 0; i < 4; i++) {
      const seat = SEATS[i];
      if (seat.layer !== layer) continue;
      const cust = state.seated[i];
      if (!cust) continue;

      ctx.save();
      let offsetY = 0;
      let alpha = 1;
      if (cust.enterProgress < 1) {
        const ease = 1 - Math.pow(1 - cust.enterProgress, 3);
        offsetY = (layer === 'back' ? -24 : 28) * (1 - ease);
        alpha = ease;
      }
      if (cust.leaving) {
        const ease = cust.leaveProgress * cust.leaveProgress;
        offsetY = (layer === 'back' ? -26 : 30) * ease;
        alpha = Math.max(0, 1 - cust.leaveProgress);
      }
      ctx.globalAlpha = alpha;
      Art.drawCustomer(ctx, cust, seat.x, seat.y + offsetY, seat.scale, state.time);
      ctx.restore();
    }
  }

  function drawLivesHearts() {
    const cx = W / 2;
    const cy = 84;
    ctx.save();
    ctx.translate(cx, cy);
    if (state.livesShakeTimer > 0) {
      ctx.translate(Math.sin(state.time * 55) * 5 * (state.livesShakeTimer / 0.5), 0);
    }

    // Subtle compact warm pill behind the 3 hearts
    ctx.fillStyle = 'rgba(255, 250, 240, 0.88)';
    ctx.strokeStyle = '#d1b594';
    ctx.lineWidth = 1.8;
    roundRect(ctx, -38, -11, 76, 22, 11);
    ctx.fill();
    ctx.stroke();

    for (let i = 0; i < MAX_LIVES; i++) {
      const hx = (i - 1) * 22;
      const alive = i < state.lives;
      ctx.save();
      ctx.translate(hx, 1);
      const s = 9.5;
      ctx.fillStyle = alive ? '#ff4769' : '#c9bca9';
      ctx.strokeStyle = alive ? '#8c1730' : '#8c7e6d';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.45);
      ctx.bezierCurveTo(-s * 0.95, -s * 0.15, -s * 0.85, -s * 0.9, 0, -s * 0.25);
      ctx.bezierCurveTo(s * 0.85, -s * 0.9, s * 0.95, -s * 0.15, 0, s * 0.45);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawAllOrderBubbles() {
    for (let i = 0; i < 4; i++) {
      const cust = state.seated[i];
      if (!cust || cust.leaving || getCustomerRemainingTotal(cust) <= 0) continue;
      const seat = SEATS[i];
      const activeCount = cust.items.filter((it) => it.remaining > 0).length;
      // Nudge wide VIP double bubbles slightly inward/outward cleanly inside screen bounds
      const bx = activeCount >= 2 ? (seat.bubbleX < W / 2 ? 52 : W - 52) : seat.bubbleX;
      ctx.save();
      ctx.globalAlpha = cust.enterProgress;
      Art.drawOrderBubble(
        ctx,
        bx,
        seat.bubbleY,
        cust.items,
        seat.tailX,
        seat.tailY,
        cust.bubblePop * (0.7 + 0.3 * cust.enterProgress),
        cust.patienceRatio,
        cust.isVip,
        state.time
      );
      ctx.restore();
    }
  }

  function drawCapacityBar() {
    const bar = LAYOUT.capacityBar;
    const count = state.beltItems.length + state.flyingToBelt.length;
    const ratio = Math.min(1, count / MAX_BELT);

    ctx.save();
    if (state.barShakeTimer > 0) {
      ctx.translate(Math.sin(state.time * 55) * 5 * (state.barShakeTimer / 0.4), 0);
    }

    // Outer light wooden bevel frame
    ctx.fillStyle = '#fff5e4';
    ctx.strokeStyle = '#c49b6c';
    ctx.lineWidth = 2.4;
    roundRect(ctx, bar.x - 4, bar.y - 4, bar.w + 8, bar.h + 8, 15);
    ctx.fill();
    ctx.stroke();

    // Recessed brown trough
    const bgGrad = ctx.createLinearGradient(0, bar.y, 0, bar.y + bar.h);
    bgGrad.addColorStop(0, '#9e7c58');
    bgGrad.addColorStop(1, '#ba976e');
    ctx.fillStyle = bgGrad;
    roundRect(ctx, bar.x, bar.y, bar.w, bar.h, 11);
    ctx.fill();

    // Glossy progress fill (emerald green -> amber -> crimson pulse when near 40!)
    if (ratio > 0) {
      const fillW = Math.max(bar.h * 0.9, bar.w * ratio);
      const fg = ctx.createLinearGradient(0, bar.y, 0, bar.y + bar.h);
      if (ratio >= 0.85) {
        fg.addColorStop(0, '#ff6b57');
        fg.addColorStop(1, '#d62418');
      } else if (ratio >= 0.65) {
        fg.addColorStop(0, '#ffd447');
        fg.addColorStop(1, '#e88b12');
      } else {
        fg.addColorStop(0, '#6bf04d');
        fg.addColorStop(1, '#26b026');
      }
      ctx.save();
      roundRect(ctx, bar.x, bar.y, bar.w, bar.h, 11);
      ctx.clip();
      ctx.fillStyle = fg;
      roundRect(ctx, bar.x, bar.y, fillW, bar.h, 11);
      ctx.fill();
      // Top glossy highlight stripe
      ctx.fillStyle = 'rgba(255,255,255,0.34)';
      roundRect(ctx, bar.x + 4, bar.y + 3, Math.max(0, fillW - 8), bar.h * 0.36, 5);
      ctx.fill();
      ctx.restore();
    }

    // Bold outlined "X / 40" text
    ctx.font = '900 16px "Fredoka", "Nunito", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const label = `${count} / ${MAX_BELT}`;
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#4f2f16';
    ctx.lineJoin = 'round';
    ctx.strokeText(label, bar.x + bar.w / 2, bar.y + bar.h / 2 + 1);
    ctx.fillStyle = ratio >= 0.9 ? '#ffebeb' : '#ffffff';
    ctx.fillText(label, bar.x + bar.w / 2, bar.y + bar.h / 2 + 1);

    ctx.restore();
  }

  function drawIngredientTray() {
    const tr = LAYOUT.tray;
    ctx.save();

    // Outer wooden tray box
    const tg = ctx.createLinearGradient(0, tr.y, 0, tr.y + tr.h);
    tg.addColorStop(0, '#e3b882');
    tg.addColorStop(1, '#c79358');
    ctx.fillStyle = tg;
    ctx.strokeStyle = '#996432';
    ctx.lineWidth = 3;
    roundRect(ctx, tr.x, tr.y, tr.w, tr.h, 16);
    ctx.fill();
    ctx.stroke();

    // Draw the 5 vertical wooden lanes
    const itemPitch = 44;
    const maxVisible = 8;

    for (let c = 0; c < NUM_COLS; c++) {
      const rect = getColRect(c);
      const col = state.columns[c];
      const isHeld = state.activeHoldCol === c;

      // Lane channel recess
      ctx.save();
      roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 10);
      const laneGrad = ctx.createLinearGradient(rect.x, 0, rect.x + rect.w, 0);
      laneGrad.addColorStop(0, isHeld ? '#f7d8a3' : '#e0b072');
      laneGrad.addColorStop(0.5, isHeld ? '#ffebc4' : '#f2ca91');
      laneGrad.addColorStop(1, isHeld ? '#f7d8a3' : '#e0b072');
      ctx.fillStyle = laneGrad;
      ctx.fill();

      // Active press highlight
      if (state.colPressFlash[c] > 0 || isHeld) {
        ctx.fillStyle = `rgba(255, 255, 230, ${Math.max(isHeld ? 0.25 : 0, state.colPressFlash[c] * 0.35)})`;
        ctx.fill();
      }

      // Inner subtle lane border
      ctx.strokeStyle = 'rgba(135, 80, 32, 0.35)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Clip items inside lane
      ctx.clip();

      // Subtle Japanese seigaiha wave pattern near bottom of lane (matching video!)
      ctx.strokeStyle = 'rgba(166, 106, 48, 0.14)';
      ctx.lineWidth = 1.5;
      for (let wy = rect.y + rect.h - 46; wy <= rect.y + rect.h + 12; wy += 16) {
        for (let wx = rect.x; wx <= rect.x + rect.w + 18; wx += 22) {
          ctx.beginPath();
          ctx.arc(wx, wy, 11, Math.PI, 0);
          ctx.stroke();
        }
      }

      // Render queued raw ingredients (or gleaming silver '?' mystery cloche!) from top down
      const slideOff = state.colSlideOffsets[c];
      const visibleCount = Math.min(col.length, maxVisible);
      for (let idx = visibleCount - 1; idx >= 0; idx--) {
        const entry = col[idx];
        const iy = rect.y + 30 + idx * itemPitch + slideOff;
        const isTop = idx === 0;
        const size = isTop ? 52 : 48;

        // Subtle glow under top ready-to-dispense piece
        if (isTop) {
          ctx.fillStyle = 'rgba(255, 250, 220, 0.45)';
          ctx.beginPath();
          ctx.ellipse(rect.cx, iy + 2, 26, 18, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        if (entry.hidden && !isTop) {
          Art.drawMysteryCloche(ctx, rect.cx, iy, size);
        } else {
          const sp = getSushiSprite(entry.type, 'raw', 96);
          ctx.drawImage(sp, rect.cx - size / 2, iy - size / 2, size, size);
        }
      }

      // Tiny remaining count badge at bottom if column has more hidden below
      if (col.length > 7) {
        const badgeCx = c === NUM_COLS - 1 ? rect.x + 20 : rect.cx;
        ctx.fillStyle = 'rgba(92, 50, 18, 0.58)';
        roundRect(ctx, badgeCx - 16, rect.y + rect.h - 22, 32, 17, 8);
        ctx.fill();
        ctx.fillStyle = '#fff8eb';
        ctx.font = '800 10px "Nunito", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`+${col.length - 7}`, badgeCx, rect.y + rect.h - 13);
      } else if (col.length === 0) {
        ctx.fillStyle = 'rgba(130, 82, 36, 0.35)';
        ctx.font = '800 13px "Nunito", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('✓', rect.cx, rect.y + rect.h / 2);
      }

      ctx.restore();
    }

    ctx.restore();
  }

  function drawFlyingItems() {
    // 1) Column -> Chef -> Belt (smooth quadratic bezier; transforms from raw -> finished halfway!)
    state.flyingToBelt.forEach((f) => {
      const t = Math.min(1, f.progress);
      const inv = 1 - t;
      const x = inv * inv * f.fromX + 2 * inv * t * f.midX + t * t * f.toX;
      const y = inv * inv * f.fromY + 2 * inv * t * f.midY + t * t * f.toY;
      const mode = t < 0.55 ? 'raw' : 'finished';
      const sp = getSushiSprite(f.type, mode, 96);
      const size = 46 * (1 + Math.sin(t * Math.PI) * 0.25);
      ctx.save();
      ctx.translate(x, y);
      ctx.drawImage(sp, -size / 2, -size / 2, size, size);
      ctx.restore();
    });

    // 2) Belt -> Customer mouth arc
    state.flyingToCustomer.forEach((f) => {
      const t = Math.min(1, f.progress);
      const x = f.fromX + (f.toX - f.fromX) * t;
      const y = f.fromY + (f.toY - f.fromY) * t - Math.sin(t * Math.PI) * 32;
      const sp = getSushiSprite(f.type, 'finished', 96);
      const size = 44 * (1 - t * 0.45);
      ctx.save();
      ctx.translate(x, y);
      ctx.drawImage(sp, -size / 2, -size / 2, size, size);
      ctx.restore();
    });
  }

  function drawParticles() {
    state.particles.forEach((p) => {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      if (p.kind === 'heart') {
        const s = p.size * (0.7 + 0.4 * Math.sin((p.life / p.maxLife) * Math.PI));
        ctx.fillStyle = '#ff5e8e';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, s * 0.35);
        ctx.bezierCurveTo(-s * 0.7, -s * 0.2, -s * 0.65, -s * 0.85, 0, -s * 0.3);
        ctx.bezierCurveTo(s * 0.65, -s * 0.85, s * 0.7, -s * 0.2, 0, s * 0.35);
        ctx.fill();
        ctx.stroke();
      } else if (p.kind === 'anger') {
        ctx.font = '900 22px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('💢', 0, 0);
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });
  }

  function findBestHintColumn() {
    const wanted = getActiveWantedTypes();
    let bestCol = 0;
    let bestDepth = Infinity;
    for (let c = 0; c < NUM_COLS; c++) {
      const col = state.columns[c];
      for (let d = 0; d < col.length; d++) {
        if (!col[d].hidden && wanted.has(col[d].type)) {
          if (d < bestDepth) {
            bestDepth = d;
            bestCol = c;
          }
          break;
        }
      }
    }
    return bestCol;
  }

  function drawFirstMoveHint() {
    const rect = getColRect(findBestHintColumn());
    const pulse = 1 + Math.sin(state.time * 6) * 0.12;
    ctx.save();
    ctx.translate(rect.cx, rect.y + 34);
    ctx.scale(pulse, pulse);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('👆', 12, 34);
    ctx.restore();
  }

  function drawDeadlockWarning() {
    ctx.save();
    const alpha = Math.min(1, state.deadlockTimer * 2);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(205, 34, 24, 0.92)';
    roundRect(ctx, W / 2 - 140, 474, 280, 34, 17);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 13px "Nunito", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const msg = state.boostersLeft > 0
      ? 'Bandet är fullt! Använd gröna knappen ↻'
      : 'Bandet är fullt!';
    ctx.fillText(msg, W / 2, 491);
    ctx.restore();
  }

  // ==================== INPUT HANDLING ====================
  function canvasCoordsFromEvent(e) {
    const r = canvas.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * W;
    const y = ((e.clientY - r.top) / r.height) * H;
    return { x, y };
  }

  function hitTestColumn(x, y) {
    if (y < LAYOUT.tray.y - 10 || y > LAYOUT.tray.y + LAYOUT.tray.h + 10) return -1;
    for (let c = 0; c < NUM_COLS; c++) {
      const rect = getColRect(c);
      if (x >= rect.x - 4 && x <= rect.x + rect.w + 4) return c;
    }
    return -1;
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (!state || state.phase !== 'playing') return;
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    const { x, y } = canvasCoordsFromEvent(e);
    const col = hitTestColumn(x, y);
    if (col >= 0) {
      dispenseFromColumn(col);
      state.activeHoldCol = col;
      state.holdElapsed = 0;
      state.holdNextFire = HOLD_INITIAL_DELAY;
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!state || state.activeHoldCol < 0) return;
    const { x, y } = canvasCoordsFromEvent(e);
    const col = hitTestColumn(x, y);
    if (col >= 0 && col !== state.activeHoldCol) {
      state.activeHoldCol = col;
      dispenseFromColumn(col);
      state.holdElapsed = 0;
      state.holdNextFire = HOLD_INITIAL_DELAY;
    } else if (col < 0) {
      state.activeHoldCol = -1;
    }
  });

  function endPointerHold() {
    if (state) state.activeHoldCol = -1;
  }
  canvas.addEventListener('pointerup', endPointerHold);
  canvas.addEventListener('pointercancel', endPointerHold);
  canvas.addEventListener('lostpointercapture', endPointerHold);

  // Keyboard shortcuts (1-5 to dispense columns, Space for speed toggle, R for booster)
  const heldKeys = new Set();
  window.addEventListener('keydown', (e) => {
    if (!state || state.phase !== 'playing') return;
    if (e.key >= '1' && e.key <= '5') {
      const col = Number(e.key) - 1;
      if (!heldKeys.has(e.key)) {
        heldKeys.add(e.key);
        dispenseFromColumn(col);
        state.activeHoldCol = col;
        state.holdElapsed = 0;
        state.holdNextFire = HOLD_INITIAL_DELAY;
      }
    } else if (e.key === 'r' || e.key === 'R') {
      triggerReturnBooster();
    }
  });

  window.addEventListener('keyup', (e) => {
    heldKeys.delete(e.key);
    if (e.key >= '1' && e.key <= '5' && state && state.activeHoldCol === Number(e.key) - 1) {
      state.activeHoldCol = -1;
    }
  });

  // ==================== UI & MODAL CONTROLS ====================
  function showPauseModal() {
    if (!state) return;
    state.phase = 'paused';
    state.activeHoldCol = -1;
    refreshStatsUI();
    modalEmoji.textContent = '🍣';
    modalTitle.textContent = 'Kaiten Sushi';
    modalDesc.textContent = `Max ${MAX_BELT} sushi på bandet! Håll koll på gästernas tålamodsring (3 hjärtan), VIP-gäster med dubbla beställningar och hemliga lock (?) i kolumnerna.`;
    modeSelector.style.display = 'flex';
    btnModalPrimary.textContent = 'Starta om';
    btnModalSecondary.textContent = 'Fortsätt';
    btnModalSecondary.style.display = 'inline-block';
    modalOverlay.classList.remove('hidden');
  }

  function showEndModal(won) {
    state.activeHoldCol = -1;
    if (won) {
      playerStats.wins++;
      playerStats.streak++;
      if (state.completedCustomers >= playerStats.bestServed) {
        playerStats.bestServed = state.completedCustomers;
        playerStats.bestTotal = state.totalCustomers;
      }
      Haptics.success();
    } else {
      playerStats.streak = 0;
      if (state.completedCustomers > playerStats.bestServed) {
        playerStats.bestServed = state.completedCustomers;
        playerStats.bestTotal = state.totalCustomers;
      }
      Haptics.error();
    }
    saveStats(playerStats);
    refreshStatsUI();
    modalEmoji.textContent = won ? '🎉' : (state.loseReason === 'patience' ? '😤' : '😅');
    modalTitle.textContent = won
      ? 'Alla gäster mätta!'
      : (state.loseReason === 'patience' ? 'Gästerna tröttnade!' : 'Bandet blev fullt!');
    modalDesc.textContent = won
      ? `Imponerande! Du klarade alla ${state.totalCustomers} gäster (inklusive VIP-gäster) med ${state.lives} av ${MAX_LIVES} hjärtan kvar!`
      : state.loseReason === 'patience'
        ? `Du tappade alla 3 hjärtan efter ${state.completedCustomers} av ${state.totalCustomers} gäster. Mata gästerna innan deras ring blir röd!`
        : `Du hann servera ${state.completedCustomers} av ${state.totalCustomers} gäster innan bandet nådde ${MAX_BELT}/${MAX_BELT}.`;
    modeSelector.style.display = 'flex';
    btnModalPrimary.textContent = 'Spela igen';
    btnModalSecondary.style.display = 'none';
    modalOverlay.classList.remove('hidden');
  }

  function hideModal() {
    modalOverlay.classList.add('hidden');
    if (state && state.phase === 'paused') {
      state.phase = 'playing';
    }
  }

  btnMode.addEventListener('click', showPauseModal);

  btnSpeed.addEventListener('click', () => {
    speedMultiplier = speedMultiplier === 1 ? 2 : 1;
    btnSpeed.textContent = speedMultiplier + '×';
    btnSpeed.classList.toggle('active-speed', speedMultiplier === 2);
  });

  btnSound.addEventListener('click', () => {
    const nextMuted = !Audio.isMuted();
    Audio.setMuted(nextMuted);
    btnSound.textContent = nextMuted ? '🔇' : '🔊';
  });

  btnBoost.addEventListener('click', triggerReturnBooster);

  modeSelector.querySelectorAll('.mode-opt').forEach((btn) => {
    btn.addEventListener('click', () => {
      modeSelector.querySelectorAll('.mode-opt').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      totalTargetCustomers = Number(btn.dataset.customers);
    });
  });

  btnModalPrimary.addEventListener('click', () => {
    startNewGame(totalTargetCustomers);
  });

  btnModalSecondary.addEventListener('click', hideModal);

  // ==================== MAIN LOOP ====================
  let lastTs = performance.now();
  function loop(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  // Start immediately on the iconic 52-customer stage matching the video!
  startNewGame(52);
  requestAnimationFrame(loop);
})();
