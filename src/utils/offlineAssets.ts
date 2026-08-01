/**
 * Offline assets and network utilities for 100% offline resilience.
 */
import React from 'react';

// Embedded SVG Data URI for Co-Founders avatar/portrait (Offline fallback)
export const FOUNDERS_OFFLINE_SVG_DATA_URI = `data:image/svg+xml;utf8,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0f172a" />
      <stop offset="50%" stop-color="#064e3b" />
      <stop offset="100%" stop-color="#083344" />
    </linearGradient>
    <linearGradient id="border" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#10b981" />
      <stop offset="50%" stop-color="#14b8a6" />
      <stop offset="100%" stop-color="#06b6d4" />
    </linearGradient>
  </defs>
  <rect width="400" height="400" fill="url(#bg)" />
  <circle cx="200" cy="200" r="190" fill="none" stroke="url(#border)" stroke-width="8" opacity="0.8" />
  <!-- Daniel Avatar -->
  <g transform="translate(130, 150)">
    <circle cx="0" cy="0" r="45" fill="#10b981" opacity="0.9" />
    <path d="M-50,75 C-50,35 50,35 50,75 Z" fill="#10b981" opacity="0.8" />
    <circle cx="-12" cy="-5" r="5" fill="#022c22" />
    <circle cx="12" cy="-5" r="5" fill="#022c22" />
    <path d="M-15,15 Q0,25 15,15" fill="none" stroke="#022c22" stroke-width="4" stroke-linecap="round" />
  </g>
  <!-- Yerosen Avatar -->
  <g transform="translate(270, 150)">
    <circle cx="0" cy="0" r="45" fill="#06b6d4" opacity="0.9" />
    <path d="M-50,75 C-50,35 50,35 50,75 Z" fill="#06b6d4" opacity="0.8" />
    <circle cx="-12" cy="-5" r="5" fill="#083344" />
    <circle cx="12" cy="-5" r="5" fill="#083344" />
    <path d="M-15,15 Q0,25 15,15" fill="none" stroke="#083344" stroke-width="4" stroke-linecap="round" />
  </g>
  <!-- Plus Symbol -->
  <text x="200" y="160" text-anchor="middle" fill="#f59e0b" font-family="sans-serif" font-weight="900" font-size="36">+</text>
  <!-- Label -->
  <text x="200" y="275" text-anchor="middle" fill="#ffffff" font-family="sans-serif" font-weight="800" font-size="22">Daniel &amp; Yerosen</text>
  <text x="200" y="305" text-anchor="middle" fill="#34d399" font-family="sans-serif" font-weight="600" font-size="16">DY Calculator Founders</text>
</svg>
`)}`;

/**
 * Handle image loading error by setting offline SVG data URI fallback.
 */
export function handleImageOfflineError(e: React.SyntheticEvent<HTMLImageElement, Event>) {
  const target = e.currentTarget;
  if (target.src !== FOUNDERS_OFFLINE_SVG_DATA_URI) {
    target.src = FOUNDERS_OFFLINE_SVG_DATA_URI;
  }
}

/**
 * Utility to check offline state.
 */
export function isOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

/**
 * Safe fetch wrapper with instant offline fallback.
 */
export async function safeOfflineFetch<T>(
  fetchFn: () => Promise<T>,
  fallbackValue: T
): Promise<T> {
  if (isOffline()) {
    return Promise.resolve(fallbackValue);
  }
  try {
    return await fetchFn();
  } catch (err) {
    console.warn('[Offline Mode] Network request failed, using local fallback:', err);
    return fallbackValue;
  }
}
