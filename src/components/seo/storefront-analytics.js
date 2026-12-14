"use client";

import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";

function sanitizeEvent(event) {
  const url = new URL(event.url, window.location.origin);
  if (url.origin !== window.location.origin) return null;
  if (/^\/(admin|account|login|checkout|api)(\/|$)/.test(url.pathname)) return null;
  return { ...event, url: url.origin + url.pathname };
}

export function StorefrontAnalytics() {
  return (
    <>
      <Analytics beforeSend={sanitizeEvent} />
      <SpeedInsights beforeSend={sanitizeEvent} />
    </>
  );
}
