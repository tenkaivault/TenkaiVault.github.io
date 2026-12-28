export type AnalyticsAuthMethod = 'email' | 'google';

declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown>>;
  }
}

function pushDataLayerEvent(event: string, params: Record<string, unknown> = {}): void {
  if (typeof window === 'undefined') return;
  try {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({
      event,
      ...params,
    });
  } catch {
    // No interrumpir la experiencia si el navegador bloquea dataLayer/GTM
  }
}

export function trackSearch(params: {
  searchTerm: string;
  region: string;
  source: 'header' | 'suggestion';
}): void {
  const cleanTerm = params.searchTerm.trim().slice(0, 120);
  if (!cleanTerm) return;
  pushDataLayerEvent('search', {
    search_term: cleanTerm,
    region: params.region,
    search_source: params.source,
  });
}

export function trackVaultSave(params: {
  action: 'add' | 'remove';
  mangaId: string;
  mangaTitle: string;
  region: string;
  source?: 'toggle' | 'drawer';
}): void {
  pushDataLayerEvent('vault_save', {
    vault_action: params.action,
    manga_id: params.mangaId.slice(0, 120),
    manga_title: params.mangaTitle.slice(0, 160),
    region: params.region,
    vault_source: params.source || 'toggle',
  });
}

export function trackStoreClick(params: {
  mangaTitle: string;
  storeName: string;
  region: string;
}): void {
  pushDataLayerEvent('store_click', {
    manga_title: params.mangaTitle.slice(0, 160),
    store_name: params.storeName.slice(0, 100),
    region: params.region,
  });
}

export function trackSignUp(params: {
  method: AnalyticsAuthMethod;
  needsEmailConfirmation?: boolean;
  isDemo?: boolean;
}): void {
  pushDataLayerEvent('sign_up', {
    method: params.method,
    needs_email_confirmation: Boolean(params.needsEmailConfirmation),
    is_demo: Boolean(params.isDemo),
  });
}

export function trackLogin(params: {
  method: AnalyticsAuthMethod;
  isDemo?: boolean;
}): void {
  pushDataLayerEvent('login', {
    method: params.method,
    is_demo: Boolean(params.isDemo),
  });
}
