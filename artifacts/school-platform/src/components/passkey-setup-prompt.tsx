import { useEffect, useState } from 'react';
import { Fingerprint, ShieldCheck } from 'lucide-react';
import { getSupabaseClient } from '@/lib/supabase/client';

export default function PasskeySetupPrompt() {
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;
    let checkTimer: ReturnType<typeof setTimeout> | null = null;
    let supabase: ReturnType<typeof getSupabaseClient>;

    try {
      supabase = getSupabaseClient();
    } catch {
      return;
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        setVisible(false);
        setMessage('');
        return;
      }

      if (event !== 'SIGNED_IN' || !session?.user) return;

      if (checkTimer) clearTimeout(checkTimer);
      // Supabase recommends deferring Auth calls made in this callback so the
      // auth event lock is released before the passkey list request begins.
      checkTimer = setTimeout(() => {
        void (async () => {
          try {
            const { data, error } = await (supabase.auth as any).passkey.list();
            if (!active || error || !Array.isArray(data)) return;
            setVisible(data.length === 0);
            setMessage('');
          } catch {
            // Discovery is best-effort and must never interrupt a successful login.
          }
        })();
      }, 0);
    });

    return () => {
      active = false;
      if (checkTimer) clearTimeout(checkTimer);
      subscription.unsubscribe();
    };
  }, []);

  async function registerPasskey() {
    if (busy) return;
    setBusy(true);
    setMessage('');
    try {
      const auth = getSupabaseClient().auth as any;
      const { data, error } = await auth.registerPasskey();
      if (error) throw error;
      if (!data?.id) throw new Error('RESA did not confirm the passkey registration.');

      setVisible(false);
      setMessage('Your RESA passkey is registered. You can now use your fingerprint, face recognition or secure screen lock when signing in.');
    } catch (error) {
      const details = error instanceof Error ? error.message : 'Passkey registration could not be completed.';
      setMessage(/notallowederror|cancelled|canceled/i.test(details)
        ? 'Passkey setup was cancelled or not completed. Your password sign-in remains available; you can try again from Passkeys & Attendance.'
        : details);
    } finally {
      setBusy(false);
    }
  }

  if (!visible && !message) return null;

  return (
    <aside
      className="fixed inset-x-3 bottom-4 z-[1005] mx-auto max-w-xl rounded-2xl border border-emerald-200 bg-white p-4 shadow-2xl sm:inset-x-auto sm:bottom-5 sm:right-5 sm:w-[min(100%-2rem,34rem)]"
      role="status"
      aria-live="polite"
      data-testid="resa-passkey-setup-prompt"
    >
      <div className="flex items-start gap-3">
        <span className="rounded-xl bg-emerald-50 p-3 text-emerald-900">
          {visible ? <Fingerprint size={22} aria-hidden="true" /> : <ShieldCheck size={22} aria-hidden="true" />}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-extrabold text-emerald-950">
            {visible ? 'Protect your RESA account with a passkey' : 'RESA passkey setup'}
          </h2>
          <p className="mt-1 text-sm leading-6 text-slate-700">
            {visible
              ? (message || 'Register this device once, then use your fingerprint, face recognition or secure screen lock for faster sign-in. Your biometric data stays on your device.')
              : message}
          </p>
          {visible && (
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void registerPasskey()}
                disabled={busy}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-800 disabled:cursor-wait disabled:opacity-60"
                data-testid="button-register-resa-passkey"
              >
                <Fingerprint size={16} aria-hidden="true" />
                {busy ? 'Setting up passkey…' : 'Set up passkey'}
              </button>
              <button
                type="button"
                onClick={() => { setVisible(false); setMessage(''); }}
                disabled={busy}
                className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                data-testid="button-dismiss-resa-passkey"
              >
                Not now
              </button>
            </div>
          )}
          {!visible && message && (
            <button
              type="button"
              onClick={() => setMessage('')}
              className="mt-2 text-xs font-semibold text-emerald-800 underline underline-offset-2"
            >
              Dismiss
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
