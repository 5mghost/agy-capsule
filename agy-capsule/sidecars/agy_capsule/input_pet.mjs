// Input pet: a small pixel-art character (or the user's own pictures) peeking over the top-right edge of the
// main input box. It follows the conversation: idle, working, done, error and asleep.
import { createHash } from 'node:crypto';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { createWallpaperStore } from './launch_panel.mjs';

export const PET_STATES = ['idle', 'running', 'done', 'failed', 'sleeping'];
export const PET_IMAGE_MAX_BYTES = 2 * 1024 * 1024;

// One picture per state, kept beside settings.json as pet-<state>.<ext>.
export function createPetImageStore(directory = join(homedir(), '.gemini', 'config', 'agy-capsule')) {
  const stores = Object.fromEntries(PET_STATES.map(state => [state, createWallpaperStore(directory, 'pet-' + state, PET_IMAGE_MAX_BYTES)]));
  return {
    read(state) { return stores[state]?.read() ?? null; },
    save(state, dataUrl) { return stores[state] ? stores[state].save(dataUrl) : { error: 'state' }; },
    remove(state) { stores[state]?.remove(); },
    present() { return PET_STATES.filter(state => stores[state].read()); },
  };
}

// What the page needs: wording, size and which custom pictures exist (by content key).
export function buildPetView({ prefs = {}, presentation, images = {} }) {
  const t = presentation.dictionaries[prefs.language] || presentation.dictionaries.en;
  const label = key => t[key] ?? presentation.dictionaries.en[key] ?? key;
  const custom = prefs.inputPetKind === 'custom';
  return {
    size: Number(prefs.inputPetSize) || 56,
    kind: custom ? 'custom' : 'sprite',
    sprite: SPRITE,
    images: custom ? Object.fromEntries(Object.entries(images).map(([state, image]) => [state, image.key])) : {},
    labels: Object.fromEntries(PET_STATES.map(state => [state, label('pet_' + state)])),
  };
}

export const petSignature = view => createHash('sha256').update(JSON.stringify(view)).digest('hex').slice(0, 16);

export const INPUT_PET_CSS = `
:host{all:initial;position:absolute;z-index:6;display:block;pointer-events:none}
.pet{position:relative;width:100%;pointer-events:auto;cursor:pointer;-webkit-tap-highlight-color:transparent}
.pet svg{display:block;width:100%;height:auto;overflow:visible;image-rendering:pixelated}
.pet img{display:block;width:100%;height:auto;object-fit:contain;transform-origin:50% 100%}
.head,.eyes,.zz,.drop,.heart,.spark,.img{transform-box:fill-box}
.head{transform-origin:50% 100%}
.eyes{transform-origin:50% 50%}
.open,.happy,.shut,.half,.zz,.drop,.heart,.frown,.spark{opacity:0}
.st-running .spark{opacity:1}
.st-failed .mouth{opacity:0}.st-failed .frown{opacity:1}
.st-idle .open,.st-running .open{opacity:1}
.st-done .happy{opacity:1}
.st-sleeping .shut{opacity:1}
.st-failed .half,.st-failed .drop{opacity:1}
.st-sleeping .zz{opacity:1}
.tip{position:absolute;right:0;bottom:calc(100% + 4px);white-space:nowrap;font:11px/1.4 system-ui,sans-serif;padding:3px 9px;border-radius:999px;
  background:var(--tip-bg,#fff);color:var(--tip-fg,#333);box-shadow:0 2px 10px rgba(0,0,0,.14);opacity:0;transform:translateY(3px);transition:opacity .15s,transform .15s;pointer-events:none}
.pet:hover .tip,.pet:focus-visible .tip{opacity:1;transform:none}
.pet:focus-visible{outline:none}
@media (prefers-reduced-motion:no-preference){
  .st-idle .eyes{animation:blink 4.6s infinite}
  .st-idle .head{animation:breathe 3.6s ease-in-out infinite}
  .st-running .spark{animation:twinkle .5s steps(2) infinite}
  .st-running .head{animation:bob .5s steps(1,end) infinite}
  .st-done .head,.st-done .img{animation:hop .5s ease-out 2}
  .st-failed .drop{animation:drip 1.8s ease-in infinite}
  .st-sleeping .head{animation:breathe 5s ease-in-out infinite}
  .st-sleeping .zz{animation:float 3s ease-in-out infinite}
  .st-running .img{animation:bob .64s ease-in-out infinite}
  .st-idle .img{animation:breathe 3.6s ease-in-out infinite}
  .poke .head,.poke .img{animation:hop .4s ease-out 1}
  .poke .heart{animation:heart .9s ease-out 1}
}
@keyframes blink{0%,94%,100%{transform:scaleY(1)}97%{transform:scaleY(.1)}}
@keyframes twinkle{0%{opacity:1}100%{opacity:.15}}
@keyframes breathe{0%,100%{transform:scale(1)}50%{transform:scale(1.03,.98)}}
@keyframes bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-2.67px)}}
@keyframes hop{0%,100%{transform:translateY(0)}40%{transform:translateY(-7px)}}
@keyframes drip{0%{transform:translateY(-2px);opacity:0}30%{opacity:1}100%{transform:translateY(5px);opacity:0}}
@keyframes float{0%{transform:translate(0,2px);opacity:0}30%{opacity:1}100%{transform:translate(3px,-6px);opacity:0}}
@keyframes heart{0%{transform:translateY(2px) scale(.6);opacity:0}30%{opacity:1}100%{transform:translateY(-9px) scale(1);opacity:0}}
`;

// The built-in sprite: a hand-placed 24×20 pixel chibi of the Gemini-themed character art
// (cat ears, welding visor, star hair clip, red and gold eyes). The input box's top edge crosses
// its gloves, which hold on to the edge; everything above it is the head peeking over.
export const SPRITE = { width: 24, height: 20, edge: 17.4 };
const PALETTE = {
  O: '#2a2350', E: '#6064e2', I: '#f3a6c0', H: '#6b6ff0', h: '#4c4fc9', L: '#a0a8ff', K: '#c48cf0',
  M: '#8d93a8', m: '#4b5063', V: '#8a5cf5', v: '#cdaaff', S: '#ffe3d6', s: '#f2c4b6',
  T: '#ffd76a', t: '#7fe3e0', G: '#3f3f55', g: '#b9bcc6', B: '#ff9fb2', W: '#ffffff',
  R: '#e2445c', r: '#9b2140', Y: '#f0b43a', y: '#a8701c', D: '#8cc4f5', Z: '#6064e2', P: '#f06b7c', X: '#ffd76a',
};
const SPRITE_ROWS = [
  '..OO................OO..',
  '.OEEO......OOOO....OEEO.',
  '.OEIEO...OOmmmmOO.OEIEO.',
  '.OEIIEOOOMMMMMMMMOEIIEO.',
  '.OEIIHOMVVVVVVVVVVMOIEO.',
  '.OHEHHOMvvVVVVVVVVMOHHO.',
  '.OHHHHHOMMMMMMMMMMOTTHO.',
  'OHHLLHHHOOOOOOOOOOTttTO.',
  'OHLLHHHHHHHHHhHHHHHTTHO.',
  'OHLHHHhHHHHHHHhHHHHhHHHO',
  'OHHHHhSSSHHHHHSSShHHHHHO',
  'OHHHhSSSSSSHHSSSSSShHHHO',
  'OHHHSSSSSSSSSSSSSSSSHHKO',
  'OHHhSSSSSSSSSSSSSSSShHKO',
  'OHHhSSSSSSSSSSSSSSSShHKO',
  '.OHHSSSSSSSSSSSSSSSSHKO.',
  '.OHhhSSSSSSSSSSSSSSShKO.',
  '.GGGGGs...........gggggO',
  'GGGGGGG..........ggggggg',
  '.GGGGG............ggggg.',
];
// Face and effect layers, switched by mood: { colour: [[x, y], …] }.
const SPRITE_LAYERS = {
  open: { O: [[5, 11], [6, 11], [7, 11], [8, 11], [15, 11], [16, 11], [17, 11], [18, 11]],
    W: [[6, 12], [16, 12]], R: [[7, 12], [6, 13], [7, 13]], r: [[8, 12], [8, 13]], Y: [[17, 12], [16, 13], [17, 13]], y: [[18, 12], [18, 13]] },
  happy: { O: [[5, 13], [6, 12], [7, 12], [8, 13], [15, 13], [16, 12], [17, 12], [18, 13]] },
  shut: { O: [[5, 12], [6, 13], [7, 13], [8, 12], [15, 12], [16, 13], [17, 13], [18, 12]] },
  half: { O: [[5, 10], [6, 10], [7, 11], [8, 11], [18, 10], [17, 10], [16, 11], [15, 11], [6, 12], [7, 12], [16, 12], [17, 12]],
    R: [[6, 13], [7, 13]], Y: [[16, 13], [17, 13]] },
  mouth: { O: [[10, 15], [11, 16], [12, 16], [13, 15]] },
  frown: { O: [[10, 16], [11, 15], [12, 15], [13, 16]] },
  blush: { B: [[5, 14], [6, 14], [17, 14], [18, 14]] },
  drop: { D: [[25, 8], [24, 9], [25, 9], [26, 9], [25, 10]] },
  zz: { Z: [[23, -5], [24, -5], [25, -5], [26, -5], [25, -4], [24, -3], [23, -2], [24, -2], [25, -2], [26, -2], [27, -10], [28, -10], [29, -10], [28, -9], [27, -8], [28, -8], [29, -8]] },
  heart: { P: [[10, -4], [11, -4], [13, -4], [14, -4], [9, -3], [10, -3], [11, -3], [12, -3], [13, -3], [14, -3], [15, -3], [10, -2], [11, -2], [12, -2], [13, -2], [14, -2], [11, -1], [12, -1], [13, -1], [12, 0]] },
  spark: { X: [[-2, 5], [-3, 6], [-2, 6], [-1, 6], [-2, 7], [26, 13], [25, 14], [26, 14], [27, 14], [26, 15]] },
};
function pixelSvg() {
  const unit = 64 / SPRITE.width, height = SPRITE.height * unit;
  const rect = (x, y, w, fill) => `<rect x="${(x * unit).toFixed(2)}" y="${(y * unit).toFixed(2)}" width="${(w * unit + 0.05).toFixed(2)}" height="${(unit + 0.05).toFixed(2)}" fill="${fill}"/>`;
  let body = '', hands = '';
  SPRITE_ROWS.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] === '.') continue;
      let w = 1;
      while (row[x + w] === row[x]) w++;
      // The gloves stay on the edge while the head moves.
      if (y >= Math.floor(SPRITE.edge)) hands += rect(x, y, w, PALETTE[row[x]]);
      else body += rect(x, y, w, PALETTE[row[x]]);
      x += w - 1;
    }
  });
  const layer = name => `<g class="${name}">${Object.entries(SPRITE_LAYERS[name]).map(([k, pixels]) => pixels.map(([x, y]) => rect(x, y, 1, PALETTE[k])).join('')).join('')}</g>`;
  return `<svg viewBox="0 0 64 ${height.toFixed(2)}" shape-rendering="crispEdges" aria-hidden="true">
${layer('zz')}${layer('heart')}${layer('spark')}
<g class="head">${body}${layer('blush')}<g class="eyes">${layer('open')}${layer('happy')}${layer('shut')}${layer('half')}</g>${layer('mouth')}${layer('frown')}${layer('drop')}</g><g class="hands">${hands}</g>
</svg>`;
}
export const PET_SPRITE_SVG = pixelSvg();
// The same pixels, for tools that export the desktop pet frames (scripts/render-pet-assets.py).
export const SPRITE_ART = { rows: SPRITE_ROWS, layers: SPRITE_LAYERS, palette: PALETTE };

// Runs in the host page; serialized into the deck bundle, so it uses no imports.
export function createInputPetRuntime(cssText, spriteSvg) {
  let view = null, sig = '', images = {};
  let host = null, container = null, restorePosition = null, resize = null, rendered = '';
  let lastRunning = new Map(), doneUntil = 0, pokeTimer = 0, currentBox = null, currentState = 'idle';
  const SLEEP_AFTER_MS = 10 * 60_000;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const remove = () => {
    resize?.disconnect();
    resize = null;
    host?.remove();
    host = null;
    if (container && restorePosition !== null) container.style.position = restorePosition;
    container = null;
    restorePosition = null;
    rendered = '';
    currentBox = null;
  };
  const darkAt = el => {
    for (let node = el; node && node !== document.documentElement; node = node.parentElement) {
      const match = getComputedStyle(node).backgroundColor.match(/rgba?\(([^)]+)\)/);
      if (!match) continue;
      const [r, g, b, a = 1] = match[1].split(/[ ,/]+/).filter(Boolean).map(Number);
      if (a > 0.5) return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 < 0.5;
    }
    return matchMedia('(prefers-color-scheme: dark)').matches;
  };
  // The conversation's own record decides the mood; "done" is the moment a running turn ends cleanly.
  const stateOf = (data, conversationId) => {
    const now = Date.now();
    const running = data?.turnSpeed?.hasActiveStep === true;
    const failed = !running && data?.requestError?.kind && data.requestError.kind !== 'none';
    const was = lastRunning.get(conversationId);
    lastRunning.set(conversationId, running);
    if (lastRunning.size > 20) lastRunning.delete(lastRunning.keys().next().value);
    if (was && !running && !failed) doneUntil = now + 2600;
    if (running) return 'running';
    if (failed) return 'failed';
    if (now < doneUntil) return 'done';
    const last = Number(data?.lastStepEpochMs) || 0;
    if (last && now - last > SLEEP_AFTER_MS) return 'sleeping';
    return 'idle';
  };
  const place = () => {
    if (!host || !currentBox?.isConnected) return;
    const area = container.getBoundingClientRect(), box = currentBox.getBoundingClientRect();
    const size = view.size, height = size * view.sprite.height / view.sprite.width;
    host.style.width = size + 'px';
    host.style.left = Math.round(box.right - area.left - size - 22 + container.scrollLeft) + 'px';
    host.style.top = Math.round(box.top - area.top - height * view.sprite.edge / view.sprite.height + container.scrollTop) + 'px';
  };
  const markup = (state, dark) => {
    const picture = view.kind === 'custom' ? (images[state] || images.idle || '') : '';
    const body = picture ? `<img class="img" alt="" src="${picture}">` : spriteSvg;
    const tipColors = dark ? '--tip-bg:#2b2a30;--tip-fg:#eee' : '--tip-bg:#fff;--tip-fg:#333';
    return `<style>${cssText}</style><div class="pet st-${state}${dark ? ' dark' : ''}" style="${tipColors}" tabindex="0" role="img" aria-label="${esc(view.labels[state])}"><span class="tip">${esc(view.labels[state])}</span>${body}</div>`;
  };
  function sync(entry) {
    const box = entry?.footer?.closest?.('[data-testid="agent-input-box"]');
    if (!view || !box) { remove(); return; }
    const owner = box.closest('[data-media-drop-scope]') || entry.view || box.parentElement;
    if (container !== owner) {
      remove();
      container = owner;
      if (getComputedStyle(container).position === 'static') { restorePosition = container.style.position; container.style.position = 'relative'; }
    }
    if (!host?.isConnected) {
      host = document.createElement('div');
      host.setAttribute('data-agy-input-pet', '');
      host.attachShadow({ mode: 'open' });
      // A poke makes it hop and float a heart; it has no other effect.
      host.shadowRoot.addEventListener('click', () => {
        const pet = host?.shadowRoot.querySelector('.pet');
        if (!pet) return;
        pet.classList.remove('poke');
        void pet.offsetWidth;
        pet.classList.add('poke');
        clearTimeout(pokeTimer);
        pokeTimer = setTimeout(() => host?.shadowRoot.querySelector('.pet')?.classList.remove('poke'), 900);
      });
      container.appendChild(host);
      rendered = '';
      resize?.disconnect();
      resize = new ResizeObserver(place);
      resize.observe(container);
    }
    if (currentBox !== box) { currentBox = box; resize?.observe(box); }
    currentState = stateOf(entry.data, entry.conversationId || '');
    const dark = darkAt(box);
    const key = [sig, currentState, dark].join('|');
    if (key !== rendered) {
      const pet = host.shadowRoot.querySelector('.pet');
      if (pet && rendered.split('|')[0] === sig && rendered.split('|')[2] === String(dark) && view.kind !== 'custom') {
        // Same picture set: switch the mood in place so running animations stay smooth.
        pet.className = pet.className.replace(/\bst-\w+/, 'st-' + currentState);
        pet.setAttribute('aria-label', view.labels[currentState]);
        pet.querySelector('.tip').textContent = view.labels[currentState];
      } else {
        host.shadowRoot.innerHTML = markup(currentState, dark);
      }
      rendered = key;
    }
    place();
  }
  return {
    sync,
    apply(next, nextImages, nextSig) {
      view = next && typeof next === 'object' ? next : null;
      images = {};
      for (const [state, url] of Object.entries(nextImages || {})) if (typeof url === 'string' && url.startsWith('data:image/')) images[state] = url;
      sig = view ? String(nextSig || '') : '';
      rendered = '';
      if (!view) remove();
      return true;
    },
    state() { return { sig, mood: currentState }; },
    dispose() { view = null; clearTimeout(pokeTimer); remove(); },
  };
}
