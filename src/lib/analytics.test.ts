import { describe, expect, it } from 'vitest';
import {
  detectInAppBrowser,
  getInAppBrowserLabel,
  parseAttribution,
} from './analytics';

describe('detectInAppBrowser', () => {
  it('detects TikTok iOS and Android in-app WebViews', () => {
    expect(
      detectInAppBrowser(
        'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 BytedanceWebview/d8a21c6'
      )
    ).toBe('tiktok');
    expect(
      detectInAppBrowser(
        'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/124.0.0.0 Mobile Safari/537.36 musical_ly_340104'
      )
    ).toBe('tiktok');
    expect(getInAppBrowserLabel('tiktok')).toBe('TikTok');
  });

  it('detects Instagram and Facebook WebViews', () => {
    expect(
      detectInAppBrowser('Mozilla/5.0 (iPhone) Mobile/15E148 Instagram 330.0.0.23.92')
    ).toBe('instagram');
    expect(
      detectInAppBrowser('Mozilla/5.0 (iPhone) Mobile/15E148 [FBAN/FBIOS;FBAV/460.0]')
    ).toBe('facebook');
  });

  it('returns empty string for standard Safari and Chrome', () => {
    expect(
      detectInAppBrowser(
        'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1'
      )
    ).toBe('');
  });
});

describe('parseAttribution', () => {
  it('prioritizes explicit utm_source and utm_campaign parameters', () => {
    const ctx = parseAttribution(
      '?utm_source=TikTok&utm_medium=video&utm_campaign=slow_day_v2',
      'https://www.google.com/',
      'Mozilla/5.0 Safari/604.1',
      'more2day.com'
    );
    expect(ctx.utmSource).toBe('tiktok');
    expect(ctx.utmMedium).toBe('video');
    expect(ctx.utmCampaign).toBe('slow_day_v2');
    expect(ctx.referrerHost).toBe('google.com');
  });

  it('infers tiktok automatically from TikTok in-app WebView even without UTMs', () => {
    const ctx = parseAttribution(
      '',
      '',
      'Mozilla/5.0 (iPhone) BytedanceWebview/d8a21c6',
      'more2day.com'
    );
    expect(ctx.utmSource).toBe('tiktok');
    expect(ctx.inAppBrowser).toBe('tiktok');
  });

  it('infers source from external referrer host when no UTMs or in-app UA exist', () => {
    const ctx = parseAttribution(
      '',
      'https://www.tiktok.com/@more2dayapp',
      'Mozilla/5.0 Safari/604.1',
      'more2day.com'
    );
    expect(ctx.utmSource).toBe('tiktok');
    expect(ctx.referrerHost).toBe('tiktok.com');
  });

  it('ignores same-host referrers and defaults to direct', () => {
    const ctx = parseAttribution(
      '',
      'https://more2day.com/#landing',
      'Mozilla/5.0 Safari/604.1',
      'more2day.com'
    );
    expect(ctx.utmSource).toBe('direct');
    expect(ctx.referrerHost).toBe('');
  });
});
