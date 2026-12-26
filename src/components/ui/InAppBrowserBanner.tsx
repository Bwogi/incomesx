import { useState } from 'react';
import { Check, Copy, ExternalLink, X } from 'lucide-react';
import {
  detectInAppBrowser,
  getInAppBrowserLabel,
  trackFunnelEvent,
} from '../../lib/analytics';

const DISMISS_KEY = 'more2day_inapp_banner_dismissed';

function copyTextWithFallback(text: string): boolean {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      void navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall back to execCommand below for restricted WebViews
  }

  try {
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

export function InAppBrowserBanner() {
  const [browserId] = useState(() =>
    typeof navigator !== 'undefined' ? detectInAppBrowser(navigator.userAgent) : ''
  );
  const [dismissed, setDismissed] = useState(() => {
    if (typeof window === 'undefined') return true;
    try {
      return window.sessionStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [copied, setCopied] = useState(false);

  if (!browserId || dismissed) return null;

  const browserLabel = getInAppBrowserLabel(browserId);

  function handleCopy() {
    const cleanUrl = 'https://more2day.com/';
    copyTextWithFallback(cleanUrl);
    trackFunnelEvent('in_app_copy_link');
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2400);
  }

  function handleDismiss() {
    setDismissed(true);
    try {
      window.sessionStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // Ignore storage errors
    }
  }

  return (
    <div
      role="status"
      className="no-print relative z-30 border-b border-[#F3D79B]/80 bg-[#FFF8E6] px-3.5 py-2.5 text-[#5D3B00] dark:border-[#5D4C2D] dark:bg-[#2A2317] dark:text-[#F7CE76]"
    >
      <div className="mx-auto flex max-w-4xl items-start justify-between gap-2.5 sm:items-center">
        <div className="flex min-w-0 items-start gap-2 text-xs leading-snug sm:items-center">
          <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B4690E] sm:mt-0 dark:text-[#F7CE76]" />
          <p className="min-w-0">
            <strong className="font-bold">Opened inside {browserLabel}:</strong> tap{' '}
            <strong className="font-bold">⋯</strong> (top right) →{' '}
            <strong className="font-bold">Open in browser</strong> so your shifts stay saved &amp;
            you can add more2day to your Home Screen.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-full bg-[#1E2438] px-2.5 text-[11px] font-semibold text-white transition hover:bg-[#2B334E] dark:bg-[#8CE3CB] dark:text-[#141926]"
          >
            {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
            <span>{copied ? 'Copied!' : 'Copy link'}</span>
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss browser notice"
            className="flex h-7 w-7 items-center justify-center rounded-full text-[#7A4B00]/75 transition hover:bg-black/5 hover:text-[#5D3B00] dark:text-[#F7CE76]/75 dark:hover:bg-white/10"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
