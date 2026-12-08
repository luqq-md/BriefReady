import { dedupeBriefDrafts } from '../engine/draftDedupe';
import type { BriefAnalysis } from '../engine/types';

const STORAGE_KEY = 'briefready_workspace_v1';
const THEME_STORAGE_KEY = 'briefready_theme_v4';

export type AppTheme = 'dark' | 'bright';

export const THEME_CSS_VARS: Record<AppTheme, Record<string, string>> = {
  bright: {
    '--bg-canvas': '#f4f7fb',
    '--bg-surface': '#ffffff',
    '--bg-surface-hover': '#f2f6fb',
    '--bg-inset': '#edf2f8',
    '--bg-shell': '#ffffff',
    '--bg-shell-translucent': 'rgba(255, 255, 255, 0.9)',
    '--bg-shell-hover': '#f1f5f9',
    '--backdrop-base': 'linear-gradient(165deg, #f8fbff 0%, #f3f7fc 48%, #eef4f7 100%)',
    '--backdrop-wash-1':
      'radial-gradient(circle at 32% 30%, rgba(96, 165, 250, 0.14), rgba(147, 197, 253, 0.05) 52%, transparent 74%)',
    '--backdrop-wash-2':
      'radial-gradient(circle at 64% 32%, rgba(52, 211, 153, 0.1), rgba(110, 231, 183, 0.035) 50%, transparent 74%)',
    '--backdrop-wash-3':
      'radial-gradient(circle at 50% 68%, rgba(148, 163, 184, 0.1), rgba(226, 232, 240, 0.04) 48%, transparent 72%)',
    '--backdrop-plane-ink': 'rgba(148, 163, 184, 0.11)',
    '--backdrop-contour-ink': 'rgba(51, 88, 138, 0.12)',
    '--backdrop-grain-opacity': '0.02',
    '--border-hairline': '#dfe6f0',
    '--border-strong': '#c8d3e3',
    '--border-shell': '#e2e8f0',
    '--ink-primary': '#0f172a',
    '--ink-secondary': '#475569',
    '--ink-muted': '#64748b',
    '--ink-shell': '#0f172a',
    '--ink-shell-muted': '#475569',
    '--accent': '#2563eb',
    '--accent-hover': '#1d4ed8',
    '--accent-ink': '#ffffff',
    '--accent-soft': '#eff6ff',
    '--accent-soft-ink': '#1d4ed8',
    '--status-ok': '#047857',
    '--status-ok-solid': '#059669',
    '--status-ok-bg': '#ecfdf5',
    '--status-ok-border': '#a7f3d0',
    '--status-warn': '#b45309',
    '--status-warn-bg': '#fffbeb',
    '--status-warn-border': '#fcd34d',
    '--status-risk': '#be123c',
    '--status-risk-solid': '#e11d48',
    '--status-risk-bg': '#fff1f2',
    '--status-risk-border': '#fecdd3',
    '--bg-code': '#14171d',
    '--bg-code-hover': '#1f242e',
    '--border-code': '#2a303c',
    '--ink-code': '#edf2f7',
    '--ink-code-muted': '#94a3b8',
  },
  dark: {
    '--bg-canvas': '#070b14',
    '--bg-surface': '#0e1523',
    '--bg-surface-hover': '#151f33',
    '--bg-inset': '#0a101d',
    '--bg-shell': '#080d18',
    '--bg-shell-translucent': 'rgba(8, 13, 24, 0.92)',
    '--bg-shell-hover': '#141e33',
    '--backdrop-base':
      'linear-gradient(162deg, #060911 0%, #0a101d 44%, #0c1424 76%, #070b14 100%)',
    '--backdrop-wash-1':
      'radial-gradient(ellipse 68% 60% at 20% 18%, rgba(59, 130, 246, 0.13), rgba(30, 58, 138, 0.05) 52%, transparent 76%)',
    '--backdrop-wash-2':
      'radial-gradient(ellipse 64% 58% at 82% 20%, rgba(45, 212, 191, 0.085), rgba(15, 118, 110, 0.03) 50%, transparent 76%)',
    '--backdrop-wash-3':
      'radial-gradient(ellipse 74% 52% at 48% 90%, rgba(100, 116, 139, 0.11), rgba(51, 65, 85, 0.04) 52%, transparent 76%)',
    '--backdrop-plane-ink': 'rgba(148, 163, 184, 0.07)',
    '--backdrop-contour-ink': 'rgba(148, 184, 224, 0.14)',
    '--backdrop-grain-opacity': '0.025',
    '--border-hairline': 'rgba(148, 163, 184, 0.15)',
    '--border-strong': 'rgba(148, 163, 184, 0.26)',
    '--border-shell': 'rgba(148, 163, 184, 0.14)',
    '--ink-primary': '#f1f5f9',
    '--ink-secondary': '#a8b6ca',
    '--ink-muted': '#7c8da6',
    '--ink-shell': '#f1f5f9',
    '--ink-shell-muted': '#94a3b8',
    '--accent': '#3b82f6',
    '--accent-hover': '#60a5fa',
    '--accent-ink': '#ffffff',
    '--accent-soft': 'rgba(37, 99, 235, 0.2)',
    '--accent-soft-ink': '#93c5fd',
    '--status-ok': '#34d399',
    '--status-ok-solid': '#059669',
    '--status-ok-bg': 'rgba(16, 185, 129, 0.12)',
    '--status-ok-border': 'rgba(52, 211, 153, 0.3)',
    '--status-warn': '#fbbf24',
    '--status-warn-bg': 'rgba(245, 158, 11, 0.13)',
    '--status-warn-border': 'rgba(251, 191, 36, 0.32)',
    '--status-risk': '#fb7185',
    '--status-risk-solid': '#e11d48',
    '--status-risk-bg': 'rgba(244, 63, 94, 0.13)',
    '--status-risk-border': 'rgba(251, 113, 133, 0.32)',
    '--bg-code': '#0a0f1a',
    '--bg-code-hover': '#141d2f',
    '--border-code': 'rgba(148, 163, 184, 0.16)',
    '--ink-code': '#e6edf3',
    '--ink-code-muted': '#8fa1b9',
  },
};

export function loadTheme(): AppTheme {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'bright' || saved === 'dark') return saved;
  } catch {
    // Ignore storage errors
  }
  return 'bright';
}

export function getThemeStorageKey(): string {
  return THEME_STORAGE_KEY;
}

export function saveTheme(theme: AppTheme): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage errors
  }
}

export function applyThemeToDocument(theme: AppTheme): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const isDark = theme === 'dark';
  const tokens = THEME_CSS_VARS[theme];
  const colorSchemeValue = isDark ? 'dark' : 'light';

  // Freeze CSS transitions for one paint frame so headers, cards, and text swap atomically
  root.classList.add('theme-switching');

  root.classList.toggle('dark', isDark);
  root.classList.toggle('bright', !isDark);
  root.setAttribute('data-theme', theme);
  root.style.colorScheme = colorSchemeValue;
  root.style.backgroundColor = tokens['--bg-canvas'];
  root.style.color = tokens['--ink-primary'];

  for (const [key, value] of Object.entries(tokens)) {
    root.style.setProperty(key, value);
  }

  if (document.body) {
    document.body.classList.toggle('dark', isDark);
    document.body.classList.toggle('bright', !isDark);
    document.body.setAttribute('data-theme', theme);
    document.body.style.colorScheme = colorSchemeValue;
    document.body.style.backgroundColor = tokens['--bg-canvas'];
    document.body.style.color = tokens['--ink-primary'];
  }

  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute('content', colorSchemeValue);
  }

  // Force synchronous style flush before re-enabling hover/focus transitions on the next frame
  void root.offsetHeight;
  if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
    window.requestAnimationFrame(() => {
      root.classList.remove('theme-switching');
    });
  } else {
    root.classList.remove('theme-switching');
  }
}

export interface PersistedWorkspace {
  drafts: BriefAnalysis[];
  activeDraftId: string | null;
}

function isValidStoredDraft(draft: unknown): draft is BriefAnalysis {
  if (!draft || typeof draft !== 'object') return false;
  const d = draft as Partial<BriefAnalysis>;
  return (
    typeof d.id === 'string' &&
    typeof d.title === 'string' &&
    typeof d.originalRequest === 'string' &&
    typeof d.effectiveDomain === 'string' &&
    Array.isArray(d.briefFields) &&
    Array.isArray(d.auditItems) &&
    Array.isArray(d.questions) &&
    Array.isArray(d.deliverables) &&
    Array.isArray(d.tensions) &&
    Boolean(d.readiness) &&
    typeof d.readiness?.confirmedCount === 'number' &&
    typeof d.readiness?.totalDimensions === 'number' &&
    Boolean(d.mlSummary) &&
    typeof d.mlSummary?.overallAmbiguityScore === 'number'
  );
}

export function loadWorkspace(): PersistedWorkspace {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { drafts: [], activeDraftId: null };
    const parsed = JSON.parse(raw) as Partial<PersistedWorkspace>;
    const rawDrafts = Array.isArray(parsed.drafts) ? parsed.drafts : [];
    const validDrafts = rawDrafts.filter(isValidStoredDraft);
    const drafts = dedupeBriefDrafts(validDrafts, { stripUntouchedSamples: true });
    const activeDraftId =
      typeof parsed.activeDraftId === 'string' && drafts.some((d) => d.id === parsed.activeDraftId)
        ? parsed.activeDraftId
        : null;

    if (drafts.length !== rawDrafts.length) {
      saveWorkspace({ drafts, activeDraftId });
    }

    return { drafts, activeDraftId };
  } catch {
    return { drafts: [], activeDraftId: null };
  }
}

export function saveWorkspace(state: PersistedWorkspace): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function clearWorkspaceStorage(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore errors
  }
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function downloadTextFile(filename: string, content: string, mime = 'text/markdown'): void {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
