/**
 * Runtime environment resolution.
 *
 * The frontend has two operating modes:
 *  - DEMO  : `VITE_API_BASE_URL` is empty/unset, or `VITE_DEMO_MODE=true`.
 *            Every request is served by the local demo adapter (no network).
 *  - LIVE  : `VITE_API_BASE_URL` points to the FastAPI backend.
 */

const rawBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? '').trim();
const rawDemoFlag = (import.meta.env.VITE_DEMO_MODE ?? '').trim().toLowerCase();

export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '');

export const DEMO_FLAG = rawDemoFlag;

export const IS_DEMO = rawDemoFlag === 'true' || API_BASE_URL === '';

export const isDemoMode = (): boolean => IS_DEMO;
