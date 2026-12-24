/** The part of Telegram's script the app uses. https://core.telegram.org/bots/webapps */
interface WebApp {
  /** Signed by Telegram, for the bot to check. Empty outside Telegram. */
  initData: string;
  /** The same, not checked by anybody. Good for the language and nothing more. */
  initDataUnsafe: { user?: { language_code?: string } };
  isVersionAtLeast: (version: string) => boolean;
  ready: () => void;
  expand: () => void;
  openTelegramLink: (url: string) => void;
  requestWriteAccess: (callback: (allowed: boolean) => void) => void;
  HapticFeedback: { notificationOccurred: (type: 'success' | 'error') => void };
}

declare global {
  interface Window {
    Telegram?: { WebApp: WebApp };
  }
}

const webApp = window.Telegram?.WebApp;

/** Nothing when the page was opened in an ordinary browser. */
export const initData = webApp?.initData === '' ? undefined : webApp?.initData;

export const language = webApp?.initDataUnsafe.user?.language_code ?? navigator.language;

/** Tells Telegram to take its loading screen away. */
export function show(): void {
  webApp?.ready();
  webApp?.expand();
}

/** A short buzz, so the answer is felt without looking. */
export function buzz(type: 'success' | 'error'): void {
  if (webApp?.isVersionAtLeast('6.1') === true) webApp.HapticFeedback.notificationOccurred(type);
}

export function openChat(url: string): void {
  webApp?.openTelegramLink(url);
}

/** Asks the person to let the bot write to them. Telegram before 6.9 cannot ask. */
export function requestWriteAccess(): Promise<boolean> {
  if (webApp?.isVersionAtLeast('6.9') !== true) return Promise.resolve(false);
  return new Promise((resolve) => {
    webApp.requestWriteAccess(resolve);
  });
}
