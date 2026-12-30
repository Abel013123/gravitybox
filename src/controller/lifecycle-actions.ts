import { isValidExecutionContextId } from '../cdp.js';
import { normalizeLocale } from '../i18n.js';
import type { CdpSessionManager } from './cdp-session-manager.js';
import type { HudCoordinator } from './hud-coordinator.js';
import {
  type AssistantStatus,
  type HudLayoutMode,
  normalizeHudLayoutModeValue,
  type PageSession,
  type TranslateFn,
} from './types.js';
import type { ControllerOptions } from './wire-deps.js';

export interface ControllerLifecycleHost {
  readonly sessions: CdpSessionManager;
  readonly hud: HudCoordinator;
  readonly options: ControllerOptions;
  readonly status: AssistantStatus;
  getLocale(): string;
  setLocaleValue(value: string): void;
  setConfiguredLanguage(value: string): void;
  getHudEnabled(): boolean;
  setHudEnabled(value: boolean): void;
  getHudLayoutMode?(): HudLayoutMode;
  setHudLayoutMode?(value: HudLayoutMode): void;
  getMarkdownPolishEnabled?(): boolean;
  setMarkdownPolishEnabled?(value: boolean): void;
  effectiveHudLocale(): string;
  clearBootCaches(): void;
  queueBootstrap(session: PageSession, reportUnhandledError?: boolean): Promise<void>;
  publish(mode?: string, message?: string): void;
  t: TranslateFn;
}

export async function transitionActiveSessionsToObserveOnlyForHost(host: ControllerLifecycleHost): Promise<void> {
  await host.sessions.waitForSyncIdle();
  host.hud.clearActivePanes();
  await Promise.all(
    [...host.sessions.pages.entries()].map(async ([id, session]) => {
      if (session.detaching) return;
      try {
        await session.updateChain.catch(() => {});
        host.hud.detachTarget(id);
        if (session.registration) {
          await session.cdp
            .send('Page.removeScriptToEvaluateOnNewDocument', { identifier: session.registration })
            .catch(() => {});
          session.registration = undefined;
        }
        const observeCtxId = session.contextId;
        const observeNavGen = session.navigationGeneration ?? 0;
        const keepMdPolish = host.getMarkdownPolishEnabled?.() === true;
        if (isValidExecutionContextId(observeCtxId)) {
          await host.sessions
            .evaluateInIsolatedWorld(
              session,
              observeCtxId,
              observeNavGen,
              '(globalThis.__GRAVITYBOX_HUD_V1__?.dispose?.())',
            )
            .catch(() => {});
          if (keepMdPolish) {
            await host.hud.syncMarkdownPolishInSession(session, observeCtxId, observeNavGen, true).catch(() => {});
          }
          await host.sessions.installObserveFocusListener(session);
        }
        if (keepMdPolish) {
          await host.sessions.applyDocumentRegistration(session).catch(() => {});
        }
      } catch {
        host.sessions.remoteRegistry.markRemoteSessionDisconnected(session);
        await host.sessions.detach(session);
        host.sessions.pages.delete(id);
      }
    }),
  );
}

export async function resumeConnectionForHost(host: ControllerLifecycleHost): Promise<void> {
  if (host.sessions.browser) await host.sessions.sync();
  else await host.sessions.tryConnect();
}

export async function setLocaleForHost(
  host: ControllerLifecycleHost,
  nextLocale: string,
  configuredLanguage?: string,
): Promise<void> {
  const resolved = normalizeLocale(nextLocale) ?? 'en';
  host.setLocaleValue(resolved);
  host.setConfiguredLanguage(configuredLanguage ?? resolved);
  host.status.errors = [];
  host.clearBootCaches();

  if (host.getHudEnabled()) {
    const effectiveHudLocale = host.effectiveHudLocale();
    await Promise.allSettled(
      [...host.sessions.pages.values()].map(async (session) => {
        await host.sessions.refreshRegistration(session);
        const ctxId = session.contextId;
        const navGen = session.navigationGeneration ?? 0;
        if (isValidExecutionContextId(ctxId) && !session.detaching) {
          await host.sessions.evaluateInIsolatedWorld(
            session,
            ctxId,
            navGen,
            `globalThis.__GRAVITYBOX_HUD_V1__?.setLanguage?.(${JSON.stringify(effectiveHudLocale)})`,
          );
        }
      }),
    );
    await host.hud.refreshAllForLocaleChange();
  }

  if (!host.sessions.browser && host.status.mode === 'debug-port-missing') {
    host.publish('debug-port-missing', host.t('status.debug_port_missing'));
    return;
  }
  const modeMessageKey =
    host.status.mode === 'starting'
      ? 'status.starting'
      : host.status.mode === 'waiting'
        ? 'status.waiting_app'
        : host.status.mode === 'waiting-window'
          ? 'status.waiting_supported_window'
          : host.status.mode === 'connected'
            ? host.getHudEnabled()
              ? 'status.connected_watch'
              : 'status.connected_hud_disabled'
            : undefined;
  host.publish(undefined, modeMessageKey ? host.t(modeMessageKey) : undefined);
}

export async function configureHudForHost(
  host: ControllerLifecycleHost,
  enabled: boolean,
  layoutMode?: HudLayoutMode,
): Promise<void> {
  host.setHudEnabled(enabled);
  host.options.hudEnabled = enabled;
  if (layoutMode !== undefined) {
    const resolvedLayout = normalizeHudLayoutModeValue(layoutMode, host.getHudLayoutMode?.() ?? 'capsule');
    host.setHudLayoutMode?.(resolvedLayout);
    host.options.hudLayoutMode = resolvedLayout;
  }
  host.clearBootCaches();
  if (!enabled) {
    await transitionActiveSessionsToObserveOnlyForHost(host);
    await resumeConnectionForHost(host);
    host.publish();
    return;
  }

  const effectiveHudLocale = host.effectiveHudLocale();
  await Promise.allSettled(
    [...host.sessions.pages.values()].map(async (session) => {
      if (session.detaching) return;
      await host.sessions.refreshRegistration(session);
      const ctxId = session.contextId;
      const navGen = session.navigationGeneration ?? 0;
      if (isValidExecutionContextId(ctxId)) {
        await host.hud.attachBridge(session);
        await host.hud.ensureMounted(session, ctxId, navGen, {
          locale: effectiveHudLocale,
          standalone: true,
        });
      } else {
        await host.queueBootstrap(session, false);
      }
    }),
  );
  await resumeConnectionForHost(host);
  await host.hud.refreshAllForLocaleChange();
  host.publish();
}

export async function configureHudLayoutForHost(
  host: ControllerLifecycleHost,
  layoutMode: HudLayoutMode,
): Promise<void> {
  const resolved = normalizeHudLayoutModeValue(layoutMode, host.getHudLayoutMode?.() ?? 'capsule');
  host.setHudLayoutMode?.(resolved);
  host.options.hudLayoutMode = resolved;
  host.clearBootCaches();
  await Promise.allSettled(
    [...host.sessions.pages.values()].map(async (session) => {
      await host.sessions.refreshRegistration(session);
      const ctxId = session.contextId;
      const navGen = session.navigationGeneration ?? 0;
      if (isValidExecutionContextId(ctxId) && !session.detaching && host.getHudEnabled()) {
        await host.sessions
          .evaluateInIsolatedWorld(
            session,
            ctxId,
            navGen,
            `(globalThis.__GRAVITYBOX_HUD_BOOT__&&(globalThis.__GRAVITYBOX_HUD_BOOT__.hudLayoutMode=${JSON.stringify(resolved)}),globalThis.__GRAVITYBOX_HUD_V1__?.setLayoutMode?.(${JSON.stringify(resolved)}))`,
          )
          .catch(() => {});
      }
    }),
  );
  host.publish();
}

export async function configureMarkdownPolishForHost(host: ControllerLifecycleHost, enabled: boolean): Promise<void> {
  const next = Boolean(enabled);
  host.setMarkdownPolishEnabled?.(next);
  host.options.markdownPolishEnabled = next;
  host.clearBootCaches();
  if (next && !host.sessions.browser) {
    await resumeConnectionForHost(host);
  }
  await Promise.allSettled(
    [...host.sessions.pages.values()].map(async (session) => {
      if (session.detaching) return;
      if (next) {
        await host.sessions.refreshRegistration(session);
      } else if (!host.getHudEnabled()) {
        if (session.registration) {
          await session.cdp
            .send('Page.removeScriptToEvaluateOnNewDocument', { identifier: session.registration })
            .catch(() => {});
          session.registration = undefined;
        }
      } else {
        await host.sessions.refreshRegistration(session);
      }
      let ctxId = session.contextId;
      let navGen = session.navigationGeneration ?? 0;
      if (!isValidExecutionContextId(ctxId) && next) {
        try {
          const tree = await session.cdp.send<{ frameTree: { frame: { id: string } } }>('Page.getFrameTree');
          const created = await host.sessions.ensureIsolatedContext(session, tree.frameTree.frame.id);
          if (created) {
            ctxId = created.contextId;
            navGen = created.navGeneration;
          }
        } catch {}
      }
      if (isValidExecutionContextId(ctxId) && !session.detaching) {
        await host.hud.syncMarkdownPolishInSession(session, ctxId, navGen, next).catch(() => {});
      }
    }),
  );
  host.publish();
}
