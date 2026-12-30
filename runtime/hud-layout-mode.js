/**
 * GravityBox Conversation Status HUD layout modes (`embedded` / `docked` / `capsule`)
 * with automatic graceful fallback (`embedded -> docked -> capsule`) and zero host mutation.
 */

export const HUD_LAYOUT_MODES = ['embedded', 'docked', 'capsule'];
export const DEFAULT_HUD_LAYOUT_MODE = 'capsule';

export const HUD_LAYOUT_THRESHOLDS = {
  minEmbeddedComposerWidth: 380,
  promoteEmbeddedComposerWidth: 404,
  minEmbeddedToolbarWidth: 320,
  minEmbeddedFreeWidth: 160,
  promoteEmbeddedFreeWidth: 184,
  minEmbeddedHostWidth: 64,
  maxEmbeddedHostHeight: 36,
  minSendButtonWidth: 22,
  minDockedComposerWidth: 160,
  minDockedComposerHeight: 24,
  retryWidthGrowthHysteresis: 24,
};

const SEND_BUTTON_SELECTOR =
  '[data-testid="input-send-button"], [data-testid="input-cancel-button"], [data-testid*="send" i], [data-testid*="submit" i], [data-testid*="cancel" i], button[type="submit"], button[aria-label*="Send" i], button[aria-label*="Submit" i], button[aria-label*="Stop" i], button[aria-label*="Cancel" i], button[aria-label*="发送"], button[aria-label*="提交"], button[aria-label*="停止"], button[aria-label*="取消"]';

const MODEL_TRIGGER_SELECTOR = '[data-testid="model-selector-trigger"], .model-selector';
const EXPLICIT_TOOLBAR_SELECTOR =
  '[data-testid*="composer-toolbar" i], [data-testid*="composer-footer" i], [data-testid*="input-toolbar" i], [data-testid*="input-footer" i], .composer-toolbar, .composer-footer';
const EDITOR_SELECTOR = '[contenteditable="true"], textarea';

/**
 * Normalize any layout mode input into `'embedded' | 'docked' | 'capsule'`.
 * @param {unknown} value
 * @param {'embedded' | 'docked' | 'capsule'} [fallback='capsule']
 * @returns {'embedded' | 'docked' | 'capsule'}
 */
export function normalizeHudLayoutMode(value, fallback = DEFAULT_HUD_LAYOUT_MODE) {
  if (typeof value !== 'string') return fallback;
  const cleaned = value.trim().toLowerCase();
  return cleaned === 'embedded' || cleaned === 'docked' || cleaned === 'capsule' ? cleaned : fallback;
}

function getWin(el) {
  return el?.ownerDocument?.defaultView || (typeof window !== 'undefined' ? window : globalThis.window) || null;
}

function getStyleSafe(el, win) {
  if (!el || !win || typeof win.getComputedStyle !== 'function') return null;
  try {
    return win.getComputedStyle(el);
  } catch {
    return null;
  }
}

function getRectSafe(el) {
  if (!el || typeof el.getBoundingClientRect !== 'function') return null;
  try {
    const r = el.getBoundingClientRect();
    if (!r) return null;
    const width = Number(r.width) || 0;
    const height = Number(r.height) || 0;
    const left = Number(r.left) || 0;
    const top = Number(r.top) || 0;
    const right = Number.isFinite(Number(r.right)) ? Number(r.right) : left + width;
    const bottom = Number.isFinite(Number(r.bottom)) ? Number(r.bottom) : top + height;
    return { left, top, right, bottom, width, height };
  } catch {
    return null;
  }
}

function isElementVisibleForLayout(el, win) {
  if (!el || el.hidden === true) return false;
  const cs = getStyleSafe(el, win);
  if (cs && (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0)) return false;
  const r = getRectSafe(el);
  return Boolean(r && r.width > 0 && r.height > 0);
}

/**
 * Check whether two rects intersect strictly beyond a pixel tolerance.
 * @param {{ left: number, top: number, right: number, bottom: number } | null} a
 * @param {{ left: number, top: number, right: number, bottom: number } | null} b
 * @param {number} [tolerance=1]
 * @returns {boolean}
 */
export function rectsOverlap(a, b, tolerance = 1) {
  return Boolean(
    a &&
      b &&
      a.left < b.right - tolerance &&
      a.right > b.left + tolerance &&
      a.top < b.bottom - tolerance &&
      a.bottom > b.top + tolerance,
  );
}

function isInsideHudHost(el) {
  if (!el) return false;
  if (el.getAttribute?.('data-gravitybox-hud') || el.classList?.contains?.('__gravitybox_hud_host__')) return true;
  return Boolean(el.closest?.('[data-gravitybox-hud], .__gravitybox_hud_host__'));
}

function queryVisibleOutsideHud(root, selector, win) {
  if (!root || typeof root.querySelectorAll !== 'function') return null;
  const matches = root.querySelectorAll(selector);
  for (const el of matches) {
    if (isInsideHudHost(el)) continue;
    if (isElementVisibleForLayout(el, win)) return el;
  }
  return null;
}

function findFallbackRightToolbarButton(targetComposer, editorEl, modelTrigger, win) {
  if (!targetComposer || typeof targetComposer.querySelectorAll !== 'function') return null;
  const editorRect = editorEl ? getRectSafe(editorEl) : null;
  const composerRect = getRectSafe(targetComposer);
  const buttons = targetComposer.querySelectorAll('button, [role="button"]');
  let best = null;
  let bestRight = -Infinity;
  for (const btn of buttons) {
    if (!btn || btn === modelTrigger || isInsideHudHost(btn)) continue;
    if (btn.closest?.('[role="menu"], [role="listbox"], [role="dialog"]')) continue;
    if (!isElementVisibleForLayout(btn, win)) continue;
    const r = getRectSafe(btn);
    if (!r || r.width < 16 || r.height < 16 || r.height > 56) continue;
    if (editorRect && editorRect.height > 0) {
      const belowEditor = r.top >= editorRect.bottom - 8;
      const besideEditor = r.left >= editorRect.right - 2;
      if (!belowEditor && !besideEditor) continue;
    } else if (composerRect && composerRect.height > 0 && r.bottom < composerRect.top + composerRect.height * 0.45) {
      continue;
    }
    if (r.right > bestRight) {
      bestRight = r.right;
      best = btn;
    }
  }
  return best;
}

function wouldClipFixedPopover(toolbar, targetComposer, win, hostEl = null) {
  // HTML Top-Layer Popover API (`popover="manual"` + `showPopover()`) escapes all ancestor
  // overflow clipping and transform/filter/backdrop-filter containing blocks in Chromium/Electron.
  if (typeof hostEl?.showPopover === 'function') {
    return false;
  }
  let cursor = toolbar;
  let guard = 0;
  while (cursor && guard++ < 8) {
    const cs = getStyleSafe(cursor, win);
    if (cs) {
      const clips =
        cs.overflow === 'hidden' || cs.overflow === 'clip' || cs.overflowY === 'hidden' || cs.overflowY === 'clip';
      const createsContainingBlock =
        (cs.transform && cs.transform !== 'none') ||
        (cs.filter && cs.filter !== 'none') ||
        (cs.backdropFilter && cs.backdropFilter !== 'none') ||
        (typeof cs.contain === 'string' && /(?:paint|layout|strict|content)/.test(cs.contain));
      if (clips && createsContainingBlock) {
        return true;
      }
    }
    if (cursor === targetComposer) break;
    cursor = cursor.parentElement;
  }
  return false;
}

function isEmptyFlexSpacer(child, win) {
  if (!child || child.nodeType !== 1) return false;
  if (isInsideHudHost(child)) return false;
  if (child.childElementCount > 0) return false;
  if ((child.textContent || '').trim().length > 0) return false;
  const cs = getStyleSafe(child, win);
  const grow = parseFloat(cs?.flexGrow || '0') || 0;
  return grow > 0 || child.style?.marginLeft === 'auto' || child.style?.marginRight === 'auto';
}

function measureDirectChildOccupiedWidth(child, childRect, win) {
  const cs = getStyleSafe(child, win);
  const flexGrow = parseFloat(cs?.flexGrow || '0') || 0;
  if (!(flexGrow > 0)) {
    return { occupiedWidth: childRect.width, isFlexGrow: false };
  }
  // A flex-1 / flex-grow group (common for left toolbar clusters in Tailwind/React) stretches
  // across the middle whitespace. Measure the bounding span of its actual visible controls so
  // freeWidth is accurate and invariant before & after mounting the HUD host.
  let container = child;
  let depth = 0;
  while (container && depth++ < 3) {
    const kids = container.children
      ? [...container.children].filter((c) => !isInsideHudHost(c) && isElementVisibleForLayout(c, win))
      : [];
    if (kids.length === 1 && kids[0].childElementCount > 0) {
      const onlyCs = getStyleSafe(kids[0], win);
      const onlyGrow = parseFloat(onlyCs?.flexGrow || '0') || 0;
      const onlyRect = getRectSafe(kids[0]);
      if (onlyGrow > 0 || (onlyRect && onlyRect.width >= childRect.width - 8)) {
        container = kids[0];
        continue;
      }
    }
    break;
  }
  const visibleKids = container?.children
    ? [...container.children].filter(
        (c) => !isInsideHudHost(c) && !isEmptyFlexSpacer(c, win) && isElementVisibleForLayout(c, win),
      )
    : [];
  if (visibleKids.length === 0) {
    return { occupiedWidth: 0, isFlexGrow: true };
  }
  let minLeft = Infinity;
  let maxRight = -Infinity;
  for (const kid of visibleKids) {
    const r = getRectSafe(kid);
    if (!r || r.width <= 0) continue;
    if (r.left < minLeft) minLeft = r.left;
    if (r.right > maxRight) maxRight = r.right;
  }
  if (!Number.isFinite(minLeft) || !Number.isFinite(maxRight) || maxRight <= minLeft) {
    return { occupiedWidth: childRect.width, isFlexGrow: true };
  }
  const padL = parseFloat(cs?.paddingLeft || '0') || 0;
  const padR = parseFloat(cs?.paddingRight || '0') || 0;
  const contentSpan = Math.min(childRect.width, Math.max(0, maxRight - minLeft) + padL + padR);
  return { occupiedWidth: contentSpan, isFlexGrow: true };
}

function findDirectChildContaining(container, descendant) {
  if (!container || !descendant) return null;
  let cursor = descendant;
  let guard = 0;
  while (cursor && cursor !== container && guard++ < 12) {
    if (cursor.parentElement === container) return cursor;
    cursor = cursor.parentElement;
  }
  return null;
}

function isCandidateToolbarValid(candidate, targetComposer, editorEl, composerRect, win, hostEl = null) {
  if (!candidate || candidate === targetComposer || isInsideHudHost(candidate)) return false;
  if (typeof targetComposer.contains === 'function' && !targetComposer.contains(candidate)) return false;
  if (candidate.getAttribute?.('contenteditable') === 'true') return false;
  if (editorEl && typeof candidate.contains === 'function' && candidate.contains(editorEl)) return false;
  if (candidate.closest?.('[role="menu"], [role="listbox"], [role="dialog"]')) return false;

  const cs = getStyleSafe(candidate, win);
  if (cs) {
    if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    const isHorizontalFlex =
      (cs.display === 'flex' || cs.display === 'inline-flex') && (!cs.flexDirection || cs.flexDirection === 'row');
    if (!isHorizontalFlex) return false;
  }

  const rect = getRectSafe(candidate);
  if (!rect || rect.width < HUD_LAYOUT_THRESHOLDS.minEmbeddedToolbarWidth) return false;
  if (rect.height < 18 || rect.height > 64) return false;

  if (composerRect && composerRect.height > 0) {
    if (rect.bottom < composerRect.top + composerRect.height * 0.45) return false;
  }
  const editorRect = editorEl ? getRectSafe(editorEl) : null;
  if (editorRect && editorRect.height > 0) {
    const belowEditor = rect.top >= editorRect.bottom - 8;
    const besideEditor = rect.left >= editorRect.right - 2;
    if (!belowEditor && !besideEditor) return false;
  }
  if (wouldClipFixedPopover(candidate, targetComposer, win, hostEl)) return false;
  return true;
}

/**
 * Discover a safe composer bottom-toolbar whitespace slot for `Embedded` (Option 2).
 * Never mutates host DOM; returns diagnostic failure reason if no safe slot exists.
 * @param {HTMLElement | null | undefined} targetComposer
 * @param {HTMLElement | null | undefined} [hostEl]
 * @param {{ promoteFromFallback?: boolean }} [opts]
 */
export function findComposerToolbarSlot(targetComposer, hostEl = null, opts = {}) {
  if (!targetComposer) return { ok: false, reason: 'missing_composer' };
  const win = getWin(targetComposer);
  const composerRect = getRectSafe(targetComposer);
  const minComposerW = opts.promoteFromFallback
    ? HUD_LAYOUT_THRESHOLDS.promoteEmbeddedComposerWidth
    : HUD_LAYOUT_THRESHOLDS.minEmbeddedComposerWidth;
  if (!composerRect || composerRect.width < minComposerW) {
    return { ok: false, reason: 'narrow_composer', composerWidth: composerRect?.width ?? 0 };
  }

  const editorEl = queryVisibleOutsideHud(targetComposer, EDITOR_SELECTOR, win);
  const modelTrigger = queryVisibleOutsideHud(targetComposer, MODEL_TRIGGER_SELECTOR, win);
  const sendButton =
    queryVisibleOutsideHud(targetComposer, SEND_BUTTON_SELECTOR, win) ||
    findFallbackRightToolbarButton(targetComposer, editorEl, modelTrigger, win);

  /** @type {HTMLElement[]} */
  const candidates = [];
  const pushCandidate = (el) => {
    if (!el || el === targetComposer || candidates.includes(el)) return;
    candidates.push(el);
  };

  if (typeof targetComposer.querySelectorAll === 'function') {
    for (const el of targetComposer.querySelectorAll(EXPLICIT_TOOLBAR_SELECTOR)) {
      pushCandidate(/** @type {HTMLElement} */ (el));
    }
  }

  // Prefer nearest common ancestor of modelTrigger + sendButton inside composer
  if (sendButton && modelTrigger) {
    let cur = sendButton.parentElement;
    let guard = 0;
    while (cur && cur !== targetComposer && guard++ < 8) {
      if (typeof cur.contains === 'function' && cur.contains(modelTrigger)) {
        pushCandidate(cur);
      }
      cur = cur.parentElement;
    }
  }

  for (const anchor of [sendButton, modelTrigger]) {
    let cur = anchor?.parentElement || null;
    let guard = 0;
    while (cur && cur !== targetComposer && guard++ < 6) {
      pushCandidate(cur);
      cur = cur.parentElement;
    }
  }

  let selectedToolbar = null;
  for (const cand of candidates) {
    if (isCandidateToolbarValid(cand, targetComposer, editorEl, composerRect, win, hostEl)) {
      selectedToolbar = cand;
      break;
    }
  }

  if (!selectedToolbar) {
    return { ok: false, reason: 'no_toolbar_anchor', composerWidth: composerRect.width };
  }

  const toolbarRect = getRectSafe(selectedToolbar);
  if (!toolbarRect) return { ok: false, reason: 'no_toolbar_rect' };

  const sendButtonRect = sendButton ? getRectSafe(sendButton) : null;
  if (sendButton && (!sendButtonRect || sendButtonRect.width < HUD_LAYOUT_THRESHOLDS.minSendButtonWidth)) {
    return { ok: false, reason: 'send_button_unavailable' };
  }

  const cs = getStyleSafe(selectedToolbar, win);
  const padL = parseFloat(cs?.paddingLeft || '0') || 0;
  const padR = parseFloat(cs?.paddingRight || '0') || 0;
  const gap = parseFloat(cs?.columnGap || cs?.gap || '0') || 0;
  const innerWidth = Math.max(0, toolbarRect.width - padL - padR);

  const directChildren = selectedToolbar.children ? [...selectedToolbar.children] : [];
  let occupiedWidth = 0;
  let visibleSiblingCount = 0;
  let spacerChild = null;
  let hasFlexGrowSibling = false;

  for (const child of directChildren) {
    if (child === hostEl || isInsideHudHost(child)) continue;
    if (isEmptyFlexSpacer(child, win)) {
      if (!spacerChild) spacerChild = child;
      continue;
    }
    if (!isElementVisibleForLayout(child, win)) continue;
    const childRect = getRectSafe(child);
    if (!childRect) continue;
    const measured = measureDirectChildOccupiedWidth(child, childRect, win);
    if (measured.isFlexGrow) hasFlexGrowSibling = true;
    occupiedWidth += measured.occupiedWidth;
    visibleSiblingCount += 1;
  }

  const totalGap = Math.max(0, visibleSiblingCount) * Math.min(gap, 16);
  const freeWidth = innerWidth - occupiedWidth - totalGap - 16;
  const minFreeW = opts.promoteFromFallback
    ? HUD_LAYOUT_THRESHOLDS.promoteEmbeddedFreeWidth
    : HUD_LAYOUT_THRESHOLDS.minEmbeddedFreeWidth;

  if (freeWidth < minFreeW) {
    return {
      ok: false,
      reason: 'insufficient_toolbar_space',
      toolbar: selectedToolbar,
      freeWidth,
      composerWidth: composerRect.width,
    };
  }

  const sendChild = sendButton ? findDirectChildContaining(selectedToolbar, sendButton) : null;
  let insertBeforeNode = null;
  let useAutoMarginLeft = false;

  if (sendChild && sendChild.parentElement === selectedToolbar) {
    insertBeforeNode = sendChild;
    useAutoMarginLeft = !spacerChild && !hasFlexGrowSibling;
  } else if (spacerChild && spacerChild.parentElement === selectedToolbar) {
    insertBeforeNode = spacerChild.nextElementSibling || null;
  } else {
    useAutoMarginLeft = !hasFlexGrowSibling;
  }

  return {
    ok: true,
    toolbar: selectedToolbar,
    insertBeforeNode,
    useAutoMarginLeft,
    hasFlexGrowSibling,
    sendButton,
    sendButtonRect,
    editorEl,
    toolbarRect,
    composerRect,
    freeWidth,
  };
}

/**
 * Post-mount safety verification for `Embedded` mode.
 * Ensures zero overlap with editor/siblings, no toolbar overflow, and zero send-button squeeze.
 * @param {{ host: HTMLElement, targetComposer: HTMLElement, slot: any }} ctx
 */
export function verifyEmbeddedPlacement({ host, targetComposer, slot }) {
  if (!host || !host.isConnected || !slot?.toolbar || host.parentElement !== slot.toolbar) {
    return { ok: false, reason: 'host_detached' };
  }
  const win = getWin(targetComposer);
  const composerRect = getRectSafe(targetComposer);
  if (!composerRect || composerRect.width < HUD_LAYOUT_THRESHOLDS.minEmbeddedComposerWidth) {
    return { ok: false, reason: 'narrow_composer' };
  }
  const toolbar = slot.toolbar;
  const toolbarRect = getRectSafe(toolbar);
  const hostRect = getRectSafe(host);
  if (!toolbarRect || !hostRect) {
    return { ok: false, reason: 'missing_geometry' };
  }
  if (
    hostRect.width < HUD_LAYOUT_THRESHOLDS.minEmbeddedHostWidth ||
    hostRect.height <= 0 ||
    hostRect.height > HUD_LAYOUT_THRESHOLDS.maxEmbeddedHostHeight
  ) {
    return { ok: false, reason: 'host_geometry_collapsed' };
  }
  if (toolbar.clientWidth > 0 && toolbar.scrollWidth > toolbar.clientWidth + 2) {
    return { ok: false, reason: 'toolbar_overflow' };
  }
  if (hostRect.left < toolbarRect.left - 2 || hostRect.right > toolbarRect.right + 2) {
    return { ok: false, reason: 'host_clipped' };
  }
  if (hostRect.top < toolbarRect.top - 4 || hostRect.bottom > toolbarRect.bottom + 4) {
    return { ok: false, reason: 'host_wrapped_row' };
  }
  const editorRect = slot.editorEl ? getRectSafe(slot.editorEl) : null;
  if (editorRect && rectsOverlap(hostRect, editorRect, 1)) {
    return { ok: false, reason: 'editor_overlap' };
  }
  if (slot.sendButton) {
    const curSendRect = getRectSafe(slot.sendButton);
    const prevW = slot.sendButtonRect?.width ?? HUD_LAYOUT_THRESHOLDS.minSendButtonWidth;
    const prevH = slot.sendButtonRect?.height ?? 18;
    if (
      !curSendRect ||
      curSendRect.width < Math.max(HUD_LAYOUT_THRESHOLDS.minSendButtonWidth, prevW - 2) ||
      curSendRect.height < Math.max(16, prevH - 2) ||
      curSendRect.right > toolbarRect.right + 2 ||
      curSendRect.left < toolbarRect.left - 2
    ) {
      return { ok: false, reason: 'send_button_squeezed' };
    }
    if (rectsOverlap(hostRect, curSendRect, 1)) {
      return { ok: false, reason: 'send_button_overlap' };
    }
    const hostMidY = hostRect.top + hostRect.height / 2;
    const sendMidY = curSendRect.top + curSendRect.height / 2;
    if (Math.abs(hostMidY - sendMidY) > 16) {
      return { ok: false, reason: 'host_wrapped_row' };
    }
  }
  const children = toolbar.children ? [...toolbar.children] : [];
  for (const sib of children) {
    if (sib === host || isInsideHudHost(sib) || isEmptyFlexSpacer(sib, win)) continue;
    if (!isElementVisibleForLayout(sib, win)) continue;
    const sibRect = getRectSafe(sib);
    if (sibRect && rectsOverlap(hostRect, sibRect, 1)) {
      return { ok: false, reason: 'sibling_overlap' };
    }
  }
  return { ok: true, reason: null, hostRect, toolbarRect };
}

/**
 * Post-mount safety verification for `Docked` (Option 1) mode.
 * Keeps HUD strictly outside React's composer DOM and verifies clean visual docking.
 * @param {{ host: HTMLElement, targetComposer: HTMLElement }} ctx
 */
export function verifyDockedPlacement({ host, targetComposer }) {
  if (!host || !host.isConnected || !targetComposer || !targetComposer.isConnected) {
    return { ok: false, reason: 'docked_detached' };
  }
  if (host.previousElementSibling !== targetComposer) {
    return { ok: false, reason: 'docked_not_adjacent' };
  }
  const win = getWin(targetComposer);
  const composerRect = getRectSafe(targetComposer);
  const hostRect = getRectSafe(host);
  if (!composerRect || !hostRect) {
    return { ok: false, reason: 'docked_missing_geometry' };
  }
  if (
    composerRect.width < HUD_LAYOUT_THRESHOLDS.minDockedComposerWidth ||
    composerRect.height < HUD_LAYOUT_THRESHOLDS.minDockedComposerHeight
  ) {
    return { ok: false, reason: 'docked_composer_collapsed' };
  }
  if (hostRect.width < 100 || hostRect.height <= 0 || hostRect.height > 32) {
    return { ok: false, reason: 'docked_host_collapsed' };
  }
  if (hostRect.top < composerRect.bottom - 1) {
    return { ok: false, reason: 'docked_overlaps_composer' };
  }
  const sendButton = queryVisibleOutsideHud(targetComposer, SEND_BUTTON_SELECTOR, win);
  const sendRect = sendButton ? getRectSafe(sendButton) : null;
  if (sendRect && rectsOverlap(hostRect, sendRect, 1)) {
    return { ok: false, reason: 'docked_overlaps_send' };
  }
  return { ok: true, reason: null, hostRect, composerRect };
}

/**
 * Remove any duplicate stale HUD host elements inside or adjacent to `targetComposer`
 * belonging to the same cascadeId before mounting.
 * @param {HTMLElement} targetComposer
 * @param {HTMLElement} currentHost
 * @param {string} cascadeId
 */
function deduplicateStaleHosts(targetComposer, currentHost, cascadeId) {
  if (!targetComposer || !cascadeId) return;
  try {
    const inside = targetComposer.querySelectorAll?.(`[data-gravitybox-hud="v2"][data-cascade-id="${cascadeId}"]`);
    if (inside) {
      for (const el of inside) {
        if (el !== currentHost) el.remove();
      }
    }
    const parent = targetComposer.parentElement;
    if (parent && typeof parent.querySelectorAll === 'function') {
      const siblings = parent.querySelectorAll(`:scope > [data-gravitybox-hud="v2"][data-cascade-id="${cascadeId}"]`);
      for (const el of siblings) {
        if (el !== currentHost) el.remove();
      }
    }
  } catch {}
}

const BASE_HOST_STYLES = {
  alignItems: 'center',
  minWidth: '0',
  pointerEvents: 'none',
  userSelect: 'none',
  transform: 'none',
  filter: 'none',
  boxSizing: 'border-box',
};

function applyHostStylesForMode(host, mode, embeddedOpts = {}) {
  if (!host || !host.style) return;
  host.setAttribute('data-hud-layout', mode);
  if (mode === 'embedded') {
    const nextMarginLeft = embeddedOpts.hasFlexGrowSibling ? '8px' : embeddedOpts.useAutoMarginLeft ? 'auto' : '4px';
    Object.assign(host.style, BASE_HOST_STYLES, {
      display: 'inline-flex',
      justifyContent: 'flex-end',
      width: 'auto',
      maxWidth: embeddedOpts.maxWidthPx ? `${Math.floor(embeddedOpts.maxWidthPx)}px` : '100%',
      height: '22px',
      flex: '0 1 auto',
      flexShrink: '1',
      overflow: 'hidden',
      marginTop: '0px',
      marginBottom: '0px',
      marginLeft: nextMarginLeft,
      marginRight: '6px',
      alignSelf: 'center',
      translate: 'none',
    });
    host.style.setProperty?.('--hud-offset', '0px');
    return;
  }
  const isDocked = mode === 'docked';
  Object.assign(host.style, BASE_HOST_STYLES, {
    display: 'flex',
    justifyContent: isDocked ? 'flex-end' : 'center',
    width: '100%',
    maxWidth: '100%',
    height: isDocked ? '20px' : '24px',
    flex: '',
    flexShrink: '',
    overflow: '',
    marginTop: isDocked ? '2px' : '4px',
    marginBottom: isDocked ? '2px' : '4px',
    marginLeft: '0px',
    marginRight: '0px',
    alignSelf: '',
    ...(isDocked ? { translate: 'none' } : {}),
  });
  if (isDocked) {
    host.style.setProperty?.('--hud-offset', '0px');
  }
}

function mountHostAfterComposer(targetComposer, host) {
  if (host.previousElementSibling === targetComposer && host.parentElement === targetComposer.parentElement) {
    return false;
  }
  if (typeof targetComposer.insertAdjacentElement === 'function') {
    targetComposer.insertAdjacentElement('afterend', host);
    return true;
  }
  if (targetComposer.parentNode) {
    targetComposer.parentNode.appendChild(host);
    return true;
  }
  return false;
}

/**
 * Place and validate `inst.host` according to `inst.requestedLayoutMode`, applying
 * automatic graceful fallback `embedded -> docked -> capsule`.
 * @param {any} inst
 * @param {HTMLElement} targetComposer
 * @param {{ forceRetry?: boolean }} [opts]
 * @returns {{ effectiveMode: 'embedded' | 'docked' | 'capsule', fallbackReason: string | null, moved: boolean, toolbar: HTMLElement | null, availableWidth: number }}
 */
export function hudLayoutPlaceAndVerify(inst, targetComposer, opts = {}) {
  const host = inst?.host;
  if (!host || !targetComposer) {
    return {
      effectiveMode: DEFAULT_HUD_LAYOUT_MODE,
      fallbackReason: 'missing_host',
      moved: false,
      toolbar: null,
      availableWidth: 0,
    };
  }

  deduplicateStaleHosts(targetComposer, host, inst.cascadeId);

  const requested = normalizeHudLayoutMode(inst.requestedLayoutMode, DEFAULT_HUD_LAYOUT_MODE);
  const wasFallbackFromEmbedded = requested === 'embedded' && inst.effectiveLayoutMode !== 'embedded';
  let moved = false;
  let effectiveMode = requested;
  let fallbackReason = null;
  let activeToolbar = null;
  let embeddedMaxWidth = 0;

  if (requested !== 'embedded') {
    inst.embeddedFailureState = null;
  }

  if (requested === 'embedded') {
    const slot = findComposerToolbarSlot(targetComposer, host, {
      promoteFromFallback: wasFallbackFromEmbedded,
    });
    if (slot.ok && slot.toolbar) {
      const failState = opts.forceRetry ? null : inst.embeddedFailureState;
      const curComposerW = Math.round(slot.composerRect?.width ?? 0);
      const curToolbarW = Math.round(slot.toolbarRect?.width ?? 0);
      const suppressedByLatch = Boolean(
        wasFallbackFromEmbedded &&
          failState &&
          failState.toolbar === slot.toolbar &&
          curComposerW < failState.composerW + HUD_LAYOUT_THRESHOLDS.retryWidthGrowthHysteresis &&
          curToolbarW < failState.toolbarW + HUD_LAYOUT_THRESHOLDS.retryWidthGrowthHysteresis,
      );
      if (suppressedByLatch) {
        fallbackReason = failState.reason;
        effectiveMode = 'docked';
      } else {
        const maxWidthPx = Math.max(HUD_LAYOUT_THRESHOLDS.minEmbeddedHostWidth, Math.floor(slot.freeWidth));
        const alreadyInSlot =
          host.parentElement === slot.toolbar &&
          ((slot.insertBeforeNode && host.nextElementSibling === slot.insertBeforeNode) ||
            (!slot.insertBeforeNode && slot.toolbar.lastElementChild === host));
        const prevMaxW = Number(inst.embeddedMaxWidth) || 0;
        const shouldRewriteStyles =
          !alreadyInSlot || inst.effectiveLayoutMode !== 'embedded' || Math.abs(maxWidthPx - prevMaxW) >= 4;
        if (shouldRewriteStyles) {
          applyHostStylesForMode(host, 'embedded', {
            useAutoMarginLeft: slot.useAutoMarginLeft,
            hasFlexGrowSibling: slot.hasFlexGrowSibling,
            maxWidthPx,
          });
          if (typeof inst.handleContainerResize === 'function' && maxWidthPx > 0) {
            inst.handleContainerResize(maxWidthPx);
          }
        }
        if (!alreadyInSlot) {
          if (slot.insertBeforeNode && slot.insertBeforeNode.parentElement === slot.toolbar) {
            slot.toolbar.insertBefore(host, slot.insertBeforeNode);
          } else {
            slot.toolbar.appendChild(host);
          }
          moved = true;
        }
        const check = verifyEmbeddedPlacement({ host, targetComposer, slot });
        if (check.ok) {
          effectiveMode = 'embedded';
          fallbackReason = null;
          activeToolbar = slot.toolbar;
          embeddedMaxWidth = maxWidthPx;
          inst.embeddedFailureState = null;
        } else {
          fallbackReason = check.reason;
          effectiveMode = 'docked';
          inst.embeddedFailureState = {
            toolbar: slot.toolbar,
            composerW: curComposerW,
            toolbarW: curToolbarW,
            reason: check.reason,
          };
        }
      }
    } else {
      fallbackReason = slot.reason || 'no_toolbar_anchor';
      effectiveMode = 'docked';
      if (slot.toolbar && inst.embeddedFailureState?.toolbar && inst.embeddedFailureState.toolbar !== slot.toolbar) {
        inst.embeddedFailureState = null;
      }
    }
  }

  if (effectiveMode === 'docked') {
    applyHostStylesForMode(host, 'docked');
    if (mountHostAfterComposer(targetComposer, host)) {
      moved = true;
    }
    const dockCheck = verifyDockedPlacement({ host, targetComposer });
    if (!dockCheck.ok) {
      fallbackReason = fallbackReason ? `${fallbackReason}|${dockCheck.reason}` : dockCheck.reason;
      effectiveMode = 'capsule';
    }
  }

  if (effectiveMode === 'capsule') {
    applyHostStylesForMode(host, 'capsule');
    if (mountHostAfterComposer(targetComposer, host)) {
      moved = true;
    }
  }

  const prevEffective = inst.effectiveLayoutMode;
  const prevReason = inst.layoutFallbackReason;
  inst.effectiveLayoutMode = effectiveMode;
  inst.layoutFallbackReason = fallbackReason;
  inst.embeddedToolbar = activeToolbar;
  inst.embeddedMaxWidth = embeddedMaxWidth;

  if (effectiveMode !== requested && (prevEffective !== effectiveMode || prevReason !== fallbackReason)) {
    try {
      if (typeof console !== 'undefined' && typeof console.debug === 'function') {
        console.debug(
          `[GravityBox HUD] layout fallback: ${requested} -> ${effectiveMode} (${fallbackReason || 'auto'})`,
        );
      }
    } catch {}
  }

  return { effectiveMode, fallbackReason, moved, toolbar: activeToolbar, availableWidth: embeddedMaxWidth };
}
