/**
 * GravityBox Conversation Status HUD 可选内嵌风格（Embedded / Docked）样式片段。
 * 遵循轻量一体化设计：去除外层厚重胶囊底座，改为紧凑低干扰 inline 读数，
 * 同时完整保留原有向上展开详情 Popover 与无障碍焦点态。
 */

export const HUD_STYLES_LAYOUT_CSS = `
/* ==================== Embedded（方案二：真内嵌至 Composer 底部工具栏留白） ==================== */
:host([data-hud-layout="embedded"]) {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  width: auto;
  max-width: 100%;
  min-width: 0;
  height: 22px;
  overflow: hidden;
  pointer-events: none;
}

:host([data-hud-layout="embedded"]) .hud-container {
  justify-content: flex-end;
  width: auto;
  max-width: 100%;
  height: 22px;
  container-type: normal;
}

:host([data-hud-layout="embedded"]) .hud-dock-surface {
  gap: 1px;
  height: 22px;
  padding: 0 2px;
  border-radius: 6px;
  background-color: transparent;
  border-color: transparent;
  box-shadow: none;
  backdrop-filter: none;
  -webkit-backdrop-filter: none;
}

:host([data-hud-layout="embedded"]) .hud-seg-sep {
  height: 9px;
  margin: 0 1px;
  opacity: 0.72;
}

:host([data-hud-layout="embedded"]) .capsule {
  height: 20px;
  padding: 0 5px;
  border-radius: 5px;
  background-color: transparent;
  border-color: transparent;
  box-shadow: none;
  font-size: 10.5px;
  color: var(--hud-text-secondary);
}

:host([data-hud-layout="embedded"]) .capsule:hover,
:host([data-hud-layout="embedded"]) .capsule.is-active {
  background-color: var(--hud-bg-hover);
  border-color: transparent;
  color: var(--hud-text-primary);
  box-shadow: none;
}

:host([data-hud-layout="embedded"]) .capsule:focus-visible {
  background-color: var(--hud-bg-hover);
  border-color: var(--hud-accent-blue);
  color: var(--hud-text-primary);
  box-shadow: 0 0 0 1.5px var(--hud-accent-blue);
}

:host([data-hud-layout="embedded"]) .hud-status-dot {
  width: 5px;
  height: 5px;
  margin-right: 4px;
}

:host([data-hud-layout="embedded"]) .capsule-donut {
  margin-right: 4px;
}

/* ==================== Docked（方案一：外置隔离节点，去胶囊视觉贴合底部工具栏） ==================== */
:host([data-hud-layout="docked"]) {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  width: 100%;
  max-width: 100%;
  min-width: 0;
  height: 20px;
  pointer-events: none;
}

:host([data-hud-layout="docked"]) .hud-container {
  justify-content: flex-end;
  padding-inline: 8px;
  height: 20px;
}

:host([data-hud-layout="docked"]) .hud-container.is-ultra-compact,
:host([data-hud-layout="docked"]) .hud-container.is-micro-compact {
  justify-content: center;
  padding-inline: 2px;
}

:host([data-hud-layout="docked"]) .hud-dock-surface {
  gap: 1px;
  height: 20px;
  padding: 0 2px;
  border-radius: 6px;
  background-color: transparent;
  border-color: transparent;
  box-shadow: none;
  backdrop-filter: none;
  -webkit-backdrop-filter: none;
}

:host([data-hud-layout="docked"]) .hud-seg-sep {
  height: 9px;
  margin: 0 1px;
  opacity: 0.65;
}

:host([data-hud-layout="docked"]) .capsule {
  height: 18px;
  padding: 0 5px;
  border-radius: 4.5px;
  background-color: transparent;
  border-color: transparent;
  box-shadow: none;
  font-size: 10.5px;
  color: var(--hud-text-secondary);
}

:host([data-hud-layout="docked"]) .capsule:hover,
:host([data-hud-layout="docked"]) .capsule.is-active {
  background-color: var(--hud-bg-hover);
  border-color: transparent;
  color: var(--hud-text-primary);
  box-shadow: none;
}

:host([data-hud-layout="docked"]) .capsule:focus-visible {
  background-color: var(--hud-bg-hover);
  border-color: var(--hud-accent-blue);
  color: var(--hud-text-primary);
  box-shadow: 0 0 0 1.5px var(--hud-accent-blue);
}

:host([data-hud-layout="docked"]) .hud-status-dot {
  width: 5px;
  height: 5px;
  margin-right: 4px;
}

:host([data-hud-layout="docked"]) .capsule-donut {
  margin-right: 4px;
}
`;
