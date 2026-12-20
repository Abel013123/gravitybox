/**
 * GravityBox In-IDE Markdown Typography Polish (Pure CSS, CDP Isolated World)
 *
 * Original MIT-compatible stylesheet injected exclusively via a single
 * `<style id="gb-md-polish">` element using `createElement` + `textContent`
 * (zero raw HTML string injection).
 *
 * Design principles:
 * - Calm editorial CJK + Latin reading rhythm (generous leading, quiet list markers,
 *   tabular numbers in tables, non-italic CJK blockquotes with fading gradient wash,
 *   and fading hairline horizontal rules).
 * - Host-aware structure for Antigravity chat (`planner-response-text`, `agent-response`)
 *   and artifact documents (`artifact-view` markdown roots), including wrapped rich code
 *   blocks (sticky headers, no double borders), wrapped table frames, GitHub-style
 *   `.markdown-alert` callouts, and tactile task checkboxes.
 * - Uses `!important` strictly inside tightly scoped chat/artifact Markdown roots so
 *   host Tailwind/Prose utilities cannot silently swallow typography overrides, while
 *   explicitly excluding composer/input boxes, HUD shadow host, terminals, Monaco code
 *   editors, artifact toolbars, buttons, sidebars, navigation rails, and editable regions.
 * - Relies strictly on host CSS variables (`--primary`, `--vscode-charts-*`), `currentColor`,
 *   and `color-mix()` so Light, Dark, and High-Contrast themes remain 100% harmonious.
 */

export const MARKDOWN_POLISH_STYLE_ID = 'gb-md-polish';

const MD_EXCLUDE = [
  '.surface-composer',
  '.surface-composer *',
  '[data-testid="agent-input-box"]',
  '[data-testid="agent-input-box"] *',
  '[data-testid="artifact-editor-header"]',
  '[data-testid="artifact-editor-header"] *',
  '[data-gravitybox-hud]',
  '[data-gravitybox-hud] *',
  '.xterm',
  '.xterm *',
  '.monaco-editor',
  '.monaco-editor *',
  '[contenteditable="true"]',
  '[contenteditable="true"] *',
  '[role="navigation"]',
  '[role="navigation"] *',
  '[data-testid="sidebar-split"] > div:first-child',
  '[data-testid="sidebar-split"] > div:first-child *',
  '[data-testid="conversation-list-sidebar"]',
  '[data-testid="conversation-list-sidebar"] *',
  '[data-testid="conversation-row-sidebar"]',
  '[data-testid="conversation-row-sidebar"] *',
  '[data-testid="sidebar-navigation-items"]',
  '[data-testid="sidebar-navigation-items"] *',
  '[data-testid="settings-sidebar"]',
  '[data-testid="settings-sidebar"] *',
  '[data-testid="tab-file-tree-sidebar"]',
  '[data-testid="tab-file-tree-sidebar"] *',
  'aside',
  'aside *',
  'nav',
  'nav *',
].join(', ');

const MD_ROOT = `:is([data-message-author-role] :is(.markdown, .markdown-body, .prose, [data-testid="planner-response-text"], [data-testid="agent-response"]), [data-message-id] :is(.markdown, .markdown-body, .prose, [data-testid="planner-response-text"], [data-testid="agent-response"]), [data-testid="conversation-view"] :is([data-markdown-root], .markdown, .markdown-body, .prose), [data-testid="subagent-tab-conversation"] :is([data-markdown-root], .markdown, .markdown-body, .prose), [data-testid="side-question-tab-conversation"] :is([data-markdown-root], .markdown, .markdown-body, .prose), .chat-message :is(.markdown, .markdown-body, .prose), .message-content:is(.markdown, .markdown-body, .prose), .message-content :is(.markdown, .markdown-body, .prose), [data-testid="planner-response-text"], [data-testid="agent-response"], [data-testid="artifact-view"] :is([data-markdown-root], .markdown, .markdown-body, .prose, [data-testid="artifact-content"])):not(${MD_EXCLUDE})`;

const NOT_HOST_UI =
  ':not([contenteditable="true"]):not(.monaco-editor):not(.monaco-editor *):not(.xterm):not(.xterm *):not([data-gravitybox-hud]):not([data-gravitybox-hud] *)';

const NOT_EDITOR_OR_HUD = `${NOT_HOST_UI}:not(button):not(button *)`;

export const MARKDOWN_POLISH_CSS = `
/* GravityBox Markdown Typography Polish v2 (pure CSS, theme-adaptive editorial rhythm) */
[data-testid="artifact-view"]:not(${MD_EXCLUDE}) {
  --max-artifact-width: 56rem;
}

${MD_ROOT} {
  line-height: 1.72 !important;
  letter-spacing: 0.008em;
  text-rendering: optimizeLegibility;
  font-kerning: normal;
  overflow-wrap: break-word;
}

[data-testid="artifact-view"] :is([data-markdown-root], .markdown, .markdown-body, .prose, [data-testid="artifact-content"]):not(${MD_EXCLUDE}) {
  line-height: 1.74 !important;
}

${MD_ROOT} p${NOT_EDITOR_OR_HUD} {
  margin-top: 0 !important;
  margin-bottom: 0.88em !important;
  line-height: 1.72 !important;
}

${MD_ROOT} > p:last-child {
  margin-bottom: 0 !important;
}

${MD_ROOT} :is(strong, b)${NOT_EDITOR_OR_HUD} {
  font-weight: 600 !important;
}

/* Headings: airy rhythm, hairline anchors, comfortable scroll margin */
${MD_ROOT} :is(h1, h2, h3, h4)${NOT_EDITOR_OR_HUD} {
  font-weight: 600 !important;
  line-height: 1.34 !important;
  letter-spacing: -0.012em !important;
  margin-bottom: 0.52em !important;
  scroll-margin-top: 56px;
}

${MD_ROOT} h1${NOT_EDITOR_OR_HUD} {
  margin-top: 1.4em !important;
  padding-bottom: 0.34em !important;
  border-bottom: 1px solid color-mix(in srgb, currentColor 14%, transparent) !important;
}

${MD_ROOT} h2${NOT_EDITOR_OR_HUD} {
  margin-top: 1.28em !important;
  padding-bottom: 0.26em !important;
  border-bottom: 1px solid color-mix(in srgb, currentColor 11%, transparent) !important;
}

${MD_ROOT} h3${NOT_EDITOR_OR_HUD} {
  margin-top: 1.12em !important;
  padding-inline-start: 0.58em !important;
  border-inline-start: 2px solid color-mix(in srgb, var(--primary, currentColor) 58%, transparent) !important;
}

${MD_ROOT} h4${NOT_EDITOR_OR_HUD} {
  margin-top: 0.96em !important;
  opacity: 0.92;
}

${MD_ROOT} > :is(h1, h2, h3, h4):first-child {
  margin-top: 0.12em !important;
}

/* Inline code pills: airy light neutral tint + delicate hairline rim (preserve native scope mentions) */
${MD_ROOT} :not(pre) > code${NOT_EDITOR_OR_HUD} {
  padding: 0.08em 0.36em !important;
  margin: 0 0.04em !important;
  border-radius: 4.5px !important;
  font-size: 0.87em !important;
  line-height: 1.45 !important;
  border: 0 !important;
  box-shadow: inset 0 0 0 1px color-mix(in srgb, currentColor 6.5%, transparent) !important;
  background-color: color-mix(in srgb, currentColor 4%, transparent) !important;
}

${MD_ROOT} .context-scope-mention {
  display: inline;
  padding: 0 !important;
  border: 0 !important;
  background: transparent !important;
  box-shadow: none !important;
}

/* Code blocks: calm editorial surface (porcelain in Light, deep obsidian in Dark) across bare and wrapped rich blocks */
${MD_ROOT} {
  --gb-md-code-bg: color-mix(in srgb, var(--background, rgb(255 255 255)) 97.2%, rgb(15 23 42));
  --gb-md-code-hdr-bg: color-mix(in srgb, var(--background, rgb(255 255 255)) 94.5%, rgb(15 23 42));
}

:is(html.dark, body.dark, .vscode-dark, [data-theme="dark"]):not(.light):not(.theme-light) ${MD_ROOT} {
  --gb-md-code-bg: color-mix(in srgb, var(--card, rgb(22 24 30)) 82%, var(--background, rgb(12 13 17)));
  --gb-md-code-hdr-bg: color-mix(in srgb, var(--card, rgb(26 28 36)) 95.5%, rgb(255 255 255));
}

${MD_ROOT} pre:not(:has(> div))${NOT_EDITOR_OR_HUD} {
  padding: 0.85em 1.05em !important;
  margin: 0.9em 0 !important;
  border-radius: 10px !important;
  border: 1px solid color-mix(in srgb, currentColor 9.5%, transparent) !important;
  background-color: var(--gb-md-code-bg) !important;
  box-shadow: 0 1px 2px color-mix(in srgb, currentColor 3.5%, transparent) !important;
  overflow-x: auto !important;
  overflow-y: hidden;
  max-width: 100%;
  line-height: 1.58 !important;
  scrollbar-width: thin;
  contain: layout style;
}

${MD_ROOT} pre:has(> div)${NOT_EDITOR_OR_HUD} {
  padding: 0 !important;
  margin: 0.9em 0 !important;
  border: 0 !important;
  background: transparent !important;
  box-shadow: none !important;
  overflow: visible !important;
  max-width: 100%;
}

${MD_ROOT} pre${NOT_EDITOR_OR_HUD} > div:is(.border, .bg-muted, [class*="rounded"], .code-block) {
  border-radius: 10px !important;
  border: 1px solid color-mix(in srgb, currentColor 9.5%, transparent) !important;
  background-color: var(--gb-md-code-bg) !important;
  box-shadow: 0 1px 2px color-mix(in srgb, currentColor 3.5%, transparent) !important;
  overflow: visible;
}

${MD_ROOT} pre${NOT_EDITOR_OR_HUD} > div > div.border-b:first-child {
  position: sticky !important;
  top: 0 !important;
  z-index: 2;
  border-radius: 9px 9px 0 0 !important;
  background-color: var(--gb-md-code-hdr-bg) !important;
  border-bottom: 1px solid color-mix(in srgb, currentColor 7.5%, transparent) !important;
  backdrop-filter: blur(8px);
}

${MD_ROOT} pre${NOT_EDITOR_OR_HUD} > div > div:nth-child(2) {
  background-color: transparent !important;
  border-radius: 0 0 9px 9px !important;
  overflow-x: auto;
  scrollbar-width: thin;
  contain: layout style;
}

${MD_ROOT} pre${NOT_EDITOR_OR_HUD} > div > div:nth-child(2) > :is(pre, code, .code-block, .shiki, div:not(.code-line)) {
  background-color: transparent !important;
}

${MD_ROOT} pre${NOT_EDITOR_OR_HUD} > code {
  padding: 0 !important;
  margin: 0 !important;
  border: 0 !important;
  border-radius: 0 !important;
  background: transparent !important;
  box-shadow: none !important;
  font-size: 0.88em;
  line-height: inherit;
}

/* Lists, quiet markers, and high-clarity task checklists (completed vs pending at a glance) */
${MD_ROOT} :is(ul, ol)${NOT_EDITOR_OR_HUD} {
  margin-top: 0.45em !important;
  margin-bottom: 0.88em !important;
  padding-inline-start: 1.55em !important;
}

${MD_ROOT} li${NOT_EDITOR_OR_HUD} {
  margin-top: 0.3em !important;
  margin-bottom: 0.3em !important;
  line-height: 1.72 !important;
}

${MD_ROOT} li${NOT_EDITOR_OR_HUD}::marker {
  color: color-mix(in srgb, currentColor 50%, transparent) !important;
}

${MD_ROOT} li > p${NOT_EDITOR_OR_HUD} {
  margin-bottom: 0.42em !important;
}

${MD_ROOT} li > :is(ul, ol)${NOT_EDITOR_OR_HUD} {
  margin-top: 0.32em !important;
  margin-bottom: 0.38em !important;
}

${MD_ROOT} :is(ul.contains-task-list, ul:has(> li > input[type="checkbox"]), ul:has(> li > p > input[type="checkbox"]))${NOT_EDITOR_OR_HUD} {
  list-style: none !important;
  padding-inline-start: 0.15em !important;
}

${MD_ROOT} :is(li:has(> input[type="checkbox"]), li:has(> p > input[type="checkbox"]))${NOT_EDITOR_OR_HUD} {
  list-style: none !important;
  position: relative !important;
  padding-inline-start: 1.65em !important;
  margin-top: 0.36em !important;
  margin-bottom: 0.36em !important;
}

${MD_ROOT} :is(li, .task-list-item) input[type="checkbox"]${NOT_EDITOR_OR_HUD} {
  appearance: none !important;
  -webkit-appearance: none !important;
  opacity: 1 !important;
  box-sizing: border-box !important;
  width: 15px !important;
  height: 15px !important;
  margin: 0 !important;
  padding: 0 !important;
  border-radius: 4.5px !important;
  border: 1.5px solid color-mix(in srgb, currentColor 42%, transparent) !important;
  background-color: color-mix(in srgb, currentColor 3%, transparent) !important;
  background-image: none !important;
  position: absolute !important;
  inset-inline-start: 0 !important;
  top: 0.34em !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  cursor: default !important;
  pointer-events: none;
}

${MD_ROOT} :is(li, .task-list-item) input[type="checkbox"]${NOT_EDITOR_OR_HUD}:checked {
  --gb-task-done: color-mix(in srgb, var(--vscode-charts-green, rgb(16 148 88)) 55%, rgb(13 122 72));
  border-color: var(--gb-task-done) !important;
  background-color: var(--gb-task-done) !important;
  background-image: none !important;
  box-shadow: 0 1px 2px color-mix(in srgb, var(--gb-task-done) 35%, transparent) !important;
}

${MD_ROOT} :is(li, .task-list-item) input[type="checkbox"]${NOT_EDITOR_OR_HUD}:checked::after {
  content: "" !important;
  display: block !important;
  width: 8px !important;
  height: 4.5px !important;
  border-left: 1.9px solid rgb(255 255 255) !important;
  border-bottom: 1.9px solid rgb(255 255 255) !important;
  transform: rotate(-45deg) translate(0.5px, -1px) !important;
}

/* Antigravity native circular task checkboxes (.rounded-full.border / [role="checkbox"]) */
${MD_ROOT} li${NOT_EDITOR_OR_HUD} :is(
  [role="checkbox"]:not([aria-checked="true"]):not([data-state="checked"]),
  .rounded-full[class*="border"]:empty,
  .rounded-full[class*="ring"]:empty
):not([data-testid="entity-pill"]):not(.inline-pill):not([data-testid="resource-link"])${NOT_HOST_UI} {
  border-width: 1.5px !important;
  border-color: color-mix(in srgb, currentColor 38%, transparent) !important;
  background-color: color-mix(in srgb, currentColor 3%, transparent) !important;
  box-shadow: none !important;
  opacity: 1 !important;
  text-decoration: none !important;
}

${MD_ROOT} li${NOT_EDITOR_OR_HUD} :is(
  [role="checkbox"][aria-checked="true"],
  [role="checkbox"][data-state="checked"],
  .rounded-full[class*="border"]:has(> svg:only-child),
  .rounded-full[class*="ring"]:has(> svg:only-child),
  .rounded-full.bg-primary,
  .border-primary.bg-primary
):not([data-testid="entity-pill"]):not(.inline-pill):not([data-testid="resource-link"])${NOT_HOST_UI} {
  --gb-task-done: color-mix(in srgb, var(--vscode-charts-green, rgb(16 148 88)) 55%, rgb(13 122 72));
  border-width: 1.5px !important;
  border-color: var(--gb-task-done) !important;
  background-color: var(--gb-task-done) !important;
  color: rgb(255 255 255) !important;
  box-shadow: 0 1px 3px color-mix(in srgb, var(--gb-task-done) 40%, transparent) !important;
  opacity: 1 !important;
  text-decoration: none !important;
}

${MD_ROOT} li${NOT_EDITOR_OR_HUD} :is(
  [role="checkbox"][aria-checked="true"],
  [role="checkbox"][data-state="checked"],
  .rounded-full[class*="border"]:has(> svg:only-child),
  .rounded-full[class*="ring"]:has(> svg:only-child),
  .rounded-full.bg-primary,
  .border-primary.bg-primary
):not([data-testid="entity-pill"]):not(.inline-pill):not([data-testid="resource-link"])${NOT_HOST_UI} svg {
  color: rgb(255 255 255) !important;
  stroke: rgb(255 255 255) !important;
  stroke-width: 2.5 !important;
  opacity: 1 !important;
}

/* Antigravity direct inline SVG circle-check task icons (Lucide CircleCheck / Circle) */
${MD_ROOT} li${NOT_EDITOR_OR_HUD} > svg:first-child:has(circle):has(path, polyline) circle,
${MD_ROOT} li${NOT_EDITOR_OR_HUD} > :is(span, div, button):first-child:not([data-testid="entity-pill"]):not(.inline-pill)${NOT_HOST_UI} > svg:only-child:has(circle):has(path, polyline) circle {
  fill: color-mix(in srgb, var(--vscode-charts-green, rgb(16 148 88)) 55%, rgb(13 122 72)) !important;
  stroke: color-mix(in srgb, var(--vscode-charts-green, rgb(16 148 88)) 55%, rgb(13 122 72)) !important;
}

${MD_ROOT} li${NOT_EDITOR_OR_HUD} > svg:first-child:has(circle):has(path, polyline) :is(path, polyline),
${MD_ROOT} li${NOT_EDITOR_OR_HUD} > :is(span, div, button):first-child:not([data-testid="entity-pill"]):not(.inline-pill)${NOT_HOST_UI} > svg:only-child:has(circle):has(path, polyline) :is(path, polyline) {
  stroke: rgb(255 255 255) !important;
  stroke-width: 2.4 !important;
}

${MD_ROOT} li${NOT_EDITOR_OR_HUD} > svg:first-child:has(circle):not(:has(path, polyline)) circle,
${MD_ROOT} li${NOT_EDITOR_OR_HUD} > :is(span, div, button):first-child:not([data-testid="entity-pill"]):not(.inline-pill)${NOT_HOST_UI} > svg:only-child:has(circle):not(:has(path, polyline)) circle {
  stroke: color-mix(in srgb, currentColor 38%, transparent) !important;
  fill: transparent !important;
}

/* Completed task text dimming + strikethrough (zero nested :has(); handles native flex children too) */
${MD_ROOT} li${NOT_EDITOR_OR_HUD}:has(
  > input[type="checkbox"]:checked,
  > p > input[type="checkbox"]:checked,
  > [role="checkbox"][aria-checked="true"],
  > [role="checkbox"][data-state="checked"],
  > .rounded-full[class*="border"] > svg:only-child,
  > .rounded-full[class*="ring"] > svg:only-child,
  > .rounded-full.bg-primary,
  > :is(span, div, button):first-child > [role="checkbox"][aria-checked="true"],
  > :is(span, div, button):first-child > [role="checkbox"][data-state="checked"],
  > :is(span, div, button):first-child > .rounded-full[class*="border"] > svg:only-child,
  > :is(span, div, button):first-child > .rounded-full.bg-primary
),
${MD_ROOT} li${NOT_EDITOR_OR_HUD}:has(> svg:first-child circle):has(> svg:first-child :is(path, polyline)),
${MD_ROOT} li${NOT_EDITOR_OR_HUD}:has(> :is(span, div, button):first-child > svg:only-child circle):has(> :is(span, div, button):first-child > svg:only-child :is(path, polyline)) {
  color: color-mix(in srgb, currentColor 54%, transparent) !important;
  text-decoration: line-through !important;
  text-decoration-thickness: 1px !important;
  text-decoration-color: color-mix(in srgb, currentColor 42%, transparent) !important;
}

${MD_ROOT} li${NOT_EDITOR_OR_HUD}:has(
  > [role="checkbox"][aria-checked="true"],
  > [role="checkbox"][data-state="checked"],
  > .rounded-full[class*="border"] > svg:only-child,
  > .rounded-full[class*="ring"] > svg:only-child,
  > .rounded-full.bg-primary
) > :not(input):not([role="checkbox"]):not(.rounded-full):not(svg),
${MD_ROOT} li${NOT_EDITOR_OR_HUD}:has(> svg:first-child circle):has(> svg:first-child :is(path, polyline)) > :not(svg),
${MD_ROOT} li${NOT_EDITOR_OR_HUD}:has(> :is(span, div, button):first-child > svg:only-child circle):has(> :is(span, div, button):first-child > svg:only-child :is(path, polyline)) > :not(:first-child) {
  color: color-mix(in srgb, currentColor 54%, transparent) !important;
  text-decoration: line-through !important;
  text-decoration-thickness: 1px !important;
  text-decoration-color: color-mix(in srgb, currentColor 42%, transparent) !important;
}

${MD_ROOT} li.task-list-item.task-checked > .task-checked-content {
  opacity: 0.56 !important;
  text-decoration: line-through !important;
  text-decoration-color: color-mix(in srgb, currentColor 42%, transparent) !important;
}

/* Soft-fading editorial blockquotes (non-italic CJK-friendly) and semantic Markdown alerts */
${MD_ROOT} blockquote${NOT_EDITOR_OR_HUD} {
  margin: 0.92em 0 !important;
  padding: 0.58em 1.05em 0.58em 1em !important;
  border: 0 !important;
  border-inline-start: 2px solid color-mix(in srgb, var(--primary, currentColor) 65%, transparent) !important;
  border-radius: 2px 8px 8px 2px !important;
  background-color: transparent !important;
  background-image: linear-gradient(
    90deg,
    color-mix(in srgb, var(--primary, currentColor) 8%, transparent) 0%,
    color-mix(in srgb, currentColor 3.5%, transparent) 72%,
    transparent 100%
  ) !important;
  box-shadow: none !important;
  font-style: normal !important;
}

${MD_ROOT} blockquote${NOT_EDITOR_OR_HUD} :not(pre) > code {
  background-color: color-mix(in srgb, currentColor 5%, transparent) !important;
  box-shadow: inset 0 0 0 1px color-mix(in srgb, currentColor 8%, transparent) !important;
}

${MD_ROOT} blockquote > :first-child {
  margin-top: 0 !important;
}

${MD_ROOT} blockquote > :last-child {
  margin-bottom: 0 !important;
}

/* 5-color semantic Markdown alerts (Note / Tip / Important / Warning / Caution) with Light & Dark palettes */
${MD_ROOT} .markdown-alert${NOT_EDITOR_OR_HUD} {
  --gb-md-alert: rgb(29 78 216);
  margin: 0.92em 0 !important;
  padding: 0.62em 1.05em 0.62em 1em !important;
  border: 0 !important;
  border-inline-start: 2.5px solid color-mix(in srgb, var(--gb-md-alert) 78%, transparent) !important;
  border-radius: 2px 8px 8px 2px !important;
  background-color: transparent !important;
  background-image: linear-gradient(
    90deg,
    color-mix(in srgb, var(--gb-md-alert) 9%, transparent) 0%,
    color-mix(in srgb, var(--gb-md-alert) 3%, transparent) 72%,
    transparent 100%
  ) !important;
  box-shadow: none !important;
}

${MD_ROOT} .markdown-alert.markdown-alert-note${NOT_EDITOR_OR_HUD} {
  --gb-md-alert: rgb(29 78 216);
}

${MD_ROOT} .markdown-alert.markdown-alert-tip${NOT_EDITOR_OR_HUD} {
  --gb-md-alert: rgb(21 128 61);
}

${MD_ROOT} .markdown-alert.markdown-alert-important${NOT_EDITOR_OR_HUD} {
  --gb-md-alert: rgb(109 40 217);
}

${MD_ROOT} .markdown-alert.markdown-alert-warning${NOT_EDITOR_OR_HUD} {
  --gb-md-alert: rgb(180 83 9);
}

${MD_ROOT} .markdown-alert.markdown-alert-caution${NOT_EDITOR_OR_HUD} {
  --gb-md-alert: rgb(185 28 28);
}

:is(html.dark, body.dark, .vscode-dark, [data-theme="dark"]):not(.light):not(.theme-light) ${MD_ROOT} .markdown-alert${NOT_EDITOR_OR_HUD},
:is(html.dark, body.dark, .vscode-dark, [data-theme="dark"]):not(.light):not(.theme-light) ${MD_ROOT} .markdown-alert.markdown-alert-note${NOT_EDITOR_OR_HUD} {
  --gb-md-alert: rgb(96 165 250);
}

:is(html.dark, body.dark, .vscode-dark, [data-theme="dark"]):not(.light):not(.theme-light) ${MD_ROOT} .markdown-alert.markdown-alert-tip${NOT_EDITOR_OR_HUD} {
  --gb-md-alert: rgb(74 222 128);
}

:is(html.dark, body.dark, .vscode-dark, [data-theme="dark"]):not(.light):not(.theme-light) ${MD_ROOT} .markdown-alert.markdown-alert-important${NOT_EDITOR_OR_HUD} {
  --gb-md-alert: rgb(167 139 250);
}

:is(html.dark, body.dark, .vscode-dark, [data-theme="dark"]):not(.light):not(.theme-light) ${MD_ROOT} .markdown-alert.markdown-alert-warning${NOT_EDITOR_OR_HUD} {
  --gb-md-alert: rgb(251 191 36);
}

:is(html.dark, body.dark, .vscode-dark, [data-theme="dark"]):not(.light):not(.theme-light) ${MD_ROOT} .markdown-alert.markdown-alert-caution${NOT_EDITOR_OR_HUD} {
  --gb-md-alert: rgb(248 113 113);
}

${MD_ROOT} .markdown-alert > .markdown-alert-title {
  color: var(--gb-md-alert) !important;
  font-weight: 600 !important;
}

${MD_ROOT} .markdown-alert > .markdown-alert-title svg {
  color: var(--gb-md-alert) !important;
  fill: currentColor !important;
}

/* Editorial horizontal-rule tables: single outermost frame across all host wrapper topologies, clean surface, tabular figures */
${MD_ROOT} :is(.agy-md-table.md-table-frame, .md-table-host > .md-table-scroll)${NOT_EDITOR_OR_HUD} {
  margin: 0.9em 0 !important;
  border-radius: 10px !important;
  border: 1px solid color-mix(in srgb, currentColor 11%, transparent) !important;
  background-color: transparent !important;
  box-shadow: 0 1px 2px color-mix(in srgb, currentColor 4%, transparent) !important;
  contain: layout style;
}

${MD_ROOT} .md-table-scroll${NOT_EDITOR_OR_HUD} {
  overflow-x: auto;
  scrollbar-width: thin;
}

${MD_ROOT} :is(.agy-md-table.md-table-frame, .md-table-host > .md-table-scroll) :is(.agy-md-table.md-table-frame, .agy-md-table, .md-table-frame, .md-table-host, .md-table-scroll)${NOT_EDITOR_OR_HUD} {
  margin: 0 !important;
  border: 0 !important;
  border-radius: 9px !important;
  background-color: transparent !important;
  box-shadow: none !important;
}

${MD_ROOT} table${NOT_EDITOR_OR_HUD} {
  border-collapse: separate !important;
  border-spacing: 0 !important;
  margin: 0 !important;
  border: 0 !important;
  border-radius: 0 !important;
  box-shadow: none !important;
  background-color: transparent !important;
  width: 100%;
  font-size: 0.93em;
}

${MD_ROOT} > table:not(.md-table-el)${NOT_EDITOR_OR_HUD},
${MD_ROOT} blockquote > table:not(.md-table-el)${NOT_EDITOR_OR_HUD} {
  margin: 0.9em 0 !important;
  max-width: 100%;
  border: 1px solid color-mix(in srgb, currentColor 11%, transparent) !important;
  border-radius: 10px !important;
  overflow: hidden;
}

${MD_ROOT} :is(thead, tbody, tfoot, tr)${NOT_EDITOR_OR_HUD} {
  background-color: transparent !important;
}

${MD_ROOT} :is(th, td)${NOT_EDITOR_OR_HUD} {
  padding: 0.56em 0.88em !important;
  border: 0 !important;
  background-color: transparent !important;
  text-align: start;
  vertical-align: top;
  font-variant-numeric: tabular-nums !important;
}

${MD_ROOT} thead th${NOT_EDITOR_OR_HUD} {
  font-weight: 600 !important;
  background-color: color-mix(in srgb, currentColor 2.6%, transparent) !important;
  border-bottom: 1px solid color-mix(in srgb, currentColor 10%, transparent) !important;
}

${MD_ROOT} tbody tr + tr td${NOT_EDITOR_OR_HUD} {
  border-top: 1px solid color-mix(in srgb, currentColor 7%, transparent) !important;
}

${MD_ROOT} tbody tr:hover td${NOT_EDITOR_OR_HUD} {
  background-color: color-mix(in srgb, currentColor 2.8%, transparent) !important;
  transition: background-color 110ms ease;
}

/* Refined prose links (excluding native entity/resource pills) */
${MD_ROOT} a:not([data-testid="entity-pill"]):not(.inline-pill):not([data-testid="resource-link"])${NOT_EDITOR_OR_HUD} {
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 2.5px;
  text-decoration-color: color-mix(in srgb, currentColor 44%, transparent);
  transition: text-decoration-color 120ms ease;
}

${MD_ROOT} a:not([data-testid="entity-pill"]):not(.inline-pill):not([data-testid="resource-link"])${NOT_EDITOR_OR_HUD}:hover {
  text-decoration-color: currentColor;
}

/* Fading hairline horizontal rule */
${MD_ROOT} hr${NOT_EDITOR_OR_HUD} {
  border: 0 !important;
  height: 1px !important;
  margin: 1.3em 0 !important;
  background: linear-gradient(
    90deg,
    transparent,
    color-mix(in srgb, currentColor 18%, transparent) 16%,
    color-mix(in srgb, currentColor 18%, transparent) 84%,
    transparent
  ) !important;
}

@media (prefers-reduced-motion: reduce) {
  ${MD_ROOT} :is(tbody tr td, a, .task-list-item input[type="checkbox"]) {
    transition: none;
  }
}
`.trim();

function computeStylesheetVersion(css: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < css.length; i += 1) {
    hash ^= css.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return `v2-${(hash >>> 0).toString(16)}`;
}

export const MARKDOWN_POLISH_VERSION = computeStylesheetVersion(MARKDOWN_POLISH_CSS);

export interface MarkdownPolishApi {
  styleId: string;
  version: string;
  apply(enabled: boolean): boolean;
  remove(): boolean;
  isActive(): boolean;
}

export function removeMarkdownPolish(
  doc: Document | null | undefined = typeof document !== 'undefined' ? document : null,
): boolean {
  if (!doc || typeof doc.getElementById !== 'function') return false;
  let removed = false;
  let existing = doc.getElementById(MARKDOWN_POLISH_STYLE_ID);
  while (existing) {
    existing.remove();
    removed = true;
    existing = doc.getElementById(MARKDOWN_POLISH_STYLE_ID);
  }
  return removed;
}

export function applyMarkdownPolish(
  enabled: boolean,
  doc: Document | null | undefined = typeof document !== 'undefined' ? document : null,
): boolean {
  if (!doc) return false;
  if (!enabled) {
    removeMarkdownPolish(doc);
    return false;
  }
  const existing = typeof doc.getElementById === 'function' ? doc.getElementById(MARKDOWN_POLISH_STYLE_ID) : null;
  if (existing && existing.tagName && existing.tagName.toUpperCase() === 'STYLE') {
    if (existing.textContent !== MARKDOWN_POLISH_CSS) {
      existing.textContent = MARKDOWN_POLISH_CSS;
    }
    if (typeof existing.setAttribute === 'function') {
      existing.setAttribute('data-gravitybox-md-polish', MARKDOWN_POLISH_VERSION);
    }
    return true;
  }
  if (existing) {
    existing.remove();
  }
  const container = doc.head || doc.documentElement;
  if (!container || typeof doc.createElement !== 'function') return false;
  const styleEl = doc.createElement('style');
  styleEl.id = MARKDOWN_POLISH_STYLE_ID;
  styleEl.setAttribute('data-gravitybox-md-polish', MARKDOWN_POLISH_VERSION);
  styleEl.textContent = MARKDOWN_POLISH_CSS;
  container.appendChild(styleEl);
  return true;
}

export function isMarkdownPolishActive(
  doc: Document | null | undefined = typeof document !== 'undefined' ? document : null,
): boolean {
  if (!doc || typeof doc.getElementById !== 'function') return false;
  const el = doc.getElementById(MARKDOWN_POLISH_STYLE_ID);
  return Boolean(el && el.isConnected !== false);
}

export function registerMarkdownPolishApi(
  scope: Record<string, unknown> = globalThis as Record<string, unknown>,
): MarkdownPolishApi {
  const api: MarkdownPolishApi = {
    styleId: MARKDOWN_POLISH_STYLE_ID,
    version: MARKDOWN_POLISH_VERSION,
    apply(enabled: boolean): boolean {
      return applyMarkdownPolish(Boolean(enabled));
    },
    remove(): boolean {
      return removeMarkdownPolish();
    },
    isActive(): boolean {
      return isMarkdownPolishActive();
    },
  };
  scope.__GRAVITYBOX_MD_POLISH__ = api;
  return api;
}

/**
 * Self-contained CDP isolated-world script for toggling `#gb-md-polish` even when
 * neither the localization engine nor the HUD runtime is loaded (e.g. observe-only mode).
 */
export function buildStandaloneMarkdownPolishScript(enabled: boolean): string {
  const idJson = JSON.stringify(MARKDOWN_POLISH_STYLE_ID);
  if (!enabled) {
    return `(function(){if(typeof window!=='undefined'&&window.self!==window.top)return;if(globalThis.__GRAVITYBOX_MD_POLISH__){globalThis.__GRAVITYBOX_MD_POLISH__.remove();}var d=typeof document!=='undefined'?document:null;if(!d)return;var e=d.getElementById(${idJson});while(e){e.remove();e=d.getElementById(${idJson});}})()`;
  }
  const cssJson = JSON.stringify(MARKDOWN_POLISH_CSS);
  const verJson = JSON.stringify(MARKDOWN_POLISH_VERSION);
  return `(function(){if(typeof window!=='undefined'&&window.self!==window.top)return;var ID=${idJson};var VER=${verJson};var CSS=${cssJson};function rm(){var d=typeof document!=='undefined'?document:null;if(!d)return false;var ok=false,e=d.getElementById(ID);while(e){e.remove();ok=true;e=d.getElementById(ID);}return ok;}function ap(on){var d=typeof document!=='undefined'?document:null;if(!d)return false;if(!on){rm();return false;}var ex=d.getElementById(ID);if(ex&&ex.tagName&&ex.tagName.toUpperCase()==='STYLE'){if(ex.textContent!==CSS)ex.textContent=CSS;ex.setAttribute('data-gravitybox-md-polish',VER);return true;}if(ex)ex.remove();var p=d.head||d.documentElement;if(!p)return false;var s=d.createElement('style');s.id=ID;s.setAttribute('data-gravitybox-md-polish',VER);s.textContent=CSS;p.appendChild(s);return true;}globalThis.__GRAVITYBOX_MD_POLISH__={styleId:ID,version:VER,apply:function(v){return ap(Boolean(v));},remove:rm,isActive:function(){var d=typeof document!=='undefined'?document:null;var e=d?d.getElementById(ID):null;return Boolean(e&&e.isConnected!==false);}};ap(true);})()`;
}
