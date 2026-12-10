(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const forcedColors = matchMedia('(forced-colors: active)');
  const root = document.documentElement;
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  const mask = document.createElement('canvas');
  const ink = mask.getContext('2d', {willReadFrequently: true});
  if (!context || !ink) return;

  canvas.id = 'interface-particles';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);

  const header = document.querySelector('.site-header');
  const band = document.querySelector('.motion-band');
  const track = band.querySelector('.band-track');
  const textElements = [...document.querySelectorAll('[data-dots]')];
  const frameElements = [...document.querySelectorAll('[data-frame]')];
  const cards = [...document.querySelectorAll('.card')];
  const startTime = performance.now();
  const clamp = value => Math.max(0, Math.min(1, value));
  const smooth = value => value ** 2 * (3 - 2 * value);
  const gold = '#f7cb82';
  const ice = '#91baff';
  const textIce = '#c8e5ff';
  const textGold = '#ffdb9f';
  const surfaceGrain = {
    header: {gap: 9, strength: .20},
    panel: {gap: 7, strength: .27},
    card: {gap: 6, strength: .29},
    primary: {gap: 6, strength: .38},
    box: {gap: 7, strength: .19}
  };
  let width, height, pendingFrame = 0;
  let lastScroll = -Infinity;
  let items = [];

  function textRows(element, bounds) {
    const node = element.firstChild;
    if (!node || node.nodeType !== Node.TEXT_NODE) return [];
    const range = document.createRange();
    const rows = [];

    for (const character of node.data.matchAll(/\S/gu)) {
      const start = character.index;
      const end = start + character[0].length;
      range.setStart(node, start);
      range.setEnd(node, end);
      const rect = range.getBoundingClientRect();
      const y = rect.top - bounds.top;
      const previous = rows.at(-1);
      if (previous && Math.abs(previous.y - y) < 1) {
        previous.end = end;
        previous.right = Math.max(previous.right, rect.right - bounds.left);
      } else {
        rows.push({start, end, x: rect.left - bounds.left, right: rect.right - bounds.left, y, height: rect.height});
      }
    }

    return rows.map(row => ({...row, text: node.data.slice(row.start, row.end)}));
  }

  function dot(x, y, size, color, alpha, travel) {
    return {
      x, y, size, color, alpha,
      dx: (Math.random() - .5) * travel * 2,
      dy: (Math.random() - .63) * travel
    };
  }

  function metadata(element) {
    const card = element.closest('.card');
    return {
      element,
      anchor: card ?? element.closest('.motion-band') ?? element,
      fixed: element.closest('[data-fixed]') !== null,
      hero: element.closest('.hero') !== null,
      moving: element.closest('.band-track') !== null,
      delay: card ? cards.indexOf(card) % 3 * .035 : 0,
      link: element.closest('a')
    };
  }

  function sampleText(element) {
    const bounds = element.getBoundingClientRect();
    const rows = textRows(element, bounds);
    if (!rows.length || !bounds.width || !bounds.height) return null;

    const style = getComputedStyle(element);
    const size = parseFloat(style.fontSize);
    const gutter = Math.ceil(size * .17) + 2;
    const sampleWidth = Math.ceil(Math.max(...rows.map(row => row.right))) + gutter * 2;
    const sampleHeight = Math.ceil(bounds.height) + gutter * 2;
    const scale = 2;
    mask.width = sampleWidth * scale;
    mask.height = sampleHeight * scale;
    ink.scale(scale, scale);
    ink.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    ink.letterSpacing = style.letterSpacing === 'normal' ? '0px' : style.letterSpacing;
    const metrics = ink.measureText('Mg');
    const ascent = metrics.fontBoundingBoxAscent ?? size * .8;
    const descent = metrics.fontBoundingBoxDescent ?? size * .2;

    for (const row of rows) {
      const text = style.textTransform === 'uppercase' ? row.text.toUpperCase() : row.text;
      const center = row.y + row.height / 2;
      ink.fillText(text, row.x + gutter, center + (ascent - descent) / 2 + gutter, row.right - row.x + 1);
    }

    const pixels = ink.getImageData(0, 0, mask.width, mask.height).data;
    const title = element.dataset.dots === 'title';
    const step = title ? (size >= 75 ? 4.4 : 3.4) : size >= 22 ? 2.35 : 1.8;
    const base = style.getPropertyValue('--dot-ink').trim() || '#faf8f4';
    const points = [];
    const halfStep = step / 2;
    const offset = step / 4;

    // Sample the ink in each cell so thin strokes and punctuation still get dots.
    const pixelAlpha = (x, y) => pixels[(Math.floor(y * scale) * mask.width + Math.floor(x * scale)) * 4 + 3] / 255;
    for (let y = halfStep; y < sampleHeight - halfStep; y += step) {
      for (let x = halfStep; x < sampleWidth - halfStep; x += step) {
        const coverage = (2 * pixelAlpha(x, y) + pixelAlpha(x - offset, y) +
          pixelAlpha(x + offset, y) + pixelAlpha(x, y - offset) + pixelAlpha(x, y + offset)) / 6;
        if (coverage < .18) continue;

        const tint = Math.random();
        const color = tint < .17 ? textIce : tint < .34 ? textGold : base;
        const diameter = step * (.66 + Math.sqrt(coverage) * .14);
        const jitterX = (Math.random() - .5) * step * .13;
        const jitterY = (Math.random() - .5) * step * .13;
        const alpha = .76 + Math.sqrt(coverage) * .24;
        points.push(dot(x + jitterX, y + jitterY, diameter, color, alpha, title ? 220 : 78));
      }
    }
    if (!points.length) return null;

    return {
      ...metadata(element), points, gutter,
      sprite: dotSprite(points, sampleWidth, sampleHeight),
      sampleWidth, sampleHeight,
      launchDelay: title ? (element.classList.contains('gold') ? 200 : 30) : 260
    };
  }

  function dotSprite(points, width, height) {
    const sprite = document.createElement('canvas');
    sprite.width = Math.ceil(width * 2);
    sprite.height = Math.ceil(height * 2);
    const spriteContext = sprite.getContext('2d');
    spriteContext.scale(2, 2);
    for (const point of points) paintDot(spriteContext, point, 0, 0, 0, 1);
    return sprite;
  }

  function sampleFrame(element) {
    const {width: w, height: h} = element.getBoundingClientRect();
    if (!w || !h) return null;
    const kind = element.dataset.frame;
    const points = [];
    const accent = getComputedStyle(element).getPropertyValue('--accent').trim() || gold;
    const strong = kind === 'primary' || kind === 'card' || kind === 'nav';
    const stroke = strong ? accent : ice;
    const grain = surfaceGrain[kind];

    if (grain) {
      const {gap, strength} = grain;
      for (let y = gap; y < h - 4; y += gap) {
        for (let x = gap; x < w - 4; x += gap) {
          const shimmer = Math.random();
          if (shimmer < .24) continue;
          const rim = 1 - clamp(Math.min(x, y, w - x, h - y) / 46);
          const drift = .5 + .5 * Math.sin(x * .023 + y * .036);
          const alpha = strength * (.24 + rim * .56 + drift * .36);
          points.push(dot(
            x + (Math.random() - .5) * gap * .8,
            y + (Math.random() - .5) * gap * .74,
            .8 + shimmer * 1.05, shimmer > .69 ? stroke : ice, alpha, 68
          ));
        }
      }
    }

    function edge(x1, y1, x2, y2, color, alpha, every) {
      const count = Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1) / every));
      for (let index = 0; index <= count; index++) {
        const t = index / count;
        points.push(dot(
          x1 + (x2 - x1) * t, y1 + (y2 - y1) * t,
          1 + Math.random() * .55, color, alpha, 36
        ));
      }
    }

    if (['top', 'rules', 'card', 'panel', 'primary', 'box'].includes(kind)) {
      edge(3, 1, w - 4, 1, stroke, strong ? .92 : .47, kind === 'rules' ? 7 : 5);
    }
    if (kind !== 'top') {
      const underline = kind === 'nav' || kind === 'underline';
      edge(underline ? 0 : 3, h - 2, w - 3, h - 2, stroke, strong ? .81 : .44, underline ? 4 : 5);
    }
    if (['card', 'panel', 'primary', 'box'].includes(kind)) {
      const alpha = kind === 'primary' ? .73 : .36;
      edge(1, 4, 1, h - 5, stroke, alpha, 5);
      edge(w - 2, 4, w - 2, h - 5, stroke, alpha, 5);
    }
    return {
      ...metadata(element), points, kind, gutter: 0, launchDelay: 320,
      sprite: grain ? dotSprite(points, w, h) : null,
      sampleWidth: w, sampleHeight: h
    };
  }

  function paintDot(target, point, x, y, spread, opacity, highlight) {
    target.fillStyle = highlight ? gold : point.color;
    target.globalAlpha = point.alpha * opacity;
    target.beginPath();
    target.arc(x + point.x + point.dx * spread, y + point.y + point.dy * spread, point.size / 2, 0, Math.PI * 2);
    target.fill();
  }

  function assembly(item, bounds, rect, age, settling, active) {
    if (reduced.matches || active) return 1;

    if (item.fixed) return smooth(clamp(age / 680));

    if (item.hero) {
      const enter = smooth(clamp((age - item.launchDelay) / 1250));
      const leave = smooth(clamp((scrollY - height * .09) / (height * .62)));
      return enter * (1 - leave);
    }

    const footer = item.element.closest('.copyright') !== null;
    const start = footer ? height + 90 : height * (1.04 - item.delay);
    const finish = footer ? height - 50 : height * .63;
    const scrollEntry = smooth(clamp((start - bounds.top) / (start - finish)));
    const visible = clamp((height - rect.top) / Math.min(56, rect.height || 1));
    const enter = scrollEntry + (1 - scrollEntry) * settling * visible;
    const exit = smooth(clamp((height * .22 - bounds.bottom) / (height * .25)));
    return enter * (1 - exit);
  }

  function render(time) {
    pendingFrame = 0;
    const age = time - startTime;
    const restTime = time - lastScroll;
    const settling = smooth(clamp((restTime - 130) / 440));
    const headerHeight = header.getBoundingClientRect().bottom;
    const boundsCache = new Map();
    function bounds(element) {
      if (!boundsCache.has(element)) boundsCache.set(element, element.getBoundingClientRect());
      return boundsCache.get(element);
    }

    const bandRect = bounds(band);
    const bandProgress = clamp((height - bandRect.top) / (height + bandRect.height));
    const startOffset = width * .22;
    const endOffset = Math.min(0, width * .72 - bounds(track).width);
    const bandShift = reduced.matches ? 0 : startOffset + (endOffset - startOffset) * bandProgress;
    context.clearRect(0, 0, width, height);

    for (const fixed of [false, true]) {
      context.save();
      if (!fixed) {
        context.beginPath();
        context.rect(0, headerHeight, width, height - headerHeight);
        context.clip();
      }

      for (const item of items) {
        if (item.fixed !== fixed) continue;
        const rect = bounds(item.element);
        if (rect.bottom < -160 || rect.top > height + 140) continue;
        const target = item.link && (item.link === document.activeElement || item.link.matches(':hover'));
        const activeNav = item.kind === 'nav' && item.element.hasAttribute('aria-current');
        if (item.kind === 'nav' && !target && !activeNav) continue;
        const density = assembly(item, bounds(item.anchor), rect, age, settling, target);
        if (density <= 0) continue;

        const x = rect.left - item.gutter + (item.moving ? bandShift : 0);
        const y = rect.top - item.gutter;
        if (item.moving) {
          context.save();
          context.beginPath();
          context.rect(0, bandRect.top, width, bandRect.height);
          context.clip();
        }

        if (item.sprite && density > .99 && !(item.kind && target)) {
          context.globalAlpha = 1;
          context.drawImage(item.sprite, x, y, item.sampleWidth, item.sampleHeight);
        } else {
          const opacity = density * .82 + .18;
          for (const point of item.points) {
            paintDot(context, point, x, y, 1 - density, opacity, item.kind && target);
          }
        }

        if (item.moving) context.restore();
      }
      context.restore();
    }

    if (!reduced.matches && (age < 1570 || restTime < 570)) schedule();
  }

  function schedule() {
    if (!canvas.hidden && !pendingFrame) pendingFrame = requestAnimationFrame(render);
  }

  function refresh() {
    canvas.hidden = forcedColors.matches;
    root.classList.toggle('particle-interface', !canvas.hidden);
    if (canvas.hidden) {
      cancelAnimationFrame(pendingFrame);
      pendingFrame = 0;
      return;
    }

    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.ceil(width * ratio);
    canvas.height = Math.ceil(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    const textItems = textElements.map(element => {
      const item = sampleText(element);
      element.toggleAttribute('data-painted', item !== null);
      return item;
    });
    // Paint outlines before text so the edges cannot cover labels.
    items = [...frameElements.map(sampleFrame), ...textItems].filter(Boolean);
    schedule();
  }

  addEventListener('scroll', () => {
    lastScroll = performance.now();
    schedule();
  }, {passive: true});
  addEventListener('resize', refresh);
  addEventListener('pointerover', schedule, {passive: true});
  addEventListener('pointerout', schedule, {passive: true});
  addEventListener('focusin', schedule);
  addEventListener('focusout', schedule);
  reduced.addEventListener('change', schedule);
  forcedColors.addEventListener('change', refresh);
  if (document.fonts?.status === 'loading') document.fonts.ready.then(refresh);
  refresh();
})();
