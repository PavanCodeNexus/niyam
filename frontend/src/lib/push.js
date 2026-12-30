// Web Push helper (used by Settings). Full timed delivery is wired in the push step.
import { api } from './api';

export const VAPID_PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY || '';

export function pushSupported() {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

export function pushConfigured() {
  return Boolean(VAPID_PUBLIC_KEY);
}

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) output[i] = raw.charCodeAt(i);
  return output;
}

/** Current notification state for this browser. */
export async function getPushStatus() {
  if (!pushSupported()) {
    return { supported: false, permission: 'unsupported', subscribed: false, configured: pushConfigured() };
  }
  let subscribed = false;
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    if (reg) {
      const sub = await reg.pushManager.getSubscription();
      subscribed = Boolean(sub);
    }
  } catch {
    subscribed = false;
  }
  return {
    supported: true,
    permission: Notification.permission,
    subscribed,
    configured: pushConfigured(),
  };
}

/** Ask for permission, subscribe, and save the subscription on the user. */
export async function enablePush(token) {
  if (!pushSupported()) throw new Error('unsupported');
  if (!pushConfigured()) throw new Error('not_configured');

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') throw new Error(permission);

  const reg = await navigator.serviceWorker.register('/sw.js');
  await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
    });
  }
  const json = sub.toJSON();
  await api.savePushSubscription(token, {
    endpoint: json.endpoint,
    keys: json.keys || {},
  });
  return true;
}
