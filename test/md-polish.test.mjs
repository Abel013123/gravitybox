import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  MARKDOWN_POLISH_STYLE_ID,
  MARKDOWN_POLISH_VERSION,
  MARKDOWN_POLISH_CSS,
  applyMarkdownPolish,
  removeMarkdownPolish,
  isMarkdownPolishActive,
  registerMarkdownPolishApi,
  buildStandaloneMarkdownPolishScript,
} from '../runtime/engine-md-polish.js';

function createFakeDocument() {
  const nodes = [];
  const head = {
    children: nodes,
    appendChild(el) {
      el.isConnected = true;
      el.parentNode = head;
      nodes.push(el);
      return el;
    },
  };
  return {
    head,
    documentElement: head,
    createElement(tag) {
      const attrs = new Map();
      const el = {
        tagName: String(tag).toUpperCase(),
        id: '',
        textContent: '',
        isConnected: false,
        parentNode: null,
        setAttribute(k, v) {
          attrs.set(k, String(v));
        },
        getAttribute(k) {
          return attrs.get(k) ?? null;
        },
        remove() {
          const idx = nodes.indexOf(el);
          if (idx >= 0) nodes.splice(idx, 1);
          el.isConnected = false;
          el.parentNode = null;
        },
      };
      return el;
    },
    getElementById(id) {
      return nodes.find((n) => n.id === id) ?? null;
    },
    _nodes: nodes,
  };
}

test('src/md-polish.ts and runtime/engine-md-polish.js have zero innerHTML/outerHTML/insertAdjacentHTML/eval usage', async () => {
  for (const rel of ['../src/md-polish.ts', '../runtime/engine-md-polish.js']) {
    const src = await readFile(new URL(rel, import.meta.url), 'utf8');
    assert.doesNotMatch(src, /\binnerHTML\b|\bouterHTML\b|\binsertAdjacentHTML\b|\bdocument\.write\b|\beval\s*\(/);
  }
});

test('MARKDOWN_POLISH_CSS covers chat markdown elements and explicitly excludes host UI zones', () => {
  assert.equal(MARKDOWN_POLISH_STYLE_ID, 'gb-md-polish');
  // Must style prose, h1-h4, inline code, bare & wrapped pre, lists, task checkboxes, blockquote, alerts, tables, and artifact views
  for (const token of [
    'line-height:',
    'letter-spacing:',
    'h1',
    'h2',
    'h3',
    'h4',
    ':not(pre) > code',
    'pre:not(:has(> div))',
    'pre:has(> div)',
    'blockquote',
    '.markdown-alert',
    '.task-list-item',
    'table',
    'tabular-nums',
    '[data-testid="agent-response"]',
    '[data-testid="artifact-view"]',
    'color-mix(',
  ]) {
    assert.ok(MARKDOWN_POLISH_CSS.includes(token), `expected CSS to include ${token}`);
  }
  // Must exclude composer, artifact header, HUD, terminal, Monaco, editable regions, and actual sidebars/navigation
  for (const excluded of [
    '.surface-composer',
    '[data-testid="agent-input-box"]',
    '[data-testid="artifact-editor-header"]',
    '[data-gravitybox-hud]',
    '.xterm',
    '.monaco-editor',
    '[contenteditable="true"]',
    '[role="navigation"]',
    '[data-testid="sidebar-split"] > div:first-child',
    '[data-testid="settings-sidebar"]',
    'aside',
    'nav',
  ]) {
    assert.ok(MARKDOWN_POLISH_CSS.includes(excluded), `expected CSS to exclude ${excluded}`);
  }
  // Must NOT use broad [data-testid*="sidebar"] wildcard which accidentally excludes Antigravity's outer [data-testid="sidebar-split"] workspace shell
  assert.ok(
    !MARKDOWN_POLISH_CSS.includes('[data-testid*="sidebar"'),
    'must not use broad [data-testid*="sidebar"] exclusion that blocks [data-testid="sidebar-split"] conversation panes',
  );
  // Must avoid hardcoded light/dark hex colors that override Antigravity theme tokens
  assert.doesNotMatch(MARKDOWN_POLISH_CSS, /#[0-9a-fA-F]{3,8}\b/);
});

test('applyMarkdownPolish creates single <style id="gb-md-polish"> via textContent and removes cleanly with 0 residue', () => {
  const doc = createFakeDocument();
  assert.equal(isMarkdownPolishActive(doc), false);

  assert.equal(applyMarkdownPolish(true, doc), true);
  assert.equal(doc._nodes.length, 1);
  assert.equal(doc._nodes[0].id, 'gb-md-polish');
  assert.equal(doc._nodes[0].tagName, 'STYLE');
  assert.equal(doc._nodes[0].textContent, MARKDOWN_POLISH_CSS);
  assert.equal(isMarkdownPolishActive(doc), true);

  // Idempotent second enable creates no duplicate
  assert.equal(applyMarkdownPolish(true, doc), true);
  assert.equal(doc._nodes.length, 1);

  // Updating mutated textContent repairs in-place
  doc._nodes[0].textContent = 'stale';
  assert.equal(applyMarkdownPolish(true, doc), true);
  assert.equal(doc._nodes[0].textContent, MARKDOWN_POLISH_CSS);

  // Disabling removes tag with 0 residue
  assert.equal(applyMarkdownPolish(false, doc), false);
  assert.equal(doc._nodes.length, 0);
  assert.equal(isMarkdownPolishActive(doc), false);
  assert.equal(removeMarkdownPolish(doc), false);
});

test('registerMarkdownPolishApi exposes clean isolated-world handle with version hash for hot upgrades', () => {
  const fakeScope = {};
  const api = registerMarkdownPolishApi(fakeScope);
  assert.equal(fakeScope.__GRAVITYBOX_MD_POLISH__, api);
  assert.equal(api.styleId, 'gb-md-polish');
  assert.equal(api.version, MARKDOWN_POLISH_VERSION);
  assert.match(api.version, /^v2-[0-9a-f]+$/);
  assert.equal(typeof api.apply, 'function');
  assert.equal(typeof api.remove, 'function');
  assert.equal(typeof api.isActive, 'function');
  const standalone = buildStandaloneMarkdownPolishScript(true);
  assert.ok(standalone.includes(MARKDOWN_POLISH_VERSION), 'standalone boot script must embed stylesheet version hash');
});
