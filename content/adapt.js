/* Automatic adaptation of pages dark.css has no rules for.

   Earn adds and removes hackathon pages all the time, each with its own
   colours. dark.css can only repaint what it names, so this script looks at
   the page as rendered and corrects what the theme left unreadable:

     artwork    A block drawn over a picture gets the site's own colours back.
                Its author already chose text that reads on that picture.
     surfaces   Large pale panels take the theme's panel colour.
     text       Text and icons too close to what is behind them are lightened
                or darkened, keeping their hue, until they read.
     logos      Dark transparent logos on a dark surface are inverted.

   Corrections are a data-se-adapt attribute plus --se-a-* variables; the
   matching rules are at the end of dark.css, scoped to html.se-dark, so
   turning the theme off undoes all of them at once. */
(() => {
  const ROOT = document.documentElement;
  const ATTR = 'data-se-adapt';
  const ART = 'data-se-art';
  const MEASURE = 'data-se-measure';  // no transitions inside, see dark.css
  const SKIP = '.se-toolbar, script, style, noscript, template, iframe';
  const MIN_ART = { w: 240, h: 100 };
  const MIN_PANEL = { w: 160, h: 60 };
  const INK = [13, 18, 23];
  const WHITE = [255, 255, 255];
  // Colours the theme may have changed inside artwork: token -> property.
  const PROPS = {
    fg: 'color', bg: 'backgroundColor', bi: 'backgroundImage', fl: 'filter',
    bt: 'borderTopColor', br: 'borderRightColor', bb: 'borderBottomColor', bl: 'borderLeftColor',
    fi: 'fill', st: 'stroke',
  };

  /* ── Colour maths ───────────────────────────────────────────── */
  const lum = ([r, g, b]) => {
    const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const contrast = (a, b) => {
    const x = lum(a), y = lum(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  };
  const mix = (a, b, t) => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * t);
  const over = (c, under) => mix(under, c, c[3]);
  const chroma = c => Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]);
  // Greys often carry a little blue: judge that against how bright they are.
  const isGrey = c => chroma(c) < 45 || chroma(c) < 0.4 * Math.max(c[0], c[1], c[2]);
  const css = (c, a = 1) => `rgba(${c.slice(0, 3).map(Math.round).join(', ')}, ${+a.toFixed(3)})`;

  const makeCanvas = size => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    return canvas.getContext('2d', { willReadFrequently: true });
  };
  let pixel;
  // Browsers that block canvas fingerprinting return made-up pixels.
  function canvasWorks() {
    if (pixel !== undefined) return !!pixel;
    pixel = makeCanvas(1);
    if (!pixel) return false;
    pixel.fillStyle = '#123456';
    pixel.fillRect(0, 0, 1, 1);
    const d = pixel.getImageData(0, 0, 1, 1).data;
    if (Math.abs(d[0] - 18) + Math.abs(d[1] - 52) + Math.abs(d[2] - 86) > 12) pixel = null;
    return !!pixel;
  }

  // The Tailwind palette arrives as oklch() and mixed colours as oklab() or
  // color(srgb), so those are worked out here, canvas or not.
  function convert(value) {
    const m = value.match(/^(oklch|oklab|color)\((srgb )?([^()]+)\)$/);
    if (!m || (m[1] === 'color') !== !!m[2]) return null;
    const v = m[3].split(/[\s/]+/).filter(Boolean).map(t => t === 'none' ? 0 : t.endsWith('%') ? parseFloat(t) / 100 : parseFloat(t));
    if (v.length < 3 || v.some(isNaN)) return null;
    const alpha = v[3] === undefined ? 1 : v[3];
    const byte = x => Math.round(Math.min(1, Math.max(0, x)) * 255);
    if (m[2]) return [...v.slice(0, 3).map(byte), alpha];
    let [L, a, b] = v;
    if (m[1] === 'oklch') { const h = b * Math.PI / 180; [a, b] = [a * Math.cos(h), a * Math.sin(h)]; }
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const n = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const k = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    return [...[
      4.0767416621 * l - 3.3077115913 * n + 0.2309699292 * k,
      -1.2684380046 * l + 2.6097574011 * n - 0.3413193965 * k,
      -0.0041960863 * l - 0.7034186147 * n + 1.707614701 * k,
    ].map(x => byte(x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055)), alpha];
  }

  const parsed = new Map();
  function parse(value) {
    if (parsed.has(value)) return parsed.get(value);
    let out = null;
    const m = value.match(/^rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)$/);
    if (m) out = [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]];
    else if (!(out = convert(value)) && CSS.supports('color', value) && canvasWorks()) {
      pixel.clearRect(0, 0, 1, 1);
      pixel.fillStyle = value;
      pixel.fillRect(0, 0, 1, 1);
      const d = pixel.getImageData(0, 0, 1, 1).data;
      out = [d[0], d[1], d[2], d[3] / 255];
    }
    if (parsed.size > 2000) parsed.clear();
    parsed.set(value, out);
    return out;
  }

  // The colour `fg` should have to read on `bg`. Grey text takes one of the
  // theme's own two text colours, as the site's greys do in dark.css: main for
  // near-black, muted for the lighter ones. Anything else keeps its hue and
  // moves toward white or black until it reads.
  function readable(fg, bg, need) {
    const ends = [[255, 255, 255], [0, 0, 0]].sort((a, b) => contrast(b, bg) - contrast(a, bg));
    const darken = ends[0][0] === 0;
    if (isGrey(fg)) {
      const plain = darken ? (theme.dark || lum(fg) < 0.05 ? [INK] : [theme.muted, INK]) : lum(fg) < 0.05 ? [theme.text] : lum(fg) < 0.4 ? [theme.muted, theme.text] : [theme.text];
      const found = plain.find(c => contrast(c, bg) >= need);
      if (found) return found;
    }
    // Brighten a colour to full strength before washing it out with white.
    const vivid = darken || isGrey(fg) ? fg : mix([0, 0, 0], fg, 255 / Math.max(...fg));
    for (const [from, to] of [[fg, vivid], [vivid, ends[0]]]) {
      if (from === to) continue;
      for (let t = 0.1; t < 1.01; t += 0.1) {
        const c = mix(from, to, t);
        if (contrast(c, bg) >= need + 0.05) return c;
      }
    }
    return ends[0];
  }

  /* ── Theme ──────────────────────────────────────────────────── */
  let theme = null;
  function readTheme() {
    const cs = getComputedStyle(ROOT);
    const read = (name, fallback) => {
      const probe = cs.getPropertyValue(name).trim();
      const h = probe.match(/^#([0-9a-f]{6})$/i);
      return h ? [0, 2, 4].map(i => parseInt(h[1].slice(i, i + 2), 16)) : (parse(probe) || fallback);
    };
    const bg = read('--se-bg', [13, 17, 23]).slice(0, 3);
    theme = {
      bg,
      panel: read('--se-bg2', bg).slice(0, 3),
      raised: read('--se-bg3', bg).slice(0, 3),
      border: read('--se-border', [48, 54, 61]).slice(0, 3),
      text: read('--se-text', [230, 237, 243]).slice(0, 3),
      muted: read('--se-text-muted', [160, 170, 180]).slice(0, 3),
      dark: lum(bg) < 0.2,
    };
  }

  const isPale = c => lum(c) > 0.4 && chroma(c) <= 75;
  const isPlain = c => chroma(c) < 9;   // white or grey, no hue worth keeping
  // A pale colour's counterpart in the theme: the panel, faintly tinted.
  function toPanel(c) {
    if (isPlain(c)) return theme.panel;
    const lo = Math.min(c[0], c[1], c[2]);
    const hue = [0, 1, 2].map(i => 40 + (c[i] - lo) / chroma(c) * 200);
    return mix(theme.panel, hue, 0.12);
  }

  const COLOR = /(?:rgba?|hsla?|oklch|oklab|lch|lab|color)\([^()]*\)/g;
  function readGradient(image) {
    const stops = (image.match(COLOR) || []).map(parse).filter(Boolean);
    return stops.length ? stops : null;
  }

  /* ── Artwork ────────────────────────────────────────────────── */
  const bigEnough = (r, min) => r.width >= min.w && r.height >= min.h;
  const isLine = r => Math.min(r.width, r.height) <= 4 && Math.max(r.width, r.height) >= 16;
  // A pale button is meant to stand out; only its text is looked after. A whole
  // card that can be clicked is still a panel.
  const isControl = (el, big) => el.matches('button, [role="switch"]') || (!big && el.matches('[role="button"], input, select, textarea'));
  // Progress tracks and loading placeholders; switches and dots are not as long.
  const isStrip = r => r.width >= 60 && r.width >= r.height * 5;
  const FIELD = 'input:not([type="checkbox"], [type="radio"], [type="hidden"], [type="color"], [type="range"], [type="file"]), select, textarea';
  // Something about as high as the filled box around it lies on that box, as the
  // done part of a progress bar or the slider behind a tab does.
  function liesOnTrack(el, r) {
    const track = el.parentElement, fill = parse(getComputedStyle(track).backgroundColor);
    return !!fill && fill[3] > 0.1 && track !== document.body && r.height >= track.getBoundingClientRect().height * 0.6;
  }
  // Spinners: round, with one side in another colour.
  function isSpinner(cs, r) {
    const radius = parseFloat(cs.borderTopLeftRadius) * (cs.borderTopLeftRadius.includes('%') ? r.width / 100 : 1);
    return radius >= r.width * 0.45 && Math.abs(r.width - r.height) < 2
      && new Set([cs.borderTopColor, cs.borderRightColor, cs.borderBottomColor, cs.borderLeftColor]).size > 1;
  }
  const isTall = r => r.height > Math.max(900, innerHeight * 1.3);

  // Pictures laid under text as an absolutely positioned <img>: the artwork is
  // the closest ancestor that holds the text and is no larger than the picture.
  function findCovers(root) {
    const zones = new Set();
    for (const el of root.querySelectorAll('img, video')) {
      const position = getComputedStyle(el).position;
      if (position !== 'absolute' && position !== 'fixed') continue;
      const r = el.getBoundingClientRect();
      if (!bigEnough(r, MIN_ART)) continue;
      for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) {
        const b = e.getBoundingClientRect();
        if (b.width * b.height > r.width * r.height * 1.15) break;
        if (e.textContent.trim()) { zones.add(e); break; }
      }
    }
    return zones;
  }

  /* ── Scan ───────────────────────────────────────────────────── */
  const ownText = el => {
    for (const n of el.childNodes) if (n.nodeType === 3 && n.nodeValue.trim()) return true;
    return false;
  };

  // A gradient drawn in small tiles is a line pattern, not a fill.
  function isPattern(size) {
    const m = size.match(/^([\d.]+)(px|%)/);
    return !!m && (m[2] === 'px' ? +m[1] < 200 : +m[1] < 50);
  }

  // Colour seen behind the content of an element, given what is behind it.
  function paint(cs, behind) {
    const fill = parse(cs.backgroundColor);
    return glaze(cs, fill && fill[3] ? over(fill, behind) : behind);
  }

  // The same once the fill itself, `here`, is known: adds the gradient on it.
  function glaze(cs, here) {
    const image = cs.backgroundImage;
    if (!image.includes('gradient(') || isPattern(cs.backgroundSize)) return here;
    const stops = readGradient(image);
    if (!stops) return here;
    const shown = stops.map(c => over(c, here));
    return [0, 1, 2].map(i => shown.reduce((sum, c) => sum + c[i], 0) / shown.length);
  }

  // An empty box stretched over its parent colours everything after it.
  function isLayer(el, cs, parent) {
    if (cs.position !== 'absolute' || el.textContent.trim()) return false;
    if (cs.visibility === 'hidden' || +cs.opacity < 0.05 || cs.filter.includes('blur(')) return false;
    if ((cs.maskImage || cs.webkitMaskImage || 'none') !== 'none') return false;
    const a = el.getBoundingClientRect(), b = parent.getBoundingClientRect();
    return a.width * a.height >= b.width * b.height * 0.9;
  }

  // Blocks that arrive together share their ancestors, so what is learned
  // about an ancestor is kept until the page is written to.
  let known = new Map();
  function once(name, el, compute) {
    let facts = known.get(el);
    if (!facts) known.set(el, facts = {});
    if (!(name in facts)) facts[name] = compute();
    return facts[name];
  }

  const layersIn = parent => once('layers', parent, () =>
    [...parent.children].filter(c => !c.firstElementChild && !c.firstChild && isLayer(c, getComputedStyle(c), parent)));

  // What is painted behind the content of `el`, not counting layers.
  const backdropIn = el => once('backdrop', el, () => paint(getComputedStyle(el), el.parentElement ? backdropOf(el) : theme.bg));

  // What is painted behind `el` itself.
  function backdropOf(el) {
    const parent = el.parentElement;
    if (!parent) return theme.bg;
    let behind = backdropIn(parent);
    for (const layer of layersIn(parent)) {
      if (layer.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) {
        const cs = getComputedStyle(layer);
        behind = mix(behind, paint(cs, behind), +cs.opacity);
      }
    }
    return behind;
  }

  // The outermost of `el` and its ancestors that should have been a panel or
  // artwork but has not been treated as one yet.
  const missed = el => once('missed', el, () => {
    if (!el || el === document.body || el === ROOT) return null;
    const outer = missed(el.parentElement);
    if (outer || el.hasAttribute(ATTR)) return outer;
    const cs = getComputedStyle(el);
    const fill = parse(cs.backgroundColor);
    const pale = theme.dark && !isControl(el, true) && fill && fill[3] > 0.3 && isPale(fill);
    const picture = cs.backgroundImage.includes('url(');
    return (pale && bigEnough(el.getBoundingClientRect(), MIN_PANEL))
      || (picture && bigEnough(el.getBoundingClientRect(), MIN_ART)) ? el : null;
  });

  // A change can alter the verdict on what surrounds it: a panel that was too
  // short to count, or a picture that arrived before its text. Start from the
  // outermost ancestor that would now be treated differently.
  function widen(el, added) {
    let root = el;
    if (added && el !== document.body) {
      for (let p = el.parentElement, i = 0; p && p !== document.body && i < 4; p = p.parentElement, i++) {
        if (once('size', p, () => p.getElementsByTagName('*').length) > 120) break;
        root = p;
      }
    }
    return missed(root.parentElement) || root;
  }

  function scan(root, plan) {
    const covers = findCovers(root);
    // `parent` is the text colour an ancestor is about to change: { from, to }.
    // Descendants that inherit it are still read with the old colour.
    // Returns the colour the element leaves behind its following siblings.
    const visit = (el, behind, parent) => {
      if (el.matches(SKIP)) return behind;
      // Hero slides are designed as pictures too, whatever they are made of.
      if (el.matches('[data-slot="carousel-item"]')) { plan.art.push(el); return behind; }
      const cs = getComputedStyle(el);
      const image = cs.backgroundImage;
      const clipped = (cs.webkitBackgroundClip || cs.backgroundClip || '').includes('text');
      let rect = null;
      const box = () => rect || (rect = el.getBoundingClientRect());

      const picture = image.includes('url(') && bigEnough(box(), MIN_ART);
      if (picture || covers.has(el)) {
        // Page-long pictures would leave the whole page light, so those are
        // dimmed with the theme background instead.
        if (!isTall(box())) { plan.art.push(el); return behind; }
        if (picture) {
          const veil = css(theme.bg, 0.88);
          plan.set(el, 'bi', `linear-gradient(${veil}, ${veil}), ${image}`);
          behind = theme.bg;
        }
      }

      const fill = parse(cs.backgroundColor);
      let here = fill && fill[3] ? over(fill, behind) : behind;
      if (theme.dark && !clipped && el !== document.body) {
        const big = bigEnough(box(), MIN_PANEL);
        if (fill && fill[3] > 0.3 && isPale(fill) && !isControl(el, big)) {
          let to = null;
          if (big) to = toPanel(fill);
          else if (isLine(box())) to = liesOnTrack(el, box()) ? null : theme.border;
          // Labels, pills, icon tiles, field frames and strips. Other empty ones
          // may be dots or switches, and a picture may need the pale ground.
          else if (!needsPale(el, box()) && (hasWords(el) || el.querySelector('svg') || (box().width >= 60 && el.querySelector(FIELD))
            || (isStrip(box()) && !el.querySelector('img, video, canvas') && !liesOnTrack(el, box())))) to = isPlain(fill) ? theme.raised : toPanel(fill);
          if (to) {
            plan.set(el, 'bg', css(to, fill[3]));
            here = over([...to, fill[3]], behind);
          }
        }
        // Rules drawn as thin filled boxes in near-black
        if (fill && fill[3] > 0.5 && !el.childNodes.length && lum(here) <= lum(behind) && lum(behind) < 0.2 && isLine(box())) {
          plan.set(el, 'bg', css(theme.text, 0.6));
        }
        if (image.includes('gradient(') && !image.includes('url(') && bigEnough(box(), MIN_PANEL)) {
          const stops = readGradient(image);
          const pattern = isPattern(cs.backgroundSize);
          if (stops && stops.some(c => c[3] > 0.3 && isPale(c))) {
            // Thin repeating lines have to stay visible against the panel.
            plan.set(el, 'bi', image.replace(COLOR, token => {
              const c = parse(token);
              if (!c || !isPale(c)) return token;
              return css(pattern ? mix(theme.panel, theme.border, 0.45) : toPanel(c), c[3]);
            }));
          }
          if (stops && !pattern) {
            const shown = stops.map(c => over(isPale(c) ? [...toPanel(c), c[3]] : c, here));
            here = [0, 1, 2].map(i => shown.reduce((sum, c) => sum + c[i], 0) / shown.length);
          }
        } else if (image.includes('gradient(') && !image.includes('url(')) {
          here = glaze(cs, here);
        }
        const edged = isLine(box()) || (box().width >= 24 && el.tagName !== 'IMG' && !isSpinner(cs, box()));
        if (edged) for (const [key, side] of [['bt', 'Top'], ['br', 'Right'], ['bb', 'Bottom'], ['bl', 'Left']]) {
          if (!parseFloat(cs[`border${side}Width`])) continue;
          const c = parse(cs[`border${side}Color`]);
          if (c && c[3] > 0.3 && isPale(c)) plan.set(el, key, css(theme.border));
        }
      } else if (!clipped && !picture) here = paint(cs, behind);

      const tag = el.tagName;
      if (tag === 'IMG') { plan.images.push([el, here]); return behind; }
      const svg = tag === 'svg';
      const inherits = parent && cs.color === parent.from;
      let change = inherits ? parent : null;
      if ((svg || ownText(el)) && !clipped) {
        const fg = parse(cs.color);
        const shown = cs.webkitTextFillColor ? parse(cs.webkitTextFillColor) : fg;
        if (fg && fg[3] > 0.25 && (!shown || shown[3] > 0.25)) {
          const size = parseFloat(cs.fontSize);
          const large = size >= 24 || (size >= 18.6 && +cs.fontWeight >= 700);
          // Disabled controls are meant to look faint, but not to vanish.
          const faint = el.closest('button:disabled, input:disabled, select:disabled, textarea:disabled, [aria-disabled="true"]');
          const goal = large || faint ? 3 : 4.5;
          const need = svg ? 3 : goal;
          const now = over(fg, here);
          let to = null;
          // dark.css gives white text the theme's colour, which suits the theme's
          // own surfaces. On the site's coloured or dark fills white reads better.
          const poor = contrast(now, here) < need;
          if ((poor || chroma(here) > 60) && css(now) === css(theme.text) && contrast(WHITE, here) >= need
            && contrast(WHITE, here) > contrast(now, here)) to = WHITE;
          else if (poor) to = readable(now, here, goal);
          // Fine as it is, but the inherited change would spoil it: keep it.
          else if (inherits && contrast(parent.to, here) < need) to = now;
          if (to) {
            plan.set(el, 'fg', css(to));
            change = { from: cs.color, to };
          }
        }
      }
      if (svg) { scanSvg(el, here, plan); return behind; }
      let under = here;
      for (const child of el.children) {
        const left = visit(child, under, change);
        if (left === under) continue;
        const style = getComputedStyle(child);
        if (isLayer(child, style, el)) under = mix(under, left, +style.opacity);
      }
      return here;
    };
    visit(root, backdropOf(root), null);
  }

  // How many shapes of an icon would vanish on `behind`, and how many would not.
  function tally(svg, behind) {
    let dark = 0, other = 0;
    for (const shape of svg.querySelectorAll('path, rect, circle, ellipse, polygon, polyline, line, text')) {
      if (shape.closest('defs, clipPath, mask')) continue;
      const cs = getComputedStyle(shape);
      for (const value of [cs.fill, cs.stroke]) {
        if (value === 'none') continue;
        const c = value.startsWith('url(') ? null : parse(value);
        if (c && !c[3]) continue;
        if (c && value !== cs.color && contrast(c, behind) < 1.8) dark++; else other++;
      }
    }
    return { dark, other };
  }

  // Icons whose shapes carry their own dark colours ignore `color`.
  function scanSvg(svg, behind, plan) {
    if (lum(behind) > 0.2) return;
    const { dark, other } = tally(svg, behind);
    if (dark && !other) plan.set(svg, 'fl', 'invert(1) hue-rotate(180deg)');
  }

  // Text besides the titles of icons
  const hasWords = el => [...el.querySelectorAll('svg')].reduce((n, svg) => n - svg.textContent.trim().length, el.textContent.trim().length) > 0;

  // A small tile keeps its pale ground when its icon is a logo with both dark and
  // coloured parts, which inverting would spoil, or a <use> that cannot be read.
  function needsPale(el, r) {
    const svg = r.width < MIN_PANEL.w && el.querySelector('svg');
    if (!svg) return false;
    if (svg.querySelector('use')) return !hasWords(el);
    const { dark, other } = tally(svg, theme.raised);
    return !!(dark && other);
  }

  /* ── Logos ──────────────────────────────────────────────────── */
  const samples = new Map();
  // Share of transparent, dark and light area in a picture. Only pictures the
  // page already shows are read, from the same address, so the browser cache
  // normally answers. A host that forbids reading gives null.
  function sample(url) {
    if (!samples.has(url)) {
      samples.set(url, new Promise(resolve => {
        if (!canvasWorks()) { resolve(null); return; }
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onerror = () => resolve(null);
        img.onload = () => {
          try {
            const n = 32, cx = makeCanvas(n);
            cx.drawImage(img, 0, 0, n, n);
            const d = cx.getImageData(0, 0, n, n).data;
            let ink = 0, dark = 0, light = 0;
            for (let i = 0; i < d.length; i += 4) {
              const a = d[i + 3] / 255;
              const l = lum([d[i], d[i + 1], d[i + 2]]);
              ink += a;
              if (l < 0.06) dark += a; else if (l > 0.35) light += a;
            }
            resolve(ink ? { clear: 1 - ink / (n * n), dark: dark / ink, light: light / ink } : null);
          } catch (e) { resolve(null); }
        };
        img.src = url;
      }));
    }
    return samples.get(url);
  }

  async function adaptImage(img, behind) {
    // Images still loading report in later; see the load listener below.
    if (!img.complete || !img.naturalWidth) return;
    const src = img.currentSrc || img.src;
    if (!src || lum(behind) > 0.2) return;
    // Not logos on a clear ground: photos, token icons, tiny avatars. Skipping
    // them here saves reading them at all.
    if (/\.jpe?g(?:$|\?)/i.test(src) || src.includes('/api/')) return;
    const box = img.getBoundingClientRect();
    if (box.height < 14 || Math.max(box.width, box.height) < 24) return;
    const s = await sample(src);
    if (!s || !img.isConnected || (img.currentSrc || img.src) !== src) return;
    if (s.clear < 0.15 || getComputedStyle(img).filter !== 'none') return;
    if (s.dark > 0.5 && s.light < 0.2) mark(img, 'fl', 'invert(1) hue-rotate(180deg)');
    else {
      // A dark wordmark beside a bright symbol: inverting would spoil the
      // symbol, so the logo gets the white ground it was drawn for.
      if (s.dark > 0.2 && box.height <= 64 && box.width >= box.height * 1.8) mark(img, 'pl', '#fff');
    }
  }

  /* ── Apply ──────────────────────────────────────────────────── */
  function mark(el, key, value) {
    const tokens = new Set((el.getAttribute(ATTR) || '').split(' ').filter(Boolean));
    tokens.add(key);
    el.style.setProperty(`--se-a-${key}`, value);
    el.setAttribute(ATTR, [...tokens].join(' '));
  }

  function unmark(root) {
    const list = [...root.querySelectorAll(`[${ATTR}], [${ART}]`)];
    if (root.matches(`[${ATTR}], [${ART}]`)) list.push(root);
    for (const el of list) {
      for (const key of (el.getAttribute(ATTR) || '').split(' ')) el.style.removeProperty(`--se-a-${key}`);
      el.removeAttribute(ATTR);
      el.removeAttribute(ART);
    }
  }

  const snapshot = el => {
    const cs = getComputedStyle(el), out = {};
    for (const key in PROPS) out[key] = cs[PROPS[key]];
    return out;
  };

  // Read the site's own colours by lifting the theme for one style pass. No
  // frame is painted in between, and transitions are held off everywhere.
  function restoreArt(zones) {
    const els = zones.flatMap(z => [z, ...z.querySelectorAll('*')]).filter(el => !el.matches(SKIP));
    const themed = els.map(snapshot);
    ROOT.setAttribute(MEASURE, '');
    ROOT.classList.remove('se-dark');
    const own = els.map(snapshot);
    ROOT.classList.add('se-dark');
    els.forEach((el, i) => {
      for (const key in PROPS) if (own[i][key] !== themed[i][key]) mark(el, key, own[i][key]);
    });
    for (const z of zones) z.setAttribute(ART, '');
  }

  // `soft`: movement and fades under the pointer play on, see dark.css.
  function run(roots, soft) {
    const writes = [];
    const plan = { art: [], images: [], set: (el, key, value) => writes.push([el, key, value]) };
    for (const root of roots) root.setAttribute(MEASURE, soft ? 'soft' : '');
    try {
      roots.forEach(unmark);
      known = new Map();
      for (const root of roots) scan(root, plan);
      for (const w of writes) mark(...w);
      // After the writes, so that colours inherited from them are undone too.
      if (plan.art.length) restoreArt(plan.art);
      // Settle every style before transitions come back. A layout read is
      // needed: Firefox restyles only the element getComputedStyle() is asked
      // about, and the rest would then fade in from the light colours.
      void document.body.offsetHeight;
    } finally {
      ROOT.classList.add('se-dark');
      ROOT.removeAttribute(MEASURE);
      for (const root of roots) root.removeAttribute(MEASURE);
    }
    for (const [img, behind] of plan.images) adaptImage(img, behind);
  }

  /* ── Scheduling ─────────────────────────────────────────────── */
  const dirty = new Set();   // elements to look at again
  const fresh = new Set();   // those of them that were just added
  let hoverOnly = true;      // nothing but the pointer or focus has moved
  let timer = null;
  let frame = 0;
  const active = () => ROOT.classList.contains('se-dark') && document.body;

  function flush() {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    timer = null;
    frame = 0;
    const soft = hoverOnly;
    hoverOnly = true;
    if (!active()) { dirty.clear(); fresh.clear(); return; }
    readTheme();
    known = new Map();
    const roots = new Set();
    for (const el of dirty) {
      if (!el.isConnected || el.closest(SKIP)) continue;
      let root = widen(el, fresh.has(el));
      // What a layer looks like decides how the text beside it reads.
      if (root !== document.body && isLayer(root, getComputedStyle(root), root.parentElement)) root = root.parentElement;
      roots.add(root.closest(`[${ART}]`) || root);
    }
    dirty.clear();
    fresh.clear();
    const list = [...roots].filter(el => {
      for (let p = el.parentElement; p; p = p.parentElement) if (roots.has(p)) return false;
      return true;
    });
    if (list.length) run(list, soft);
    known = new Map();
    observer.takeRecords();
    rootObserver.takeRecords();
  }

  function queue(el, delay = 80, hover = false) {
    dirty.add(el);
    if (!hover) hoverOnly = false;
    if (timer === null) timer = setTimeout(flush, delay);
  }

  // New content is corrected before the browser draws it. The timer covers
  // background tabs, which draw no frames.
  function queueNew(el) {
    fresh.add(el);
    queue(el, 200);
    if (!frame) frame = requestAnimationFrame(flush);
  }

  // The part of a style attribute that matters here. Leaves out animated
  // transforms and this script's own variables.
  const inlineColours = style => ((style || '').match(/(?:^|;)\s*(?:color|background(?:-color|-image)?|border(?:-top|-right|-bottom|-left)?(?:-color)?|fill|stroke|visibility|display)\s*:[^;]*/g) || []).join();

  const hasText = nodes => [...nodes].some(n => n.nodeType === 3 && n.nodeValue.trim());

  const observer = new MutationObserver(records => {
    if (!active()) return;
    const cleared = new Set();   // had text a moment ago
    for (const r of records) {
      if (r.type === 'childList') {
        for (const n of r.addedNodes) if (n.nodeType === 1) queueNew(n);
        // Text put into an element that had none. A counter that only swaps its
        // text keeps its colours, so it is not read again on every tick.
        if (hasText(r.removedNodes)) cleared.add(r.target);
        else if (hasText(r.addedNodes) && !cleared.has(r.target)) queueNew(r.target);
      } else if (r.type === 'characterData') {
        if (r.oldValue.trim()) cleared.add(r.target);
        else if (r.target.nodeValue.trim() && r.target.parentElement && !cleared.has(r.target)) queueNew(r.target.parentElement);
      } else if (r.target !== document.body) {
        if (r.attributeName === 'style') {
          const now = r.target.getAttribute('style') || '';
          // The page may replace the whole attribute, corrections included.
          const wiped = r.target.hasAttribute(ATTR) && !now.includes('--se-a-');
          if (!wiped && inlineColours(r.oldValue) === inlineColours(now)) continue;
        }
        // Styles may be animated frame by frame, so those wait a little longer.
        queue(r.target, r.attributeName === 'style' ? 250 : 80);
      }
    }
  });

  // Buttons, rows and options may turn pale under the pointer, so they are read
  // again on the way in and on the way out, each one the pointer is inside.
  const HOVER = 'a, button, li, tr, label, [role="button"], [role="tab"], [role="option"], [role="menuitem"], [class*="hover:"], .group, [class*="group/"]';
  const FOCUS = '[class*="focus:bg-"], [class*="focus:text-"]';
  let hovered = [];
  function hover(now) {
    if (!active()) { hovered = []; return; }
    for (const el of [...hovered.filter(h => !now.includes(h)), ...now.filter(n => !hovered.includes(n))]) {
      // Reading a container of thousands would be felt as a hitch.
      if (!el.closest(`[${ART}]`) && el.getElementsByTagName('*').length < 1500) queue(el, 30, true);
    }
    hovered = now;
  }
  function onPointer(e) {
    if (e.pointerType !== 'mouse') return;
    const now = [];
    for (let el = e.target.closest ? e.target.closest(HOVER) : null; el && el !== document.body; el = el.parentElement && el.parentElement.closest(HOVER)) now.push(el);
    hover(now);
  }
  // A layer that fades or slides in behind a label is still on its way when the
  // pointer has just arrived, so the label is read again once it has settled.
  const MOVES = /^(?:opacity|transform|translate|scale|width|height)$/;
  function onSettled(e) {
    const el = e.target;
    if (!active() || !MOVES.test(e.propertyName) || !el.parentElement || el.textContent.trim() || el.closest(`[${ART}]`)) return;
    if (getComputedStyle(el).position === 'absolute') queue(el.parentElement, 0, true);
  }
  function onFocus(e) {
    if (active() && e.target.matches && e.target.matches(FOCUS) && !e.target.closest(`[${ART}]`)) queue(e.target, 30, true);
  }

  // Theme switched, or its colours changed. Wait out the .18s fade so that
  // half-way colours are not measured.
  const signature = () => [...ROOT.classList].filter(c => c.startsWith('se-')).sort().join() + ['--se-bg', '--se-bg2', '--se-bg3', '--se-border', '--se-text', '--se-text-muted', '--se-accent']
    .map(k => ROOT.style.getPropertyValue(k)).join();
  let lastSignature = '';
  let themeTimer = null;
  function rescan(delay) {
    clearTimeout(themeTimer);
    themeTimer = setTimeout(() => { if (active()) queue(document.body, 0); }, delay);
  }
  const rootObserver = new MutationObserver(() => {
    const now = signature();
    if (now === lastSignature) return;
    lastSignature = now;
    rescan(220);
  });

  function start() {
    lastSignature = signature();
    observer.observe(document.body, { childList: true, subtree: true, characterData: true, characterDataOldValue: true, attributes: true, attributeOldValue: true,
      attributeFilter: ['class', 'style', 'src', 'data-state', 'hidden', 'disabled', 'aria-disabled', 'aria-selected', 'data-highlighted'] });
    rootObserver.observe(ROOT, { attributes: true, attributeFilter: ['class', 'style'] });
    // load does not bubble, but it can be captured
    document.addEventListener('load', e => {
      if (e.target.tagName === 'IMG' && active()) { fresh.add(e.target); queue(e.target); }
    }, true);
    document.addEventListener('pointerover', onPointer, { passive: true });
    ROOT.addEventListener('pointerleave', () => hover([]), { passive: true });   // out of the window
    document.addEventListener('transitionend', onSettled);
    document.addEventListener('transitioncancel', onSettled);
    document.addEventListener('focusin', onFocus);
    document.addEventListener('focusout', onFocus);
    // Phones also report a resize whenever the address bar slides away.
    let width = innerWidth;
    window.addEventListener('resize', () => {
      if (innerWidth !== width) { width = innerWidth; rescan(300); }
    });
    // The first scan sees a page still arriving; look again when it is whole,
    // once the browser has a quiet moment (Safari cannot tell, so just later).
    if (document.readyState !== 'complete') window.addEventListener('load', () => {
      if (window.requestIdleCallback) requestIdleCallback(() => rescan(0), { timeout: 2000 });
      else rescan(500);
    });
    if (active()) queueNew(document.body);
  }

  // Start with the first piece of <body>, not when the whole page has arrived,
  // so pale panels are not seen before they are corrected.
  if (document.body) start();
  else {
    new MutationObserver((_, waiting) => {
      if (document.body) { waiting.disconnect(); start(); }
    }).observe(ROOT, { childList: true });
  }
})();
