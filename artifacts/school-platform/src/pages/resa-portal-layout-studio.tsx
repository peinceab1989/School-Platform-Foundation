import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowUp, Eye, EyeOff, LayoutDashboard, Save, ShieldCheck } from "lucide-react";
import { Link } from "wouter";
import { getSupabaseClient } from "@/lib/supabase/client";
import { ADMIN_DASHBOARD_SECTIONS } from "@/pages/admin-dashboard";

type Layout = { hidden: string[]; order: string[] };
const EMPTY: Layout = { hidden: [], order: [] };

export default function ResaPortalLayoutStudio({ schoolId, userId }: { schoolId: string; userId: string }) {
  const [layout, setLayout] = useState<Layout>(EMPTY);
  const [enabled, setEnabled] = useState(false);
  const [hasSettings, setHasSettings] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    void (async () => {
      setLoading(true); setError("");
      try {
        const { data, error: queryError } = await (getSupabaseClient() as any)
          .from("resa_visual_design_settings")
          .select("builder_enabled,portal_builder_enabled,admin_dashboard_layout")
          .eq("school_id", schoolId).maybeSingle();
        if (queryError) throw queryError;
        if (!active) return;
        setHasSettings(Boolean(data));
        setEnabled(Boolean(data?.builder_enabled && data?.portal_builder_enabled));
        const raw = data?.admin_dashboard_layout;
        if (raw && typeof raw === "object") setLayout({
          hidden: Array.isArray(raw.hidden) ? raw.hidden.filter((value: unknown): value is string => typeof value === "string") : [],
          order: Array.isArray(raw.order) ? raw.order.filter((value: unknown): value is string => typeof value === "string") : [],
        });
      } catch (e) { if (active) setError(e instanceof Error ? e.message : "Portal layout settings could not be loaded."); }
      finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, [schoolId]);

  const catalog = useMemo(() => ADMIN_DASHBOARD_SECTIONS.map(section => ({
    title: section.title,
    cards: (section.cards as unknown as Array<[string,string,string,any,string?]>).slice().sort((a,b) => {
      const ai = layout.order.indexOf(a[2]), bi = layout.order.indexOf(b[2]);
      return (ai < 0 ? 9999 : ai) - (bi < 0 ? 9999 : bi);
    }),
  })), [layout.order]);

  function toggle(href: string) {
    setLayout(previous => ({ ...previous, hidden: previous.hidden.includes(href) ? previous.hidden.filter(value => value !== href) : [...previous.hidden, href] }));
  }
  function move(sectionIndex: number, cardIndex: number, delta: number) {
    const section = catalog[sectionIndex];
    const target = cardIndex + delta;
    if (!section || target < 0 || target >= section.cards.length) return;
    const all = ADMIN_DASHBOARD_SECTIONS.flatMap(item => (item.cards as unknown as Array<[string,string,string,any,string?]>).map(card => card[2]));
    const order = [...all].sort((a,b) => {
      const ai = layout.order.indexOf(a), bi = layout.order.indexOf(b);
      return (ai < 0 ? all.indexOf(a) : ai) - (bi < 0 ? all.indexOf(b) : bi);
    });
    const from = order.indexOf(section.cards[cardIndex][2]);
    const to = order.indexOf(section.cards[target][2]);
    if (from < 0 || to < 0) return;
    [order[from], order[to]] = [order[to], order[from]];
    setLayout(previous => ({ ...previous, order }));
  }
  async function save() {
    setSaving(true); setError(""); setNotice("");
    try {
      if (!enabled) throw new Error("Enable Master Visual Builder and Portal Builder in Visual Design Studio before changing the dashboard layout.");
      if (!hasSettings) throw new Error("Save the visual builder controls in Visual Design Studio first.");
      const { error: updateError } = await (getSupabaseClient() as any).from("resa_visual_design_settings")
        .update({ admin_dashboard_layout: layout, updated_by: userId, updated_at: new Date().toISOString() })
        .eq("school_id", schoolId);
      if (updateError) throw updateError;
      setNotice("Administrator dashboard layout saved. Refresh the dashboard to see the new arrangement.");
    } catch (e) { setError(e instanceof Error ? e.message : "Dashboard layout could not be saved."); }
    finally { setSaving(false); }
  }
  function reset() {
    const all = ADMIN_DASHBOARD_SECTIONS.flatMap(section => (section.cards as unknown as Array<[string,string,string,any,string?]>).map(card => card[2]));
    setLayout({ hidden: [], order: all });
    setNotice("Default dashboard layout restored in this draft. Save to apply it.");
  }

  return <main className="min-h-screen bg-slate-50 px-4 py-6 text-slate-900 sm:px-6">
    <div className="mx-auto max-w-5xl">
      <Link href="/visual-design-studio" className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-900"><ArrowLeft size={16}/> Visual Design Studio</Link>
      <header className="mt-4 rounded-3xl bg-gradient-to-br from-[#102f25] to-[#246746] p-6 text-white shadow-lg sm:p-8">
        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.18em] text-amber-200"><LayoutDashboard size={16}/> RESA portal layout</p>
        <h1 className="mt-3 text-3xl font-black">Dashboard Layout Studio</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-emerald-50">Choose which administrator dashboard tools appear and arrange their order. This changes dashboard shortcuts only; it never disables school services, removes records or changes permissions.</p>
      </header>
      {error && <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {notice && <p role="status" className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">{notice}</p>}
      {loading ? <p className="mt-5 rounded-xl bg-white p-6 text-sm text-slate-600">Loading dashboard layout…</p> : <>
        {!enabled && <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"><strong>Portal visual builder is switched off.</strong><p className="mt-1 text-xs leading-5">Your current dashboard remains unchanged. Enable Master Visual Builder and Portal Builder in Visual Design Studio before making layout changes.</p><Link href="/visual-design-studio" className="mt-2 inline-flex font-bold underline">Open Visual Design Studio</Link></div>}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
          <div><h2 className="font-extrabold">Administrator dashboard tools</h2><p className="mt-1 text-xs text-slate-500">Hide or show tools and move them within their existing groups.</p></div>
          <div className="flex gap-2"><button type="button" onClick={reset} disabled={!enabled} className="rounded-lg border px-3 py-2 text-xs font-bold disabled:opacity-40">Restore default</button><button type="button" onClick={() => void save()} disabled={!enabled || saving || loading} className="inline-flex items-center gap-2 rounded-lg bg-emerald-900 px-4 py-2 text-xs font-bold text-white disabled:opacity-40"><Save size={14}/>{saving ? "Saving…" : "Save layout"}</button></div>
        </div>
        <div className="mt-4 space-y-4">{catalog.map((section, sectionIndex) => <section key={section.title} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <h3 className="border-b bg-slate-50 px-4 py-3 text-sm font-extrabold text-slate-800">{section.title}</h3>
          <div className="divide-y divide-slate-100">{section.cards.map(([title,description,href,Icon], cardIndex) => {
            const hidden = layout.hidden.includes(href);
            return <div key={href} className={"flex items-center gap-3 p-3 sm:p-4 " + (hidden ? "bg-slate-50 opacity-60" : "")}>
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-900"><Icon size={18}/></span>
              <div className="min-w-0 flex-1"><p className="text-sm font-bold text-slate-900">{title}</p><p className="mt-0.5 text-xs leading-5 text-slate-500">{description}</p><p className="mt-1 text-[10px] text-slate-400">{href}</p></div>
              <div className="flex shrink-0 gap-1"><button type="button" disabled={!enabled || cardIndex===0} onClick={() => move(sectionIndex,cardIndex,-1)} aria-label={"Move "+title+" up"} className="rounded-lg border p-2 disabled:opacity-30"><ArrowUp size={14}/></button><button type="button" disabled={!enabled || cardIndex===section.cards.length-1} onClick={() => move(sectionIndex,cardIndex,1)} aria-label={"Move "+title+" down"} className="rounded-lg border p-2 disabled:opacity-30"><ArrowDown size={14}/></button><button type="button" disabled={!enabled} onClick={() => toggle(href)} aria-label={(hidden?"Show ":"Hide ")+title} className="rounded-lg border p-2 disabled:opacity-30">{hidden?<EyeOff size={14}/>:<Eye size={14}/>}</button></div>
            </div>;
          })}</div>
        </section>)}</div>
        <p className="mt-5 flex items-start gap-2 rounded-xl border border-slate-200 bg-white p-4 text-xs leading-5 text-slate-600"><ShieldCheck size={16} className="mt-0.5 shrink-0 text-emerald-800"/> Dashboard layout changes are administrator-controlled and presentation-only. Hidden tools remain available from the portal's normal navigation. Student, parent and teacher permissions are unchanged.</p>
      </>}
    </div>
  </main>;
}
