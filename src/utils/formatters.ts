export function formatNaira(amount: number): string {
  return `₦${Math.round(amount).toLocaleString('en-NG')}`;
}

export function buildWhatsAppUrl(rawPhone: string, message: string): string {
  const digits = (rawPhone || '2348094428810').replace(/[^0-9]/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function isSafeDisplayUrl(url: string): boolean {
  const trimmed = (url || '').trim();
  if (!trimmed) return false;
  if (
    trimmed.startsWith('/src/assets/images/') ||
    trimmed.startsWith('/uploads/') ||
    trimmed.startsWith('/assets/aistudio/')
  ) {
    return !trimmed.includes('..');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const DEFAULT_FORMSPREE_URL = 'https://formspree.io/f/myejeovg';

export function isSafeFormspreeUrl(url: string): boolean {
  try {
    const parsed = new URL((url || '').trim());
    return (
      parsed.protocol === 'https:' &&
      parsed.hostname === 'formspree.io' &&
      /^\/f\/[a-zA-Z0-9_-]+$/.test(parsed.pathname)
    );
  } catch {
    return false;
  }
}

export interface FormspreeResult {
  ok: boolean;
  error?: string;
}

export async function submitToFormspree(
  endpoint: string,
  payload: Record<string, unknown>
): Promise<FormspreeResult> {
  const target = isSafeFormspreeUrl(endpoint)
    ? endpoint.trim()
    : DEFAULT_FORMSPREE_URL;

  const cleanPayload: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(payload)) {
    if (value === undefined || value === null) continue;
    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (!trimmed) continue;
      cleanPayload[key] = trimmed;
    } else {
      cleanPayload[key] = value;
    }
  }

  if (typeof cleanPayload.email === 'string' && !cleanPayload._replyto) {
    cleanPayload._replyto = cleanPayload.email;
  }

  try {
    const res = await fetch(target, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(cleanPayload),
    });

    if (res.ok) {
      return { ok: true };
    }

    let message = 'Formspree could not accept the submission.';
    try {
      const data = (await res.json()) as {
        error?: string;
        errors?: Array<{ message?: string; field?: string }>;
      };
      if (Array.isArray(data.errors) && data.errors.length > 0) {
        message = data.errors
          .map((e) => (e.field ? `${e.field}: ${e.message}` : e.message))
          .filter(Boolean)
          .join(', ');
      } else if (data.error) {
        message = data.error;
      }
    } catch {
      // Ignore JSON parse fallback
    }
    return { ok: false, error: message };
  } catch {
    return { ok: false, error: 'Network error reaching Formspree.' };
  }
}
