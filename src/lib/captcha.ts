// ═══════════════════════════════════════════════════════════════
// Cloudflare Turnstile — Server-side Verification
// ═══════════════════════════════════════════════════════════════

interface SiteverifyResponse {
  success: boolean;
  'error-codes'?: string[];
  challenge_ts?: string;
  hostname?: string;
  action?: string;
  cdata?: string;
}

/**
 * Verify a Cloudflare Turnstile token server-side.
 * If TURNSTILE_SECRET_KEY is not set, verification is skipped (captcha disabled).
 */
export async function verifyCaptcha(token: string | undefined | null): Promise<{ valid: boolean; error?: string }> {
  const secretKey = process.env.TURNSTILE_SECRET_KEY;

  // If no secret key configured, skip verification (captcha disabled)
  if (!secretKey) {
    return { valid: true };
  }

  // If no token provided but captcha is configured, reject
  if (!token) {
    return { valid: false, error: 'Verifikasi captcha diperlukan.' };
  }

  try {
    const formData = new URLSearchParams();
    formData.append('secret', secretKey);
    formData.append('response', token);

    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: formData.toString()
    });

    const data: SiteverifyResponse = await res.json();

    if (!data.success) {
      console.warn('[Captcha] Verification failed:', data['error-codes']);
      return { valid: false, error: 'Verifikasi captcha gagal. Silakan coba lagi.' };
    }

    return { valid: true };
  } catch (e) {
    console.error('[Captcha] Verification error:', e);
    // On network error, allow through to avoid blocking legitimate users
    return { valid: true };
  }
}
