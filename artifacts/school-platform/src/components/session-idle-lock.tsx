import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Fingerprint, LockKeyhole, LogOut, ShieldCheck } from "lucide-react";
import { useLocation } from "wouter";
import { getSupabaseClient, hasSupabaseConfig } from "@/lib/supabase/client";

const IDLE_TIMEOUT_MS = 5 * 60 * 1000;
const activityStorageKey = (id: string) => `resa:last-activity:${id}`;
function readLastActivity(id: string) { try { return Number(window.localStorage.getItem(activityStorageKey(id)) || 0); } catch { return 0; } }
function writeLastActivity(id: string, value: number) { try { window.localStorage.setItem(activityStorageKey(id), String(value)); } catch { /* Storage may be unavailable; the in-memory timer still protects this page. */ } }

const PUBLIC_PATHS = new Set([
  "/", "/index.html", "/ask-resa", "/about", "/academics", "/activities-gallery",
  "/admissions", "/contact", "/innovation-technology", "/practical-skills",
  "/wisdom-inspiration", "/admissions-apply", "/external-cbt-registration",
  "/maps", "/accept-invitation", "/reset-password",
]);

function isPortalPath(path: string) {
  const clean = path.split("?")[0].split("#")[0].replace(/\/+$/, "") || "/";
  return !PUBLIC_PATHS.has(clean) && !clean.startsWith("/pages/") && !clean.startsWith("/updates/");
}

export default function SessionIdleLock() {
  const [pathname, setLocation] = useLocation();
  const [userId, setUserId] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [locked, setLocked] = useState(false);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [passkeyAvailable, setPasskeyAvailable] = useState(false);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const lastActivity = useRef(Date.now());
  const lastPersisted = useRef(0);
  const hiddenAt = useRef<number | null>(null);
  const autoPasskeyAttempted = useRef(false);
  // A ref-based mutex closes the gap before React commits the busy state.
  // It prevents the automatic resume prompt and a rapid manual tap from
  // starting two WebAuthn ceremonies at the same time.
  const authenticationInFlight = useRef(false);

  const refreshPasskeyAvailability = useCallback(async () => {
    try {
      const { data, error: listError } = await (getSupabaseClient().auth as any).passkey.list();
      if (!listError) setPasskeyAvailable(Array.isArray(data) && data.length > 0);
    } catch {
      setPasskeyAvailable(false);
    }
  }, []);

  useEffect(() => {
    if (!locked || !passkeyAvailable || autoPasskeyAttempted.current) return;
    autoPasskeyAttempted.current = true;
    // Prompt for the registered passkey immediately when the app resumes.
    // If the browser requires a user gesture, the visible retry remains available.
    void unlockWithPasskey();
  }, [locked, passkeyAvailable]);

  useEffect(() => {
    let alive = true;
    let passkeyTimer: ReturnType<typeof setTimeout> | null = null;
    if (!hasSupabaseConfig) { setSessionChecked(true); return; }
    const supabase = getSupabaseClient();

    void supabase.auth.getSession().then(({ data }) => {
      if (!alive || !data.session?.user) return;
      const id = data.session.user.id;
      const now = Date.now();
      const stored = readLastActivity(id);
      const hasStoredActivity = Number.isFinite(stored) && stored > 0;
      const lastSeen = hasStoredActivity ? stored : now;
      lastActivity.current = lastSeen;
      lastPersisted.current = lastSeen;
      // Fail closed when an existing authenticated session has no activity
      // record. This commonly happens after Android kills/restores a tab or
      // when browser storage is unavailable; never treat it as a fresh login.
      if (!hasStoredActivity || now - lastSeen >= IDLE_TIMEOUT_MS) setLocked(true);
      setUserId(id);
      setEmail(data.session.user.email ?? "");
      setPhone(data.session.user.phone ?? "");
      passkeyTimer = setTimeout(() => { if (alive) void refreshPasskeyAvailability(); }, 0);
    }).catch(() => {
      // Do not expose a protected workspace while the saved session is unresolved.
    }).finally(() => {
      if (alive) setSessionChecked(true);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        setUserId("");
        setEmail("");
        setPhone("");
        setLocked(false);
        setPasskeyAvailable(false);
        setPassword("");
        setShowPassword(false);
        autoPasskeyAttempted.current = false;
        return;
      }
      if (event === "SIGNED_IN" && session?.user) {
        const now = Date.now();
        lastActivity.current = now;
        lastPersisted.current = now;
        writeLastActivity(session.user.id, now);
        setUserId(session.user.id);
        setEmail(session.user.email ?? "");
        setPhone(session.user.phone ?? "");
        passkeyTimer = setTimeout(() => { if (alive) void refreshPasskeyAvailability(); }, 0);
      }
    });

    return () => {
      alive = false;
      if (passkeyTimer) clearTimeout(passkeyTimer);
      subscription.unsubscribe();
    };
  }, [refreshPasskeyAvailability]);

  useEffect(() => {
    if (!userId || !isPortalPath(pathname)) return;

    const markActivity = () => {
      if (locked || document.visibilityState === "hidden") return;
      const now = Date.now();
      lastActivity.current = now;
      if (now - lastPersisted.current >= 15000) {
        writeLastActivity(userId, now);
        lastPersisted.current = now;
      }
    };
    // Android browsers can suspend a tab without reliably delivering every
    // visibility event. Reconcile both the in-memory and persisted activity
    // timestamps whenever the document is restored or regains focus.
    const resumeFromAway = () => {
      if (locked || document.visibilityState === "hidden") return;
      const now = Date.now();
      const stored = readLastActivity(userId);
      const lastSeen = Math.max(lastActivity.current, Number.isFinite(stored) ? stored : 0);
      const awayFor = hiddenAt.current === null ? 0 : now - hiddenAt.current;
      hiddenAt.current = null;
      if (awayFor >= IDLE_TIMEOUT_MS || now - lastSeen >= IDLE_TIMEOUT_MS) {
        setError("");
        setLocked(true);
        return;
      }
      // Returning within the allowed window counts as renewed presence.
      lastActivity.current = now;
      lastPersisted.current = now;
      writeLastActivity(userId, now);
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        hiddenAt.current = Date.now();
        writeLastActivity(userId, lastActivity.current);
        return;
      }
      resumeFromAway();
    };
    const onBlur = () => {
      hiddenAt.current = Date.now();
      writeLastActivity(userId, lastActivity.current);
    };
    const onPageHide = () => {
      hiddenAt.current = Date.now();
      writeLastActivity(userId, lastActivity.current);
    };

    const events: Array<keyof WindowEventMap> = ["pointerdown", "keydown", "touchstart", "wheel", "mousemove"];
    events.forEach((name) => window.addEventListener(name, markActivity, { passive: true }));
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pageshow", resumeFromAway);
    window.addEventListener("focus", resumeFromAway);
    window.addEventListener("blur", onBlur);
    window.addEventListener("pagehide", onPageHide);
    const timer = window.setInterval(() => {
      if (!locked && document.visibilityState !== "hidden" && Date.now() - lastActivity.current >= IDLE_TIMEOUT_MS) {
        setError("");
        setLocked(true);
      }
    }, 1000);

    return () => {
      events.forEach((name) => window.removeEventListener(name, markActivity));
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pageshow", resumeFromAway);
      window.removeEventListener("focus", resumeFromAway);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("pagehide", onPageHide);
      window.clearInterval(timer);
    };
  }, [userId, pathname, locked]);

  async function unlockWithPasskey() {
    if (authenticationInFlight.current) return;
    authenticationInFlight.current = true;
    setBusy(true);
    setError("");
    try {
      const supabase = getSupabaseClient();
      const { data, error: authError } = await (supabase.auth as any).signInWithPasskey();
      if (authError) throw authError;
      if (!data?.user?.id || data.user.id !== userId) {
        await supabase.auth.signOut({ scope: "local" });
        setLocation("/portal");
        throw new Error("That passkey belongs to a different account. Sign in with the correct RESA account.");
      }
      // Verify the exact access token returned by this passkey ceremony.
      // Reading the implicit current session here can race with Supabase's
      // SIGNED_IN event and inspect the previous token on the first attempt.
      const passkeyAccessToken = data.session?.access_token;
      if (!passkeyAccessToken) {
        throw new Error("RESA could not complete the passkey session. Please try again or use your password.");
      }
      const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(passkeyAccessToken);
      if (claimsError) throw claimsError;
      const verifiedClaims = (claimsData as any)?.claims ?? {};
      const amr = Array.isArray(verifiedClaims.amr) ? verifiedClaims.amr : [];
      if (verifiedClaims.sub !== userId || !amr.some((entry: any) => entry?.method === "passkey")) {
        throw new Error("RESA could not confirm this account's fresh passkey verification. Please try again.");
      }
      lastActivity.current = Date.now();
      lastPersisted.current = lastActivity.current;
      writeLastActivity(userId, lastActivity.current);
      setPassword("");
      setShowPassword(false);
      setLocked(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Fingerprint/passkey verification was not completed. You can use your password instead.");
    } finally {
      authenticationInFlight.current = false;
      setBusy(false);
    }
  }

  async function unlockWithPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (authenticationInFlight.current || (!email && !phone) || !password) return;
    authenticationInFlight.current = true;
    setBusy(true);
    setError("");
    try {
      const supabase = getSupabaseClient();
      const credentials = email ? { email, password } : { phone, password };
      const { data, error: authError } = await supabase.auth.signInWithPassword(credentials);
      if (authError) throw authError;
      if (data.user?.id !== userId) {
        await supabase.auth.signOut({ scope: "local" });
        setLocation("/portal");
        throw new Error("The password belongs to a different account. Please sign in with the original RESA account.");
      }
      lastActivity.current = Date.now();
      lastPersisted.current = lastActivity.current;
      writeLastActivity(userId, lastActivity.current);
      setPassword("");
      setLocked(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Password verification failed. Please try again.");
    } finally {
      authenticationInFlight.current = false;
      setBusy(false);
    }
  }

  if (isPortalPath(pathname) && !sessionChecked) {
    return (
      <div className="fixed inset-0 z-[2000] flex min-h-[100dvh] items-center justify-center bg-slate-950 p-4 text-white" role="status" aria-live="polite">
        <div className="text-center"><LockKeyhole size={30} className="mx-auto mb-3" /><p className="font-bold">Checking your RESA session…</p><p className="mt-1 text-sm text-slate-300">Your protected workspace will open after the security check.</p></div>
      </div>
    );
  }
  if (!locked) return null;

  return (
    <div className="fixed inset-0 z-[2000] flex min-h-[100dvh] items-center justify-center bg-slate-950/95 p-4 text-slate-900" role="dialog" aria-modal="true" aria-labelledby="resa-session-lock-title">
      <section className="w-full max-w-md rounded-3xl border border-emerald-200 bg-white p-6 shadow-2xl sm:p-8">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-900"><Fingerprint size={32} /></div>
        <p className="mt-5 text-center text-xs font-black uppercase tracking-[.18em] text-emerald-800">RESA secure sign-in</p>
        <h1 id="resa-session-lock-title" className="mt-2 text-center text-2xl font-black text-slate-950">Verify it’s you</h1>
        <p className="mt-2 text-center text-sm leading-6 text-slate-600">Confirm your identity to continue as <strong>{email || phone || "your account"}</strong>.</p>
        {error && <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        {passkeyAvailable && <button type="button" onClick={() => void unlockWithPasskey()} disabled={busy} className="mt-5 flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-emerald-900 px-4 py-3 font-bold text-white hover:bg-emerald-800 disabled:opacity-60"><Fingerprint size={21} />{busy ? "Waiting for fingerprint…" : "Use fingerprint"}</button>}
        {!showPassword ? (
          <button type="button" onClick={() => { setShowPassword(true); setError(""); }} className="mt-3 flex min-h-12 w-full items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-3 font-bold text-slate-800 hover:bg-slate-50">Use password instead</button>
        ) : (
          <form onSubmit={unlockWithPassword} className="mt-4 space-y-3">
            <label className="block text-sm font-bold text-slate-700">RESA account password<input type="password" autoComplete="current-password" autoFocus value={password} onChange={(e) => setPassword(e.target.value)} required className="mt-1.5 min-h-12 w-full rounded-xl border border-slate-300 px-3 py-3 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100" placeholder="Enter your password" /></label>
            <button type="submit" disabled={busy || !password} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-emerald-900 bg-white px-4 py-3 font-bold text-emerald-950 hover:bg-emerald-50 disabled:opacity-50"><ShieldCheck size={18} />{busy ? "Verifying…" : "Continue with password"}</button>
            {passkeyAvailable && <button type="button" onClick={() => { setShowPassword(false); setPassword(""); setError(""); }} className="w-full py-2 text-sm font-semibold text-emerald-900">Back to fingerprint</button>}
          </form>
        )}
        <button type="button" onClick={async () => { await getSupabaseClient().auth.signOut(); setLocation("/portal"); }} className="mt-4 flex w-full items-center justify-center gap-2 py-2 text-sm font-semibold text-slate-500 hover:text-slate-800"><LogOut size={16} /> Sign out</button>
      </section>
    </div>
  );
}
