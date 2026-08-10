import { hasConsent } from './cookieConsent';
import api from '@/api/client';

export type TrackProperties = Record<string, string | number | boolean | null | undefined>;

export interface TrackEvent {
  event: string;
  category?: string;
  label?: string;
  page?: string;
  properties?: TrackProperties;
}

const VISITOR_KEY = 'museam-visitor-id';
const SESSION_KEY = 'museam-session-id';

function uid(): string {
  const rand = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  return rand;
}

export function getVisitorId(): string {
  try {
    let id = localStorage.getItem(VISITOR_KEY);
    if (!id) {
      id = uid();
      localStorage.setItem(VISITOR_KEY, id);
    }
    return id;
  } catch {
    return uid();
  }
}

function getSessionId(): string {
  try {
    let sid = sessionStorage.getItem(SESSION_KEY);
    if (!sid) {
      sid = uid();
      sessionStorage.setItem(SESSION_KEY, sid);
    }
    return sid;
  } catch {
    return uid();
  }
}

function currentPage(): string {
  return typeof window !== 'undefined' ? window.location.pathname + window.location.search : '';
}

let buffer: TrackEvent[] = [];
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let flushed = false;

function flush(): void {
  if (flushTimer) return;
  flushTimer = setTimeout(() => {
    flushTimer = null;
    const events = buffer;
    buffer = [];
    if (!events.length) return;
    if (!hasConsent('analytics')) return;
    const payload = events.map((e) => ({
      visitor_id: getVisitorId(),
      session_id: getSessionId(),
      event: e.event,
      category: e.category,
      label: e.label,
      page: e.page ?? currentPage(),
      properties: e.properties ?? {},
    }));
    api
      .post('/analytics/track', { events: payload })
      .catch(() => {
        buffer = [...events, ...buffer].slice(0, 50);
        flushed = false;
      })
      .finally(() => {
        flushed = true;
      });
  }, 800);
}

export function track(event: string, properties?: TrackProperties, opts?: { category?: string; label?: string; page?: string }): void {
  if (typeof window === 'undefined') return;
  if (!hasConsent('analytics')) return;
  buffer.push({ event, properties, category: opts?.category, label: opts?.label, page: opts?.page });
  flush();
}

export function trackPageView(page?: string): void {
  track('page_view', undefined, { category: 'page', page });
}
