import { useEffect, useState } from "react";
import { ArrowLeft, Check, Eye, ImagePlus, LayoutTemplate, Palette, Save, ShieldCheck, Sparkles, UploadCloud } from "lucide-react";
import { Link } from "wouter";
import { getSupabaseClient } from "@/lib/supabase/client";
import { DEFAULT_RESA_THEME, normaliseResaTheme, resaThemeStyle, type ResaVisualTheme } from "@/lib/resa-visual-theme";

type Surface = "website" | "portal";
type Settings = {
  builder_enabled: boolean;
  website_builder_enabled: boolean;
  portal_builder_enabled: boolean;
  website_draft: ResaVisualTheme;
  portal_draft: ResaVisualTheme;
  website_published: ResaVisualTheme;
  portal_published: ResaVisualTheme;
};
const DEFAULT_SETTINGS: Settings = {
  builder_enabled: false,
  website_builder_enabled: false,
  portal_builder_enabled: false,
  website_draft: DEFAULT_RESA_THEME,
  portal_draft: DEFAULT_RESA_THEME,
  website_published: DEFAULT_RESA_THEME,
  portal_published: DEFAULT_RESA_THEME,
};
const PRESETS: Array<{ id: string; name: string; description: string; theme: ResaVisualTheme }> = [
  { id: "resa-classic", name: "RESA Classic", description: "Deep academy green with warm gold accents.", theme: DEFAULT_RESA_THEME },
  { id: "modern-campus", name: "Modern Campus", description: "Clean blue, crisp white and a contemporary feel.", theme: { ...DEFAULT_RESA_THEME, primary: "#2456a6", accent: "#f0b84b", background: "#f4f7fb", surface: "#ffffff", text: "#1e293b", font: "Inter", radius: 16 } },
  { id: "warm-academic", name: "Warm Academic", description: "Forest green, ivory and understated bronze.", theme: { ...DEFAULT_RESA_THEME, primary: "#315747", accent: "#bd8b45", background: "#f8f2e8", surface: "#fffdf8", text: "#352f27", font: "Georgia", radius: 12 } },
  { id: "minimal-light", name: "Minimal Light", description: "A bright, minimal design with charcoal text.", theme: { ...DEFAULT_RESA_THEME, primary: "#334155", accent: "#0f766e", background: "#f8fafc", surface: "#ffffff", text: "#172033", font: "Arial", radius: 10 } },
];

const inputClass = "mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100 disabled:cursor-not-allowed disabled:bg-slate-100";
const labelClass = "block text-xs font-bold uppercase tracking-wide text-slate-600";
const cleanTheme = (theme: ResaVisualTheme) => normaliseResaTheme(theme);

export default function ResaVisualDesignStudio({ schoolId, userId }: { schoolId: string; userId: string }) {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [surface, setSurface] = useState<Surface>("website");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    void (async () => {
      setLoading(true);
      try {
        const { data, error: loadError } = await (getSupabaseClient() as any)
          .from("resa_visual_design_settings").select("*").eq("school_id", schoolId).maybeSingle();
        if (loadError) throw loadError;
        if (active && data) setSettings({
          builder_enabled: Boolean(data.builder_enabled),
          website_builder_enabled: Boolean(data.website_builder_enabled),
          portal_builder_enabled: Boolean(data.portal_builder_enabled),
          website_draft: cleanTheme(data.website_draft),
          portal_draft: cleanTheme(data.portal_draft),
          website_published: cleanTheme(data.website_published),
          portal_published: cleanTheme(data.portal_published),
        });
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : "Visual design settings could not be loaded. Apply the RESA visual design migration and try again.");
      } finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, [schoolId]);

  const draft = surface === "website" ? settings.website_draft : settings.portal_draft;
  const published = surface === "website" ? settings.website_published : settings.portal_published;
  const surfaceEnabled = surface === "website" ? settings.website_builder_enabled : settings.portal_builder_enabled;
  const editingEnabled = settings.builder_enabled && surfaceEnabled;

  function updateDraft<K extends keyof ResaVisualTheme>(key: K, value: ResaVisualTheme[K]) {
    const next = { ...draft, [key]: value };
    setSettings(previous => surface === "website"
      ? { ...previous, website_draft: next }
      : { ...previous, portal_draft: next });
  }

  function applyPreset(theme: ResaVisualTheme) {
    setSettings(previous => surface === "website"
      ? { ...previous, website_draft: { ...theme } }
      : { ...previous, portal_draft: { ...theme } });
    setNotice("Template applied to your draft. Save it, preview it and publish when ready.");
  }

  async function uploadBackground(file?: File) {
    if (!file) return;
    setError(""); setNotice("");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Choose a JPG, PNG or WebP background image."); return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setError("Background images must be 8 MB or smaller."); return;
    }
    setUploading(true);
    try {
      const extension = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
      const path = `${schoolId}/design-${Date.now()}-${crypto.randomUUID()}.${extension}`;
      const storage = getSupabaseClient().storage.from("resa-public-website-media");
      const { data, error: uploadError } = await storage.upload(path, file, { upsert: false, cacheControl: "3600", contentType: file.type });
      if (uploadError) throw uploadError;
      const { data: publicFile } = storage.getPublicUrl(data.path);
      updateDraft("backgroundImage", publicFile.publicUrl);
      setNotice("Background image uploaded. Save your draft before publishing it.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Background upload failed. Check administrator access.");
    } finally { setUploading(false); }
  }

  async function persist(publish: boolean) {
    setSaving(true); setError(""); setNotice("");
    try {
      const db = getSupabaseClient() as any;
      const update: Record<string, unknown> = {
        school_id: schoolId,
        builder_enabled: settings.builder_enabled,
        website_builder_enabled: settings.website_builder_enabled,
        portal_builder_enabled: settings.portal_builder_enabled,
        website_draft: settings.website_draft,
        portal_draft: settings.portal_draft,
        website_published: publish && surface === "website" ? draft : settings.website_published,
        portal_published: publish && surface === "portal" ? draft : settings.portal_published,
        updated_by: userId,
        updated_at: new Date().toISOString(),
      };
      if (publish) update.published_at = new Date().toISOString();
      const { error: saveError } = await db.from("resa_visual_design_settings")
        .upsert(update, { onConflict: "school_id" });
      if (saveError) throw saveError;
      if (publish) {
        const { data: currentPublicThemes, error: currentThemesError } = await db.from("resa_public_visual_themes")
          .select("website_theme,portal_theme").eq("school_id", schoolId).maybeSingle();
        if (currentThemesError) throw currentThemesError;
        const websiteTheme = surface === "website" ? draft : (currentPublicThemes?.website_theme ?? {});
        const portalTheme = surface === "portal" ? draft : (currentPublicThemes?.portal_theme ?? {});
        const { error: publicThemeError } = await db.from("resa_public_visual_themes").upsert({
          school_id: schoolId,
          website_theme: websiteTheme,
          portal_theme: portalTheme,
          updated_at: new Date().toISOString(),
        }, { onConflict: "school_id" });
        if (publicThemeError) throw publicThemeError;
        setSettings(previous => surface === "website"
          ? { ...previous, website_published: { ...draft } }
          : { ...previous, portal_published: { ...draft } });
        setNotice(`${surface === "website" ? "Website" : "Portal"} theme published. The published appearance remains active even if the builder is later disabled.`);
      } else {
        setNotice("Visual design settings saved as a draft. The live appearance has not changed.");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Visual design settings could not be saved.");
    } finally { setSaving(false); }
  }

  async function saveControls() {
    setSaving(true); setError(""); setNotice("");
    try {
      const { error: saveError } = await (getSupabaseClient() as any).from("resa_visual_design_settings").upsert({
        school_id: schoolId,
        builder_enabled: settings.builder_enabled,
        website_builder_enabled: settings.website_builder_enabled,
        portal_builder_enabled: settings.portal_builder_enabled,
        website_draft: settings.website_draft,
        portal_draft: settings.portal_draft,
        website_published: settings.website_published,
        portal_published: settings.portal_published,
        updated_by: userId,
        updated_at: new Date().toISOString(),
      }, { onConflict: "school_id" });
      if (saveError) throw saveError;
      setNotice("Builder access controls saved. Existing published designs are unchanged.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Builder controls could not be saved.");
    } finally { setSaving(false); }
  }

  return <main className="min-h-screen bg-slate-50 px-3 py-4 text-slate-900 sm:px-6 sm:py-6">
    <div className="mx-auto max-w-7xl">
      <Link href="/publication-centre" className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-900"><ArrowLeft size={16}/> Publication Centre</Link>
      <header className="mt-4 overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-emerald-950 to-emerald-800 p-5 text-white shadow-lg sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.18em] text-amber-200"><Palette size={15}/> RESA proprietor controls</p>
            <h1 className="mt-2 text-3xl font-black sm:text-4xl">Visual Design Studio</h1>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-emerald-50">Customise the public website and school portal without writing code. Select a ready-made theme, adjust colours and typography, upload a background and preview before publishing.</p>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-2 text-xs font-bold"><ShieldCheck size={15}/> Protected design controls</span>
        </div>
      </header>

      {error && <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {notice && <p role="status" aria-live="polite" className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">{notice}</p>}

      <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="text-lg font-extrabold">Builder activation</h2><p className="mt-1 text-sm text-slate-600">The proprietor controls whether visual editing is available. Switching it off never removes published designs or school data.</p></div>
          <span className={settings.builder_enabled ? "rounded-full bg-emerald-100 px-3 py-1.5 text-xs font-extrabold text-emerald-800" : "rounded-full bg-slate-100 px-3 py-1.5 text-xs font-extrabold text-slate-600"}>{settings.builder_enabled ? "Builder enabled" : "Builder disabled"}</span>
        </div>
        <label className="mt-4 flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-slate-200 p-4">
          <span><strong className="block text-sm">Master visual builder</strong><span className="mt-1 block text-xs text-slate-500">Enable or disable access to both design workspaces.</span></span>
          <input type="checkbox" className="h-5 w-5 accent-emerald-700" checked={settings.builder_enabled} onChange={e => setSettings(p => ({ ...p, builder_enabled: e.target.checked }))}/>
        </label>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200 p-4">
            <span><strong className="block text-sm">Public website builder</strong><span className="mt-1 block text-xs text-slate-500">Allow website theme editing.</span></span>
            <input type="checkbox" className="h-5 w-5 accent-emerald-700" checked={settings.website_builder_enabled} onChange={e => setSettings(p => ({ ...p, website_builder_enabled: e.target.checked }))}/>
          </label>
          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200 p-4">
            <span><strong className="block text-sm">School portal builder</strong><span className="mt-1 block text-xs text-slate-500">Allow portal theme editing.</span></span>
            <input type="checkbox" className="h-5 w-5 accent-emerald-700" checked={settings.portal_builder_enabled} onChange={e => setSettings(p => ({ ...p, portal_builder_enabled: e.target.checked }))}/>
          </label>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-2xl text-xs leading-5 text-slate-500">When disabled, the current live design remains in place. No existing website page, student record, staff record, payment setting or portal feature is deleted.</p>
          <button type="button" disabled={loading || saving} onClick={() => void saveControls()} className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-700 disabled:opacity-50"><Save size={16}/> Save activation controls</button>
        </div>
      </section>

      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(340px,.85fr)]">
        <section className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setSurface("website")} className={surface === "website" ? "rounded-xl bg-emerald-900 px-4 py-2.5 text-sm font-bold text-white" : "rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-700"}>Public Website</button>
              <button type="button" onClick={() => setSurface("portal")} className={surface === "portal" ? "rounded-xl bg-emerald-900 px-4 py-2.5 text-sm font-bold text-white" : "rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-700"}>School Portal</button>
              <span className={editingEnabled ? "ml-auto self-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800" : "ml-auto self-center rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800"}>{editingEnabled ? "Editing available" : "Editing locked"}</span>
            </div>
            {!editingEnabled && <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Enable the master builder and this workspace above to edit its design. Your published theme remains active.</p>}
            <div className="mt-5">
              <div className="flex items-center gap-2"><LayoutTemplate size={18} className="text-emerald-800"/><h2 className="text-lg font-extrabold">Choose a starting template</h2></div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {PRESETS.map(preset => <button type="button" key={preset.id} disabled={!editingEnabled} onClick={() => applyPreset(preset.theme)} className="rounded-xl border border-slate-200 p-3 text-left transition hover:border-emerald-700 hover:bg-emerald-50/40 disabled:cursor-not-allowed disabled:opacity-50">
                  <span className="flex h-9 overflow-hidden rounded-lg border border-black/5"><i className="flex-1" style={{ background: preset.theme.primary }}/><i className="w-1/4" style={{ background: preset.theme.accent }}/><i className="w-1/4" style={{ background: preset.theme.background }}/></span>
                  <strong className="mt-3 block text-sm">{preset.name}</strong><span className="mt-1 block text-xs leading-5 text-slate-500">{preset.description}</span>
                </button>)}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <h2 className="text-lg font-extrabold">Customise your design</h2>
            <p className="mt-1 text-sm text-slate-600">Use colour pickers and simple selections. No code or CSS is required.</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {([
                ["primary", "Primary colour"],
                ["accent", "Accent colour"],
                ["background", "Page background"],
                ["surface", "Card / panel colour"],
                ["text", "Main text colour"],
              ] as Array<[keyof ResaVisualTheme, string]>).map(([key, title]) => <label key={key} className={labelClass}>{title}<span className="mt-1.5 flex items-center gap-3 rounded-xl border border-slate-200 p-2"><input type="color" disabled={!editingEnabled} value={draft[key] as string} onChange={e => updateDraft(key, e.target.value)} className="h-9 w-12 cursor-pointer rounded border-0 bg-transparent disabled:cursor-not-allowed"/><code className="text-xs font-semibold text-slate-700">{draft[key]}</code></span></label>)}
              <label className={labelClass}>Typography<select disabled={!editingEnabled} value={draft.font} onChange={e => updateDraft("font", e.target.value)} className={inputClass}><option>DM Sans</option><option>Inter</option><option>Arial</option><option>Georgia</option><option>Trebuchet MS</option></select></label>
              <label className={labelClass}>Corner roundness<select disabled={!editingEnabled} value={draft.radius} onChange={e => updateDraft("radius", Number(e.target.value))} className={inputClass}><option value={8}>Compact</option><option value={12}>Classic</option><option value={16}>Soft</option><option value={22}>Rounded</option><option value={28}>Extra rounded</option></select></label>
              <label className={labelClass + " sm:col-span-2"}>Background image (optional)<span className="mt-1.5 flex flex-wrap items-center gap-2"><input disabled={!editingEnabled || uploading} type="file" accept="image/jpeg,image/png,image/webp" onChange={e => { void uploadBackground(e.target.files?.[0]); e.currentTarget.value = ""; }} className="min-w-0 flex-1 text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:px-3 file:py-2 file:text-xs file:font-bold file:text-emerald-900"/><span className="inline-flex items-center gap-1 text-xs text-slate-500">{uploading ? <UploadCloud size={14}/> : <ImagePlus size={14}/>} Max 8 MB</span></span></label>
              {draft.backgroundImage && <div className="sm:col-span-2"><img src={draft.backgroundImage} alt="Selected design background preview" className="h-28 w-full rounded-xl border border-slate-200 object-cover"/><button type="button" disabled={!editingEnabled} onClick={() => updateDraft("backgroundImage", "")} className="mt-2 text-xs font-bold text-red-700 underline">Remove background image from draft</button></div>}
            </div>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button type="button" disabled={!editingEnabled || saving || loading} onClick={() => void persist(false)} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-50"><Save size={16}/> Save draft</button>
              <button type="button" disabled={!editingEnabled || saving || loading} onClick={() => void persist(true)} className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"><Check size={16}/> Publish theme</button>
            </div>
          </div>
        </section>

        <aside className="space-y-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex items-center justify-between gap-3"><div><h2 className="text-lg font-extrabold">Live design preview</h2><p className="mt-1 text-xs text-slate-500">Preview only — publishing is a separate action.</p></div><Eye size={19} className="text-emerald-800"/></div>
            <div className="mt-4 overflow-hidden border shadow-sm" style={{ ...resaThemeStyle(draft), borderRadius: `${draft.radius}px`, borderColor: draft.accent }}>
              <div className="flex items-center justify-between gap-2 p-4" style={{ background: draft.primary, color: "#ffffff" }}><strong className="text-sm">RESA INTERNATIONAL</strong><span className="rounded-full px-3 py-1 text-[10px] font-bold" style={{ background: draft.accent, color: draft.text }}>School Portal</span></div>
              <div className="p-4 sm:p-5">
                <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: draft.primary }}>Passion • Skills • Excellent Spirit</p>
                <h3 className="mt-2 text-2xl font-extrabold" style={{ color: draft.text }}>Welcome to RESA</h3>
                <p className="mt-2 text-xs leading-6" style={{ color: draft.text }}>A preview of your selected visual style. Your existing school services and content remain separate.</p>
                <div className="mt-4 grid grid-cols-2 gap-2"><div className="rounded-xl p-3" style={{ background: draft.surface, border: `1px solid ${draft.accent}` }}><span className="text-[10px]">Learning</span><strong className="mt-1 block text-sm" style={{ color: draft.primary }}>Academics</strong></div><div className="rounded-xl p-3" style={{ background: draft.surface, border: `1px solid ${draft.accent}` }}><span className="text-[10px]">Community</span><strong className="mt-1 block text-sm" style={{ color: draft.primary }}>School life</strong></div></div>
                <button type="button" className="mt-4 rounded-xl px-4 py-2.5 text-xs font-bold text-white" style={{ background: draft.primary }}>Explore RESA</button>
              </div>
            </div>
            <div className="mt-4 rounded-xl bg-slate-50 p-3"><p className="text-xs font-bold text-slate-700">Currently published</p><div className="mt-2 flex items-center gap-2"><span className="h-5 w-5 rounded-md border" style={{ background: published.primary }}/><span className="text-xs text-slate-600">Primary {published.primary}</span><span className="ml-auto text-xs text-slate-500">{published.font}</span></div></div>
          </section>
          <section className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-amber-950"><ShieldCheck size={17}/> Protected school operations</h3>
            <p className="mt-2 text-xs leading-6 text-amber-900">This studio changes visual presentation only. It cannot edit sign-in, user permissions, admissions verification, fees, payments, examination calculations, student records or security policies. Published themes remain reversible by publishing a previous design.</p>
          </section>
          <section className="rounded-2xl border border-slate-200 bg-white p-4">
            <h3 className="flex items-center gap-2 text-sm font-extrabold"><Sparkles size={17} className="text-amber-600"/> More visual blocks</h3>
            <p className="mt-2 text-xs leading-6 text-slate-600">This first release provides theme templates, global colours, typography, background imagery and live preview. Drag-and-drop page sections, custom navigation layouts and dashboard widget rearrangement are separate follow-on modules and are not represented as active controls here.</p>
          </section>
        </aside>
      </div>
    </div>
  </main>;
}
