import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  HUD_LAYOUT_MODES,
  DEFAULT_HUD_LAYOUT_MODE,
  normalizeHudLayoutMode,
  rectsOverlap,
  hudLayoutPlaceAndVerify,
} from '../runtime/hud-layout-mode.js';
import { hudInstanceSyncHorizontalBounds } from '../runtime/hud-instance-events.js';

function createMockElement(tag, { attrs = {}, rect, style = {}, computed = {}, clientWidth, scrollWidth } = {}) {
  const attrMap = new Map(Object.entries(attrs));
  const children = [];
  const el = {
    nodeType: 1,
    tagName: tag.toUpperCase(),
    parentElement: null,
    parentNode: null,
    children,
    style: {
      ...style,
      setProperty(k, v) {
        this[k] = v;
      },
    },
    classList: {
      _set: new Set((attrs.class || '').split(/\s+/).filter(Boolean)),
      contains(c) {
        return this._set.has(c);
      },
      add(c) {
        this._set.add(c);
      },
    },
    _rect: rect || { left: 0, top: 0, width: 0, height: 0, right: 0, bottom: 0 },
    _computed: computed,
    _clientWidth: clientWidth,
    _scrollWidth: scrollWidth,
    get clientWidth() {
      return this._clientWidth ?? this._rect.width;
    },
    get scrollWidth() {
      return this._scrollWidth ?? this._rect.width;
    },
    get childElementCount() {
      return children.length;
    },
    get isConnected() {
      let cur = this;
      while (cur) {
        if (cur._isRoot) return true;
        cur = cur.parentElement;
      }
      return false;
    },
    get previousElementSibling() {
      if (!this.parentElement) return null;
      const idx = this.parentElement.children.indexOf(this);
      return idx > 0 ? this.parentElement.children[idx - 1] : null;
    },
    get nextElementSibling() {
      if (!this.parentElement) return null;
      const idx = this.parentElement.children.indexOf(this);
      return idx >= 0 && idx + 1 < this.parentElement.children.length ? this.parentElement.children[idx + 1] : null;
    },
    get lastElementChild() {
      return children[children.length - 1] ?? null;
    },
    getAttribute(k) {
      return attrMap.get(k) ?? null;
    },
    setAttribute(k, v) {
      attrMap.set(k, String(v));
    },
    contains(other) {
      let cur = other;
      while (cur) {
        if (cur === this) return true;
        cur = cur.parentElement;
      }
      return false;
    },
    closest(sel) {
      let cur = this;
      while (cur) {
        if (matchesSimple(cur, sel)) return cur;
        cur = cur.parentElement;
      }
      return null;
    },
    querySelectorAll(sel) {
      const out = [];
      const walk = (node) => {
        for (const ch of node.children) {
          if (matchesSimple(ch, sel)) out.push(ch);
          walk(ch);
        }
      };
      walk(this);
      return out;
    },
    appendChild(child) {
      child.remove();
      child.parentElement = this;
      child.parentNode = this;
      children.push(child);
      return child;
    },
    insertBefore(child, ref) {
      child.remove();
      child.parentElement = this;
      child.parentNode = this;
      const idx = ref ? children.indexOf(ref) : -1;
      if (idx >= 0) children.splice(idx, 0, child);
      else children.push(child);
      return child;
    },
    insertAdjacentElement(pos, child) {
      if (pos === 'afterend' && this.parentElement) {
        const idx = this.parentElement.children.indexOf(this);
        child.remove();
        child.parentElement = this.parentElement;
        child.parentNode = this.parentElement;
        this.parentElement.children.splice(idx + 1, 0, child);
      }
      return child;
    },
    remove() {
      if (!this.parentElement) return;
      const idx = this.parentElement.children.indexOf(this);
      if (idx >= 0) this.parentElement.children.splice(idx, 1);
      this.parentElement = null;
      this.parentNode = null;
    },
    getBoundingClientRect() {
      const r = typeof this._rect === 'function' ? this._rect() : this._rect;
      return {
        left: r.left,
        top: r.top,
        width: r.width,
        height: r.height,
        right: r.left + r.width,
        bottom: r.top + r.height,
      };
    },
  };
  return el;
}

function matchesSimple(el, selectorList) {
  return selectorList.split(',').some((raw) => {
    const sel = raw.trim();
    if (!sel) return false;
    if (sel.startsWith('[')) {
      const m = sel.match(/^\[([a-zA-Z0-9_-]+)(?:(\*?=)"([^"]+)"(?:\s*i)?)?\]$/);
      if (!m) return false;
      const val = el.getAttribute(m[1]);
      if (val === null) return false;
      if (!m[2]) return true;
      if (m[2] === '=') return val.toLowerCase() === m[3].toLowerCase();
      return val.toLowerCase().includes(m[3].toLowerCase());
    }
    if (sel.startsWith('.')) return el.classList.contains(sel.slice(1));
    if (sel.includes('[')) {
      const [tag, rest] = sel.split(/(?=\[)/);
      return el.tagName.toLowerCase() === tag.toLowerCase() && matchesSimple(el, rest);
    }
    return el.tagName.toLowerCase() === sel.toLowerCase();
  });
}

function attachWindow(root) {
  const win = { getComputedStyle: (el) => el._computed || { display: 'block', visibility: 'visible', opacity: '1' } };
  const doc = { defaultView: win };
  const walk = (node) => {
    node.ownerDocument = doc;
    for (const ch of node.children) walk(ch);
  };
  root._isRoot = true;
  walk(root);
  return { win, doc };
}

function buildComposerFixture({
  composerWidth = 600,
  includeToolbar = true,
  toolbarComputed = {},
  toolbarOverflow = false,
  sendRectAfterEmbed = null,
  hostRectWhenEmbedded = null,
  hostRectWhenDocked = null,
} = {}) {
  const root = createMockElement('div', { rect: { left: 0, top: 0, width: 900, height: 700 } });
  const composer = createMockElement('div', {
    attrs: { class: 'surface-composer' },
    rect: { left: 100, top: 520, width: composerWidth, height: 96 },
  });
  const editor = createMockElement('div', {
    attrs: { contenteditable: 'true' },
    rect: { left: 112, top: 530, width: composerWidth - 24, height: 36 },
  });
  composer.appendChild(editor);

  let toolbar = null;
  let sendBtn = null;
  if (includeToolbar) {
    toolbar = createMockElement('div', {
      attrs: { 'data-testid': 'composer-toolbar' },
      rect: { left: 112, top: 576, width: composerWidth - 24, height: 32 },
      computed: {
        display: 'flex',
        flexDirection: 'row',
        visibility: 'visible',
        opacity: '1',
        paddingLeft: '4px',
        paddingRight: '4px',
        gap: '8px',
        ...toolbarComputed,
      },
      clientWidth: composerWidth - 24,
      scrollWidth: toolbarOverflow ? composerWidth + 60 : composerWidth - 24,
    });
    const modelBtn = createMockElement('button', {
      attrs: { 'data-testid': 'model-selector-trigger' },
      rect: { left: 116, top: 580, width: 120, height: 24 },
      computed: { display: 'inline-flex', visibility: 'visible', opacity: '1' },
    });
    sendBtn = createMockElement('button', {
      attrs: { 'data-testid': 'input-send-button' },
      rect: () => {
        if (sendRectAfterEmbed && host.parentElement === toolbar) return sendRectAfterEmbed;
        return { left: 100 + composerWidth - 44, top: 580, width: 28, height: 24 };
      },
      computed: { display: 'inline-flex', visibility: 'visible', opacity: '1' },
    });
    toolbar.appendChild(modelBtn);
    toolbar.appendChild(sendBtn);
    composer.appendChild(toolbar);
  }
  root.appendChild(composer);

  const host = createMockElement('div', {
    attrs: { class: '__gravitybox_hud_host__', 'data-gravitybox-hud': 'v2', 'data-cascade-id': 'pane-1' },
    rect: () => {
      if (host.parentElement === toolbar) {
        return hostRectWhenEmbedded || { left: 100 + composerWidth - 236, top: 581, width: 184, height: 22 };
      }
      return hostRectWhenDocked || { left: 100, top: 618, width: composerWidth, height: 20 };
    },
    computed: { display: 'flex', visibility: 'visible', opacity: '1' },
  });
  host.ownerDocument = { defaultView: { getComputedStyle: (el) => el._computed || {} } };
  attachWindow(root);
  host.ownerDocument = root.ownerDocument;
  return { root, composer, editor, toolbar, sendBtn, host };
}

test('new HUD layout files have zero innerHTML/outerHTML/insertAdjacentHTML', async () => {
  for (const rel of ['../runtime/hud-layout-mode.js', '../runtime/hud-styles-layout.js']) {
    const src = await readFile(new URL(rel, import.meta.url), 'utf8');
    assert.doesNotMatch(src, /\binnerHTML\b|\bouterHTML\b|\binsertAdjacentHTML\b|\beval\s*\(/);
  }
});

test('normalizeHudLayoutMode validates and falls back cleanly', () => {
  assert.deepEqual(HUD_LAYOUT_MODES, ['embedded', 'docked', 'capsule']);
  assert.equal(DEFAULT_HUD_LAYOUT_MODE, 'capsule');
  assert.equal(normalizeHudLayoutMode('EMBEDDED'), 'embedded');
  assert.equal(normalizeHudLayoutMode(' docked '), 'docked');
  assert.equal(normalizeHudLayoutMode('capsule'), 'capsule');
  assert.equal(normalizeHudLayoutMode('invalid'), 'capsule');
  assert.equal(normalizeHudLayoutMode(null, 'docked'), 'docked');
});

test('embedded mounts cleanly inside toolbar before send button when space is sufficient', () => {
  const { composer, toolbar, sendBtn, host } = buildComposerFixture({ composerWidth: 600 });
  const inst = {
    cascadeId: 'pane-1',
    host,
    requestedLayoutMode: 'embedded',
    effectiveLayoutMode: 'capsule',
    layoutFallbackReason: null,
    embeddedToolbar: null,
  };
  const res = hudLayoutPlaceAndVerify(inst, composer);
  assert.equal(res.effectiveMode, 'embedded');
  assert.equal(res.fallbackReason, null);
  assert.equal(host.parentElement, toolbar);
  assert.equal(host.nextElementSibling, sendBtn);
  assert.equal(host.getAttribute('data-hud-layout'), 'embedded');
});

test('embedded automatically falls back to docked when toolbar anchor is missing, width is narrow, send button is squeezed, toolbar overflows, or popover would clip', () => {
  // 1. Missing toolbar anchor
  {
    const { composer, host } = buildComposerFixture({ includeToolbar: false });
    const inst = {
      cascadeId: 'pane-1',
      host,
      requestedLayoutMode: 'embedded',
      effectiveLayoutMode: 'embedded',
      layoutFallbackReason: null,
    };
    const res = hudLayoutPlaceAndVerify(inst, composer);
    assert.equal(res.effectiveMode, 'docked');
    assert.equal(res.fallbackReason, 'no_toolbar_anchor');
    assert.equal(host.previousElementSibling, composer);
    assert.equal(host.getAttribute('data-hud-layout'), 'docked');
  }

  // 2. Narrow composer
  {
    const { composer, host } = buildComposerFixture({ composerWidth: 320 });
    const inst = {
      cascadeId: 'pane-1',
      host,
      requestedLayoutMode: 'embedded',
      effectiveLayoutMode: 'embedded',
      layoutFallbackReason: null,
    };
    const res = hudLayoutPlaceAndVerify(inst, composer);
    assert.equal(res.effectiveMode, 'docked');
    assert.equal(res.fallbackReason, 'narrow_composer');
    assert.equal(host.previousElementSibling, composer);
  }

  // 3. Send button squeezed after embed
  {
    const { composer, host } = buildComposerFixture({
      composerWidth: 600,
      sendRectAfterEmbed: { left: 680, top: 580, width: 12, height: 24 },
    });
    const inst = {
      cascadeId: 'pane-1',
      host,
      requestedLayoutMode: 'embedded',
      effectiveLayoutMode: 'embedded',
      layoutFallbackReason: null,
    };
    const res = hudLayoutPlaceAndVerify(inst, composer);
    assert.equal(res.effectiveMode, 'docked');
    assert.equal(res.fallbackReason, 'send_button_squeezed');
    assert.equal(host.previousElementSibling, composer);
  }

  // 4. Toolbar horizontal overflow
  {
    const { composer, host } = buildComposerFixture({ composerWidth: 600, toolbarOverflow: true });
    const inst = {
      cascadeId: 'pane-1',
      host,
      requestedLayoutMode: 'embedded',
      effectiveLayoutMode: 'embedded',
      layoutFallbackReason: null,
    };
    const res = hudLayoutPlaceAndVerify(inst, composer);
    assert.equal(res.effectiveMode, 'docked');
    assert.equal(res.fallbackReason, 'toolbar_overflow');
  }

  // 5. Containing block with overflow:hidden + transform would clip fixed popover
  {
    const { composer, host } = buildComposerFixture({
      composerWidth: 600,
      toolbarComputed: { overflow: 'hidden', transform: 'translateZ(0)' },
    });
    const inst = {
      cascadeId: 'pane-1',
      host,
      requestedLayoutMode: 'embedded',
      effectiveLayoutMode: 'embedded',
      layoutFallbackReason: null,
    };
    const res = hudLayoutPlaceAndVerify(inst, composer);
    assert.equal(res.effectiveMode, 'docked');
    assert.equal(res.fallbackReason, 'no_toolbar_anchor');
  }
});

test('docked falls back to capsule when docked alignment overlaps composer', () => {
  const { composer, host } = buildComposerFixture({
    composerWidth: 600,
    hostRectWhenDocked: { left: 100, top: 600, width: 600, height: 20 }, // overlaps composer bottom=616
  });
  const inst = {
    cascadeId: 'pane-1',
    host,
    requestedLayoutMode: 'docked',
    effectiveLayoutMode: 'docked',
    layoutFallbackReason: null,
  };
  const res = hudLayoutPlaceAndVerify(inst, composer);
  assert.equal(res.effectiveMode, 'capsule');
  assert.equal(res.fallbackReason, 'docked_overlaps_composer');
  assert.equal(host.getAttribute('data-hud-layout'), 'capsule');
  assert.equal(host.previousElementSibling, composer);
});

test('rectsOverlap detects overlap with 1px tolerance', () => {
  assert.equal(
    rectsOverlap({ left: 0, top: 0, right: 100, bottom: 20 }, { left: 100, top: 0, right: 200, bottom: 20 }),
    false,
  );
  assert.equal(
    rectsOverlap({ left: 0, top: 0, right: 100, bottom: 20 }, { left: 95, top: 5, right: 200, bottom: 20 }),
    true,
  );
});

test('embedded syncHorizontalBounds returns available toolbar budget (not shrink-wrapped hostRect.width) to prevent collapse spiral', () => {
  const { composer, host } = buildComposerFixture({
    composerWidth: 700,
    hostRectWhenEmbedded: { left: 320, top: 581, width: 140, height: 22 },
  });
  const resizeWidths = [];
  const inst = {
    cascadeId: 'pane-1',
    host,
    targetComposer: composer,
    requestedLayoutMode: 'embedded',
    effectiveLayoutMode: 'capsule',
    layoutFallbackReason: null,
    embeddedToolbar: null,
    embeddedMaxWidth: 0,
    handleContainerResize(w) {
      resizeWidths.push(w);
    },
  };
  const res = hudLayoutPlaceAndVerify(inst, composer);
  assert.equal(res.effectiveMode, 'embedded');
  assert.ok(inst.embeddedMaxWidth >= 400, `expected embeddedMaxWidth >= 400, got ${inst.embeddedMaxWidth}`);
  const reported = hudInstanceSyncHorizontalBounds(inst, composer);
  assert.equal(reported, inst.embeddedMaxWidth, 'must report toolbar budget rather than shrink-wrapped 140px hostRect');
  assert.notEqual(reported, 140);
});

test('embedded failure latch prevents repeated DOM thrashing at unchanged width until width grows or forceRetry', () => {
  const { composer, toolbar, host } = buildComposerFixture({
    composerWidth: 600,
    toolbarOverflow: true,
  });
  let insertCount = 0;
  const origInsertBefore = toolbar.insertBefore.bind(toolbar);
  toolbar.insertBefore = (child, ref) => {
    insertCount += 1;
    return origInsertBefore(child, ref);
  };
  const inst = {
    cascadeId: 'pane-1',
    host,
    requestedLayoutMode: 'embedded',
    effectiveLayoutMode: 'capsule',
    layoutFallbackReason: null,
    embeddedToolbar: null,
    embeddedMaxWidth: 0,
    embeddedFailureState: null,
  };
  const first = hudLayoutPlaceAndVerify(inst, composer);
  assert.equal(first.effectiveMode, 'docked');
  assert.equal(first.fallbackReason, 'toolbar_overflow');
  assert.equal(insertCount, 1);

  // Subsequent reconciles at the same width must NOT re-insert into toolbar!
  const second = hudLayoutPlaceAndVerify(inst, composer);
  const third = hudLayoutPlaceAndVerify(inst, composer);
  assert.equal(second.effectiveMode, 'docked');
  assert.equal(third.effectiveMode, 'docked');
  assert.equal(insertCount, 1, 'failure latch must suppress DOM thrashing while width is unchanged');

  // Explicit forceRetry (e.g. user toggles layout mode) clears latch and retries once
  toolbar._scrollWidth = toolbar._clientWidth;
  const promoted = hudLayoutPlaceAndVerify(inst, composer, { forceRetry: true });
  assert.equal(promoted.effectiveMode, 'embedded');
  assert.equal(insertCount, 2);
});

test('embedded measures flex-1 left group by actual child controls and allows Chromium top-layer showPopover inside overflow:hidden+backdrop-filter', () => {
  const root = createMockElement('div', { rect: { left: 0, top: 0, width: 1000, height: 700 } });
  const composer = createMockElement('div', {
    attrs: { class: 'surface-composer' },
    rect: { left: 100, top: 520, width: 760, height: 96 },
    computed: {
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
      backdropFilter: 'blur(12px)',
      visibility: 'visible',
      opacity: '1',
    },
  });
  const editor = createMockElement('div', {
    attrs: { contenteditable: 'true' },
    rect: { left: 112, top: 530, width: 736, height: 36 },
  });
  const toolbar = createMockElement('div', {
    rect: { left: 112, top: 576, width: 736, height: 32 },
    computed: {
      display: 'flex',
      flexDirection: 'row',
      justifyContent: 'space-between',
      visibility: 'visible',
      opacity: '1',
      gap: '8px',
    },
    clientWidth: 736,
    scrollWidth: 736,
  });
  // Antigravity-style flex-1 left group stretching across 560px before embed, shrinking cleanly to make room for host
  const leftGroup = createMockElement('div', {
    rect: () => ({
      left: 112,
      top: 578,
      width: host.parentElement === toolbar ? 296 : 560,
      height: 28,
    }),
    computed: { display: 'flex', flexDirection: 'row', flexGrow: '1', visibility: 'visible', opacity: '1' },
  });
  const plusBtn = createMockElement('button', {
    rect: { left: 112, top: 580, width: 24, height: 24 },
    computed: { display: 'inline-flex', visibility: 'visible', opacity: '1' },
  });
  const modelBtn = createMockElement('button', {
    attrs: { 'data-testid': 'model-selector-trigger' },
    rect: { left: 144, top: 580, width: 170, height: 24 },
    computed: { display: 'inline-flex', visibility: 'visible', opacity: '1' },
  });
  leftGroup.appendChild(plusBtn);
  leftGroup.appendChild(modelBtn);

  const rightGroup = createMockElement('div', {
    rect: { left: 688, top: 578, width: 160, height: 28 },
    computed: { display: 'flex', flexDirection: 'row', visibility: 'visible', opacity: '1' },
  });
  const sendBtn = createMockElement('button', {
    attrs: { 'aria-label': 'Go' }, // non-standard label to test rightmost-button fallback
    rect: { left: 820, top: 580, width: 28, height: 24 },
    computed: { display: 'inline-flex', visibility: 'visible', opacity: '1' },
  });
  rightGroup.appendChild(sendBtn);

  toolbar.appendChild(leftGroup);
  toolbar.appendChild(rightGroup);
  composer.appendChild(editor);
  composer.appendChild(toolbar);
  root.appendChild(composer);

  const host = createMockElement('div', {
    attrs: { class: '__gravitybox_hud_host__', 'data-gravitybox-hud': 'v2', 'data-cascade-id': 'pane-1' },
    rect: { left: 420, top: 581, width: 260, height: 22 },
    computed: { display: 'inline-flex', visibility: 'visible', opacity: '1' },
  });
  host.showPopover = () => {}; // Chromium/Electron top-layer popover API
  attachWindow(root);
  host.ownerDocument = root.ownerDocument;

  const inst = {
    cascadeId: 'pane-1',
    host,
    requestedLayoutMode: 'embedded',
    effectiveLayoutMode: 'capsule',
    layoutFallbackReason: null,
    embeddedToolbar: null,
    embeddedMaxWidth: 0,
  };
  const res = hudLayoutPlaceAndVerify(inst, composer);
  assert.equal(res.effectiveMode, 'embedded', `expected embedded, got fallback=${res.fallbackReason}`);
  assert.equal(host.parentElement, toolbar);
  assert.equal(host.nextElementSibling, rightGroup);
  assert.ok(
    res.availableWidth >= 320,
    `expected availableWidth >= 320 for flex-1 left group, got ${res.availableWidth}`,
  );
});
