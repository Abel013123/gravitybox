import { isValidExecutionContextId } from '../cdp.js';
import type { Dictionary } from '../dictionary.js';
import { normalizeLocale } from '../i18n.js';
import {
  StaleExecutionContextError,
  normalizeHudLayoutModeValue,
  type AssistantStatus,
  type HudLayoutMode,
  type PageSession,
  type TranslateFn,
} from './types.js';
import type { CdpSessionManager } from './cdp-session-manager.js';
import type { HudCoordinator } from './hud-coordinator.js';
import type { LocalizationCoordinator } from './localization-coordinator.js';
import type { ControllerOptions } from './wire-deps.js';

export interface ControllerLifecycleHost {
  readonly sessions: CdpSessionManager;
  readonly hud: HudCoordinator;
  readonly localization: LocalizationCoordinator;
  readonly options: ControllerOptions;
  readonly status: AssistantStatus;
  getPaused(): boolean;
  setPaused(value: boolean): void;
  getLocale(): string;
  setLocaleValue(value: string): void;
  setConfiguredLanguage(value: string): void;
  getHasTargetDictionary(): boolean;
  setHasTargetDictionary(value: boolean): void;
  getHudEnabled(): boolean;
  setHudEnabled(value: boolean): void;
  getHudLayoutMode(): HudLayoutMode;
  setHudLayoutMode(value: HudLayoutMode): void;
  getMarkdownPolishEnabled(): boolean;
  setMarkdownPolishEnabled(value: boolean): void;
  effectiveHudLocale(): string;
  clearBootCaches(): void;
  transitionActiveSessionsToHudOnly(): Promise<void>;
  queueBootstrap(session: PageSession, reportUnhandledError?: boolean): Promise<void>;
  publish(mode?: string, message?: string): void;
  t: TranslateFn;
}

export async function transitionActiveSessionsToObserveOnlyForHost(
  host: ControllerLifecycleHost
): Promise<void> {
  await host.sessions.waitForSyncIdle();
  host.hud.clearActivePanes();
  for (const [id, session] of [...host.sessions.pages.entries()]) {
    if (session.detaching) continue;
    try {
      await session.updateChain.catch(() => {});
      host.hud.detachTarget(id);
      if (session.registration) {
        await session.cdp.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: session.registration }).catch(() => {});
        session.registration = undefined;
        session.registeredVerifiedBundle = undefined;
        session.registeredFullTranslation = undefined;
      }
      const observeCtxId = session.contextId;
      const observeNavGen = session.navigationGeneration ?? 0;
      const keepMdPolish = host.getMarkdownPolishEnabled();
      if (isValidExecutionContextId(observeCtxId)) {
        const disposeOpt = keepMdPolish ? '{keepMdPolish:true}' : '';
        await host.sessions
          .evaluateInIsolatedWorld(
            session,
            observeCtxId,
            observeNavGen,
            `(globalThis.__GRAVITYBOX_PENDING_BOOT__?.cancel?.(),globalThis.__GRAVITYBOX_ENGINE_V1__?.dispose?.(${disposeOpt}),globalThis.__GRAVITYBOX_HUD_V1__?.dispose?.())`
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
      session.languageMode = 'en';
      session.upstreamNativeLocalized = false;
      session.bootedConservative = undefined;
    } catch {
      host.sessions.remoteRegistry.markRemoteSessionDisconnected(session);
      await host.sessions.detach(session);
      host.sessions.pages.delete(id);
    }
  }
}

export async function resumeHudOnlyForHost(host: ControllerLifecycleHost): Promise<void> {
  if (host.sessions.browser) await host.sessions.sync();
  else await host.sessions.tryConnect();
}

export async function pauseForHost(host: ControllerLifecycleHost): Promise<void> {
  const prevHudLocale = host.effectiveHudLocale();
  host.setPaused(true);
  host.status.errors = [];
  host.clearBootCaches();
  await host.transitionActiveSessionsToHudOnly();
  await resumeHudOnlyForHost(host);
  if (host.getHudEnabled()) {
    if (host.effectiveHudLocale() !== prevHudLocale) {
      await host.hud.refreshAllForLocaleChange();
    }
    if (!host.sessions.browser && host.status.mode === 'debug-port-missing') {
      host.publish('debug-port-missing', host.t('status.debug_port_missing'));
      return;
    }
  }
  host.publish('paused', host.status.errors.length ? host.t('status.pausedWithErrors') : host.t('status.paused'));
}

export async function resumeInternalForHost(host: ControllerLifecycleHost): Promise<void> {
  const prevHudLocale = host.effectiveHudLocale();
  if (host.getLocale() === 'en') {
    host.setLocaleValue('zh-Hans');
    host.setConfiguredLanguage('zh-Hans');
    host.setHasTargetDictionary(true);
  }
  const wasPaused = host.getPaused();
  host.setPaused(false);
  host.sessions.resetRetryState();
  host.clearBootCaches();
  if (wasPaused && host.sessions.pages.size) {
    for (const [id, session] of [...host.sessions.pages.entries()]) {
      if (session.detaching) continue;
      session.languageMode = undefined;
      try {
        const resumePrepTask = session.updateChain
          .catch(() => {})
          .then(async () => {
            if (session.detaching || host.sessions.stopped || host.sessions.pages.get(id) !== session) return;
            if (host.getHudEnabled()) {
              await host.hud.attachBridge(session);
            }
            const resumeCtxId = session.contextId;
            const resumeNavGen = session.navigationGeneration ?? 0;
            if (isValidExecutionContextId(resumeCtxId)) {
              await host.sessions
                .evaluateInIsolatedWorld(
                  session,
                  resumeCtxId,
                  resumeNavGen,
                  host.getHudEnabled()
                    ? (host.getMarkdownPolishEnabled()
                        ? '(globalThis.__GRAVITYBOX_PENDING_BOOT__?.cancel?.(),globalThis.__GRAVITYBOX_ENGINE_V1__?.dispose?.({keepHud:true,keepMdPolish:true}))'
                        : '(globalThis.__GRAVITYBOX_PENDING_BOOT__?.cancel?.(),globalThis.__GRAVITYBOX_ENGINE_V1__?.dispose?.({keepHud:true}))')
                    : (host.getMarkdownPolishEnabled()
                        ? '(globalThis.__GRAVITYBOX_PENDING_BOOT__?.cancel?.(),globalThis.__GRAVITYBOX_ENGINE_V1__?.dispose?.({keepMdPolish:true}),globalThis.__GRAVITYBOX_HUD_V1__?.dispose?.())'
                        : '(globalThis.__GRAVITYBOX_PENDING_BOOT__?.cancel?.(),globalThis.__GRAVITYBOX_ENGINE_V1__?.dispose?.(),globalThis.__GRAVITYBOX_HUD_V1__?.dispose?.())')
                )
                .catch(err => {
                  if (!(err instanceof StaleExecutionContextError)) throw err;
                });
            }
            await host.sessions.applyDocumentRegistration(session);
          });
        session.updateChain = resumePrepTask;
        await resumePrepTask;
        await host.queueBootstrap(session, false);
      } catch {
        host.sessions.remoteRegistry.markRemoteSessionDisconnected(session);
        await host.sessions.detach(session);
        host.sessions.pages.delete(id);
      }
    }
  }
  try {
    if (host.sessions.browser) await host.sessions.sync();
    else {
      host.sessions.clearReconnectionTimer();
      await host.sessions.tryConnect();
    }
  } catch {
    host.sessions.closeBrowser();
    host.sessions.clearReconnectionTimer();
    await host.sessions.tryConnect();
  }
  if (host.getHudEnabled() && host.effectiveHudLocale() !== prevHudLocale) {
    await host.hud.refreshAllForLocaleChange();
  }
}

export async function setLocaleForHost(
  host: ControllerLifecycleHost,
  nextLocale: string,
  configuredLanguage?: string,
  options?: { dictionary?: Dictionary; hasTargetDictionary?: boolean; translationEnabled?: boolean }
): Promise<void> {
  const resolved = normalizeLocale(nextLocale) ?? 'en';
  const previousLocale = host.getLocale();
  const previousPaused = host.getPaused();
  host.setLocaleValue(resolved);
  host.setConfiguredLanguage(configuredLanguage ?? resolved);
  host.setHasTargetDictionary(options?.hasTargetDictionary ?? resolved !== 'en');
  host.status.errors = [];
  if (options?.dictionary) {
    host.options.dictionary = options.dictionary;
    host.status.dictionaryVersion = options.dictionary.version;
    host.status.entries = Object.keys(options.dictionary.entries).length;
  }
  if (previousLocale !== resolved) {
    for (const s of host.sessions.pages.values()) s.languageMode = undefined;
  }
  host.clearBootCaches();
  const shouldTranslateDom = (options?.translationEnabled ?? true) && resolved !== 'en' && host.getHasTargetDictionary();
  if (!shouldTranslateDom) {
    host.setPaused(true);
    if (!previousPaused || previousLocale !== resolved) {
      await host.transitionActiveSessionsToHudOnly();
      await resumeHudOnlyForHost(host);
      if (host.getHudEnabled()) {
        await host.hud.refreshAllForLocaleChange();
      }
    }
    if (host.getHudEnabled() && !host.sessions.browser && host.status.mode === 'debug-port-missing') {
      host.publish('debug-port-missing', host.t('status.debug_port_missing'));
      return;
    }
    const message = host.status.errors.length ? host.t('status.pausedWithErrors') : host.t('status.paused');
    host.publish('paused', message);
    return;
  }
  if (previousPaused) {
    await resumeInternalForHost(host);
    if (host.getHudEnabled()) {
      await host.hud.refreshAllForLocaleChange();
    }
    return;
  }
  if (options?.dictionary) {
    await host.localization.applyDictionary(options.dictionary);
  }
  const effectiveHudLocale = host.effectiveHudLocale();
  await Promise.allSettled(
    [...host.sessions.pages.values()].map(async session => {
      await host.sessions.refreshRegistration(session);
      const ctxId = session.contextId;
      const navGen = session.navigationGeneration ?? 0;
      if (isValidExecutionContextId(ctxId) && !session.detaching) {
        await host.sessions.evaluateInIsolatedWorld(
          session,
          ctxId,
          navGen,
          `globalThis.__GRAVITYBOX_HUD_V1__?.setLanguage?.(${JSON.stringify(effectiveHudLocale)})`
        );
      }
    })
  );
  if (host.getHudEnabled()) {
    await host.hud.refreshAllForLocaleChange();
  }
  if (!host.sessions.browser && host.status.mode === 'debug-port-missing') {
    host.publish('debug-port-missing', host.t('status.debug_port_missing'));
    return;
  }
  host.publish();
}

export async function configureHudForHost(
  host: ControllerLifecycleHost,
  enabled: boolean,
  layoutMode?: HudLayoutMode
): Promise<void> {
  host.setHudEnabled(enabled);
  host.options.hudEnabled = enabled;
  if (layoutMode !== undefined) {
    const resolvedLayout = normalizeHudLayoutModeValue(layoutMode, host.getHudLayoutMode());
    host.setHudLayoutMode(resolvedLayout);
    host.options.hudLayoutMode = resolvedLayout;
  }
  host.clearBootCaches();
  if (host.getPaused()) {
    if (enabled) {
      await host.transitionActiveSessionsToHudOnly();
      await resumeHudOnlyForHost(host);
      await host.hud.refreshAllForLocaleChange();
      host.publish();
      return;
    }
    await transitionActiveSessionsToObserveOnlyForHost(host);
    await resumeHudOnlyForHost(host);
    host.publish('paused', host.t('status.paused_keep'));
    return;
  }
  if (!enabled) {
    host.hud.clearActivePanes();
  }
  const effectiveHudLocale = host.effectiveHudLocale();
  await Promise.allSettled(
    [...host.sessions.pages.values()].map(async session => {
      await host.sessions.refreshRegistration(session);
      const ctxId = session.contextId;
      const navGen = session.navigationGeneration ?? 0;
      if (isValidExecutionContextId(ctxId) && !session.detaching) {
        if (enabled) {
          const isNativeUpstreamStandalone = session.upstreamNativeLocalized === true;
          await host.hud.attachBridge(session);
          await host.hud.ensureMounted(session, ctxId, navGen, {
            locale: effectiveHudLocale,
            standalone: isNativeUpstreamStandalone,
            syncEngineBootFlag: !isNativeUpstreamStandalone,
          });
        } else {
          await host.hud.disableSessionHud(session, ctxId, navGen, {
            syncEngineBootFlag: session.upstreamNativeLocalized !== true,
            detachBridge: true,
          });
          if (session.upstreamNativeLocalized === true) {
            await host.sessions.installObserveFocusListener(session).catch(() => {});
          }
        }
      }
    })
  );
  host.publish();
}

export async function configureHudLayoutForHost(
  host: ControllerLifecycleHost,
  layoutMode: HudLayoutMode
): Promise<void> {
  const resolved = normalizeHudLayoutModeValue(layoutMode, host.getHudLayoutMode());
  host.setHudLayoutMode(resolved);
  host.options.hudLayoutMode = resolved;
  host.clearBootCaches();
  await Promise.allSettled(
    [...host.sessions.pages.values()].map(async session => {
      await host.sessions.refreshRegistration(session);
      const ctxId = session.contextId;
      const navGen = session.navigationGeneration ?? 0;
      if (isValidExecutionContextId(ctxId) && !session.detaching && host.getHudEnabled()) {
        await host.sessions
          .evaluateInIsolatedWorld(
            session,
            ctxId,
            navGen,
            `(globalThis.__GRAVITYBOX_BOOT__&&(globalThis.__GRAVITYBOX_BOOT__.hudLayoutMode=${JSON.stringify(resolved)}),globalThis.__GRAVITYBOX_HUD_BOOT__&&(globalThis.__GRAVITYBOX_HUD_BOOT__.hudLayoutMode=${JSON.stringify(resolved)}),globalThis.__GRAVITYBOX_HUD_V1__?.setLayoutMode?.(${JSON.stringify(resolved)}))`
          )
          .catch(() => {});
      }
    })
  );
  host.publish();
}

export async function configureMarkdownPolishForHost(
  host: ControllerLifecycleHost,
  enabled: boolean
): Promise<void> {
  const next = Boolean(enabled);
  host.setMarkdownPolishEnabled(next);
  host.options.markdownPolishEnabled = next;
  host.clearBootCaches();
  if (next && !host.sessions.browser) {
    await resumeHudOnlyForHost(host);
  }
  await Promise.allSettled(
    [...host.sessions.pages.values()].map(async session => {
      if (session.detaching) return;
      if (next) {
        await host.sessions.refreshRegistration(session);
      } else if (host.getPaused() && !host.getHudEnabled()) {
        if (session.registration) {
          await session.cdp.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: session.registration }).catch(() => {});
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
    })
  );
  host.publish();
}
