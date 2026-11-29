import { ArrowDown, ArrowUp, Copy, GripVertical, ImagePlus, LayoutTemplate, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";

export type ResaPageSectionType = "hero" | "text" | "image" | "cta" | "slider";
export type ResaPageSlide = { imageUrl: string; imageAlt: string; caption: string };
export type ResaPageSection = {
  id: string;
  type: ResaPageSectionType;
  title: string;
  body: string;
  imageUrl: string;
  imageAlt: string;
  buttonLabel: string;
  buttonUrl: string;
  slides?: ResaPageSlide[];
};

const field = "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100";
const label = "block text-xs font-bold text-slate-700";
const newId = () => typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `section-${Date.now()}-${Math.random().toString(36).slice(2)}`;

export function normaliseResaPageSections(input: unknown): ResaPageSection[] {
  if (!Array.isArray(input)) return [];
  return input.slice(0, 40).flatMap((raw, index) => {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return [];
    const item = raw as Record<string, unknown>;
    const type = (["hero", "text", "image", "cta", "slider"].includes(String(item.type)) ? String(item.type) : "text") as ResaPageSectionType;
    const value = (key: string, max: number) => typeof item[key] === "string" ? (item[key] as string).slice(0, max) : "";
    return [{
      id: value("id", 100) || `section-${index + 1}`,
      type,
      title: value("title", 160),
      body: value("body", 4000),
      imageUrl: value("imageUrl", 2048),
      imageAlt: value("imageAlt", 180),
      buttonLabel: value("buttonLabel", 60),
      buttonUrl: value("buttonUrl", 500),
      slides: Array.isArray(item.slides) ? item.slides.slice(0, 8).flatMap((slide) => {
        if (!slide || typeof slide !== "object" || Array.isArray(slide)) return [];
        const entry = slide as Record<string, unknown>;
        return [{ imageUrl: typeof entry.imageUrl === "string" ? entry.imageUrl.slice(0, 2048) : "", imageAlt: typeof entry.imageAlt === "string" ? entry.imageAlt.slice(0, 180) : "", caption: typeof entry.caption === "string" ? entry.caption.slice(0, 180) : "" }];
      }) : [],
    }];
  });
}

export function validateResaPageSections(sections: ResaPageSection[]): string | null {
  if (sections.length > 40) return "A page can contain no more than 40 sections.";
  for (const section of sections) {
    if (section.type === "slider" && (!section.slides || section.slides.length < 2 || section.slides.length > 8)) return "A picture slider needs between 2 and 8 slides.";
    for (const slide of section.slides ?? []) {
      if (!slide.imageUrl.trim()) return "Every slider slide needs an image.";
      try { if (new URL(slide.imageUrl.trim()).protocol !== "https:") throw new Error(); }
      catch { return "Slider images must use valid HTTPS addresses."; }
    }
    if (section.imageUrl.trim()) {
      try { if (new URL(section.imageUrl.trim()).protocol !== "https:") throw new Error(); }
      catch { return "Section image URLs must be valid HTTPS addresses."; }
    }
    if (section.buttonUrl.trim()) {
      const value = section.buttonUrl.trim();
      if (value.startsWith("/") && !value.startsWith("//")) continue;
      try { if (new URL(value).protocol !== "https:") throw new Error(); }
      catch { return "Section buttons must link to a RESA page path or a valid HTTPS address."; }
    }
  }
  return null;
}

export function makeResaPageSection(type: ResaPageSectionType): ResaPageSection {
  const defaults: Record<ResaPageSectionType, Omit<ResaPageSection, "id" | "type">> = {
    hero: { title: "Your page headline", body: "Introduce your school or this page in a few clear sentences.", imageUrl: "", imageAlt: "", buttonLabel: "Learn more", buttonUrl: "/about" },
    text: { title: "Section heading", body: "Write your content here. You can add more sections at any time.", imageUrl: "", imageAlt: "", buttonLabel: "", buttonUrl: "" },
    image: { title: "Image section", body: "", imageUrl: "", imageAlt: "Describe this image", buttonLabel: "", buttonUrl: "" },
    cta: { title: "Ready to take the next step?", body: "Tell visitors what to do next.", imageUrl: "", imageAlt: "", buttonLabel: "Contact RESA", buttonUrl: "/contact" },
    slider: { title: "Life at RESA", body: "Explore moments from our school community.", imageUrl: "", imageAlt: "", buttonLabel: "", buttonUrl: "", slides: [{ imageUrl: "", imageAlt: "RESA school community", caption: "Learning with purpose" }, { imageUrl: "", imageAlt: "RESA school activities", caption: "Passion • Skills • Excellent Spirit" }] },
  };
  return { id: newId(), type, ...defaults[type] };
}

export function makeResaPageTemplate(template: "welcome" | "about" | "admissions" | "blank"): ResaPageSection[] {
  if (template === "blank") return [];
  if (template === "about") return [
    { ...makeResaPageSection("hero"), title: "About RESA", body: "Discover our commitment to passion, skills and excellent spirit.", buttonLabel: "Explore academics", buttonUrl: "/academics" },
    { ...makeResaPageSection("text"), title: "Our vision", body: "Describe the vision, values and learning culture of the academy." },
    { ...makeResaPageSection("image"), title: "Life at RESA", imageAlt: "Students learning and participating in school activities" },
    { ...makeResaPageSection("cta"), title: "Discover the RESA experience", buttonLabel: "Contact the school", buttonUrl: "/contact" },
  ];
  if (template === "admissions") return [
    { ...makeResaPageSection("hero"), title: "Admissions at RESA", body: "Start your admission journey with RHEMA EXPLOITS SCIENCE ACADEMY INTERNATIONAL.", buttonLabel: "View admission information", buttonUrl: "/admissions" },
    { ...makeResaPageSection("text"), title: "How to apply", body: "Add your approved admission steps, requirements and important dates." },
    { ...makeResaPageSection("cta"), title: "Need assistance?", body: "Our school team can guide you through the admission process.", buttonLabel: "Contact RESA", buttonUrl: "/contact" },
  ];
  return [
    { ...makeResaPageSection("hero"), title: "Passion • Skills • Excellent Spirit", body: "Welcome to RHEMA EXPLOITS SCIENCE ACADEMY INTERNATIONAL.", buttonLabel: "Discover RESA", buttonUrl: "/about" },
    { ...makeResaPageSection("text"), title: "Learning with purpose", body: "Introduce the opportunities, values and experiences available at RESA." },
    { ...makeResaPageSection("image"), title: "Explore our school", imageAlt: "RESA school community" },
    { ...makeResaPageSection("cta"), title: "Take the next step", body: "Connect with the school or explore admission information.", buttonLabel: "Contact the school", buttonUrl: "/contact" },
  ];
}

function safeHref(value: string) {
  const raw = value.trim();
  if (raw.startsWith("/") && !raw.startsWith("//")) return raw;
  try { const url = new URL(raw); return url.protocol === "https:" ? url.toString() : ""; } catch { return ""; }
}
function safeImage(value: string) {
  try { const url = new URL(value.trim()); return url.protocol === "https:" ? url.toString() : ""; } catch { return ""; }
}

function ResaImageSlider({ slides, title }: { slides: ResaPageSlide[]; title: string }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => { setActive(0); }, [slides.length]);
  useEffect(() => {
    if (paused || slides.length < 2 || (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)) return;
    const timer = window.setInterval(() => setActive(index => (index + 1) % slides.length), 5500);
    return () => window.clearInterval(timer);
  }, [paused, slides.length]);
  const slide = slides[active];
  if (!slide) return null;
  return <section className="resa-showcase-3d group relative isolate overflow-hidden rounded-[1.75rem] bg-slate-950 text-white shadow-2xl" aria-label={title} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
    <div className="relative aspect-[16/8] min-h-56 sm:min-h-[360px]">
      {slides.map((entry, index) => <img key={`${entry.imageUrl}-${index}`} src={safeImage(entry.imageUrl)} alt={entry.imageAlt || title} loading={index === active ? "eager" : "lazy"} className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 motion-reduce:transition-none ${index === active ? "opacity-100" : "opacity-0"}`} aria-hidden={index !== active}/>)}
      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/15 to-transparent"/>
      <div className="absolute inset-x-0 bottom-0 p-5 sm:p-9"><p className="text-xs font-bold uppercase tracking-[.2em] text-amber-200">RESA • SCHOOL LIFE</p><h3 className="mt-2 max-w-3xl text-2xl font-black drop-shadow sm:text-4xl">{slide.caption || title}</h3></div>
      {slides.length > 1 && <><button type="button" onClick={() => setActive(index => (index - 1 + slides.length) % slides.length)} aria-label="Previous picture" className="absolute left-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-white/40 bg-black/35 text-xl backdrop-blur hover:bg-black/60">‹</button><button type="button" onClick={() => setActive(index => (index + 1) % slides.length)} aria-label="Next picture" className="absolute right-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-white/40 bg-black/35 text-xl backdrop-blur hover:bg-black/60">›</button><div className="absolute bottom-4 right-5 flex gap-2 sm:right-9">{slides.map((_, index) => <button key={index} type="button" aria-label={`Show picture ${index + 1}`} aria-current={index === active} onClick={() => setActive(index)} className={`h-2.5 rounded-full transition-all ${index === active ? "w-7 bg-amber-300" : "w-2.5 bg-white/70"}`}/>)}</div></>}
    </div>
  </section>;
}

export function ResaPageLayoutPreview({ sections, compact = false }: { sections: ResaPageSection[]; compact?: boolean }) {
  if (!sections.length) return <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">Your blank page is ready. Add a section to begin.</div>;
  return <div className={compact ? "space-y-3" : "space-y-5"}>
    {sections.map(section => {
      const image = safeImage(section.imageUrl);
      const href = safeHref(section.buttonUrl);
      if (section.type === "slider") return <ResaImageSlider key={section.id} title={section.title || "RESA picture gallery"} slides={(section.slides ?? []).filter(slide => safeImage(slide.imageUrl))} />;
      if (section.type === "image") return <section key={section.id} className="overflow-hidden rounded-2xl bg-slate-100">{image ? <img src={image} alt={section.imageAlt || section.title || "RESA website image"} loading="lazy" className={compact ? "max-h-40 w-full object-cover" : "max-h-[420px] w-full object-cover"} /> : <div className="flex min-h-32 items-center justify-center text-sm text-slate-500"><ImagePlus className="mr-2" size={18}/> Add an image URL to preview this section</div>}{section.title && <p className="px-4 py-3 text-sm font-semibold text-slate-700">{section.title}</p>}</section>;
      if (section.type === "hero") return <section key={section.id} className="overflow-hidden rounded-2xl bg-gradient-to-br from-[#103d2b] to-[#286d4b] text-white">
        {image && <img src={image} alt={section.imageAlt || section.title} className="max-h-72 w-full object-cover"/>}
        <div className={compact ? "p-5" : "px-6 py-12 sm:px-10 sm:py-16"}><p className="text-xs font-bold uppercase tracking-[.18em] text-amber-200">RHEMA EXPLOITS SCIENCE ACADEMY INTERNATIONAL</p><h2 className={compact ? "mt-2 text-xl font-black" : "mt-3 text-3xl font-black sm:text-4xl"}>{section.title || "Your headline"}</h2>{section.body && <p className="mt-3 max-w-2xl text-sm leading-7 text-emerald-50">{section.body}</p>}{section.buttonLabel && href && <a href={href} className="mt-5 inline-flex rounded-xl bg-amber-300 px-4 py-3 text-sm font-extrabold text-emerald-950">{section.buttonLabel}</a>}</div>
      </section>;
      if (section.type === "cta") return <section key={section.id} className="rounded-2xl border border-emerald-100 bg-[#f0f5ef] p-6 text-center sm:p-8"><h2 className="text-xl font-extrabold text-[#174b34]">{section.title}</h2>{section.body && <p className="mx-auto mt-2 max-w-2xl text-sm leading-6 text-slate-600">{section.body}</p>}{section.buttonLabel && href && <a href={href} className="mt-4 inline-flex rounded-xl bg-[#245b40] px-5 py-3 text-sm font-bold text-white">{section.buttonLabel}</a>}</section>;
      return <section key={section.id} className="rounded-2xl bg-white px-5 py-6 sm:px-8"><h2 className="text-xl font-extrabold text-[#215641]">{section.title}</h2>{section.body && <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-700">{section.body}</p>}</section>;
    })}
  </div>;
}

export default function ResaPageLayoutBuilder({ value, onChange, onUploadImage, uploadingImage = false }: { value: ResaPageSection[]; onChange: (sections: ResaPageSection[]) => void; onUploadImage?: (file: File) => Promise<string | null>; uploadingImage?: boolean }) {
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const reorder = (from: number, to: number) => {
    if (from === to || from < 0 || to < 0 || from >= value.length || to >= value.length) return;
    const next = [...value]; const [item] = next.splice(from, 1); next.splice(to, 0, item); onChange(next); setDraggedIndex(null);
  };
  const update = (index: number, patch: Partial<ResaPageSection>) => onChange(value.map((section, i) => i === index ? { ...section, ...patch } : section));
  const move = (index: number, delta: number) => {
    const next = [...value]; const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };
  const duplicate = (index: number) => {
    if (value.length >= 40) return;
    const copy = { ...value[index], id: newId(), title: value[index].title + " (copy)" };
    onChange([...value.slice(0, index + 1), copy, ...value.slice(index + 1)]);
  };
  const add = (type: ResaPageSectionType) => { if (value.length < 40) onChange([...value, makeResaPageSection(type)]); };
  return <section className="space-y-4 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="flex items-center gap-2 font-extrabold text-emerald-950"><LayoutTemplate size={18}/> Visual page builder</h3><p className="mt-1 text-xs leading-5 text-slate-600">Build a page from ready-made sections. Move sections up or down, edit the text and preview safely—no HTML or code required.</p></div><span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-emerald-900">{value.length}/40 sections</span></div>
    <div className="grid gap-2 sm:grid-cols-2"><label className="text-xs font-bold text-slate-700">Start from a page template<select className={field} defaultValue="" onChange={e => { if (e.target.value && (value.length === 0 || window.confirm("Replace the current draft sections with this template? This will not change a saved page until you save."))) onChange(makeResaPageTemplate(e.target.value as "welcome"|"about"|"admissions"|"blank")); e.target.value = ""; }}><option value="">Choose a template…</option><option value="welcome">RESA welcome page</option><option value="about">About the school</option><option value="admissions">Admissions information</option><option value="blank">Blank page</option></select></label><div className="flex flex-wrap items-end gap-2"><button type="button" disabled={value.length >= 40} onClick={() => add("hero")} className="rounded-lg border bg-white px-3 py-2.5 text-xs font-bold disabled:opacity-40"><Plus size={13} className="mr-1 inline"/>Hero</button><button type="button" disabled={value.length >= 40} onClick={() => add("text")} className="rounded-lg border bg-white px-3 py-2.5 text-xs font-bold disabled:opacity-40"><Plus size={13} className="mr-1 inline"/>Text</button><button type="button" disabled={value.length >= 40} onClick={() => add("image")} className="rounded-lg border bg-white px-3 py-2.5 text-xs font-bold disabled:opacity-40"><Plus size={13} className="mr-1 inline"/>Image</button><button type="button" disabled={value.length >= 40} onClick={() => add("cta")} className="rounded-lg border bg-white px-3 py-2.5 text-xs font-bold disabled:opacity-40"><Plus size={13} className="mr-1 inline"/>Call to action</button><button type="button" disabled={value.length >= 40} onClick={() => add("slider")} className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs font-bold text-amber-950 disabled:opacity-40"><Plus size={13} className="mr-1 inline"/>Picture slider</button></div></div>
    <div className="space-y-3">{value.map((section, index) => <article key={section.id} draggable onDragStart={() => setDraggedIndex(index)} onDragOver={event => event.preventDefault()} onDrop={event => { event.preventDefault(); if (draggedIndex !== null) reorder(draggedIndex,index); }} onDragEnd={() => setDraggedIndex(null)} className={"rounded-xl border border-slate-200 bg-white p-3 " + (draggedIndex === index ? "opacity-50" : "")}>
      <div className="flex flex-wrap items-center justify-between gap-2"><div className="flex min-w-0 items-start gap-2"><GripVertical size={17} className="mt-0.5 shrink-0 cursor-grab text-slate-400" aria-hidden="true"/><div><p className="text-sm font-extrabold text-slate-900">{index + 1}. {section.type === "cta" ? "Call to action" : section.type === "hero" ? "Hero banner" : section.type === "image" ? "Image" : section.type === "slider" ? "Picture slider" : "Text section"}</p><p className="text-[11px] text-slate-500">Drag this section or use the arrows to reorder it</p></div></div><div className="flex gap-1"><button type="button" title="Move up" aria-label={`Move section ${index + 1} up`} disabled={index === 0} onClick={() => move(index, -1)} className="rounded-lg border p-2 disabled:opacity-30"><ArrowUp size={14}/></button><button type="button" title="Move down" aria-label={`Move section ${index + 1} down`} disabled={index === value.length - 1} onClick={() => move(index, 1)} className="rounded-lg border p-2 disabled:opacity-30"><ArrowDown size={14}/></button><button type="button" title="Duplicate" aria-label={`Duplicate section ${index + 1}`} disabled={value.length >= 40} onClick={() => duplicate(index)} className="rounded-lg border p-2 disabled:opacity-30"><Copy size={14}/></button><button type="button" title="Remove section" aria-label={`Remove section ${index + 1}`} onClick={() => onChange(value.filter((_, i) => i !== index))} className="rounded-lg border p-2 text-red-700"><Trash2 size={14}/></button></div></div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2"><label className={label}>Heading<input className={field} value={section.title} maxLength={160} onChange={e => update(index,{title:e.target.value})}/></label><label className={label}>Section type<select className={field} value={section.type} onChange={e => update(index,{type:e.target.value as ResaPageSectionType})}><option value="hero">Hero banner</option><option value="text">Text section</option><option value="image">Image</option><option value="cta">Call to action</option><option value="slider">Picture slider</option></select></label></div>
      {section.type !== "image" && section.type !== "slider" && <label className={label + " mt-3"}>Text / description<textarea className={field} rows={3} maxLength={4000} value={section.body} onChange={e => update(index,{body:e.target.value})}/></label>}
      {(section.type === "hero" || section.type === "image") && <div className="mt-3 grid gap-3 sm:grid-cols-2"><div className="space-y-2"><label className={label}>Upload image from this device<input className={field} type="file" accept="image/jpeg,image/png,image/webp,image/gif" disabled={!onUploadImage || uploadingImage} onChange={async e => { const file = e.currentTarget.files?.[0]; e.currentTarget.value = ""; if (!file || !onUploadImage) return; const url = await onUploadImage(file); if (url) update(index,{imageUrl:url,imageAlt:section.imageAlt || file.name.replace(/\\.[^.]+$/, "").replace(/[-_]+/g, " ")}); }}/><span className="text-[11px] font-normal text-slate-500">{uploadingImage ? "Uploading…" : "JPG, PNG, WebP or GIF · maximum 8 MB"}</span></label><label className={label}>Or paste an HTTPS image URL<input className={field} type="url" value={section.imageUrl} onChange={e => update(index,{imageUrl:e.target.value})} placeholder="https://…"/></label></div><label className={label}>Image description<input className={field} value={section.imageAlt} maxLength={180} onChange={e => update(index,{imageAlt:e.target.value})}/></label></div>}
      {section.type === "slider" && <div className="mt-3 space-y-3 rounded-xl border border-amber-200 bg-amber-50/60 p-3"><div><p className="text-sm font-extrabold text-amber-950">Slider pictures</p><p className="text-xs text-slate-600">Add 2–8 images. They rotate in the same display area; visitors can also use arrows or dots.</p></div>{(section.slides ?? []).map((slide, slideIndex) => <div key={slideIndex} className="grid gap-2 rounded-lg border bg-white p-3 sm:grid-cols-[1fr_1fr_auto]"><label className={label}>Picture {slideIndex + 1}<input type="file" accept="image/jpeg,image/png,image/webp" className={field} disabled={!onUploadImage || uploadingImage} onChange={async e => { const file = e.currentTarget.files?.[0]; e.currentTarget.value = ""; if (!file || !onUploadImage) return; const url = await onUploadImage(file); if (url) update(index,{slides:(section.slides ?? []).map((entry,i)=>i===slideIndex?{...entry,imageUrl:url,imageAlt:entry.imageAlt || file.name.replace(/\\.[^.]+$/, "").replace(/[-_]+/g," ")}:entry)}); }}/><input className={field} value={slide.imageUrl} onChange={e=>update(index,{slides:(section.slides ?? []).map((entry,i)=>i===slideIndex?{...entry,imageUrl:e.target.value}:entry)})} placeholder="HTTPS image URL"/></label><label className={label}>Caption<input className={field} maxLength={180} value={slide.caption} onChange={e=>update(index,{slides:(section.slides ?? []).map((entry,i)=>i===slideIndex?{...entry,caption:e.target.value}:entry)})}/><span className="mt-1 block text-[11px] font-normal text-slate-500">Alt text<input className={field} maxLength={180} value={slide.imageAlt} onChange={e=>update(index,{slides:(section.slides ?? []).map((entry,i)=>i===slideIndex?{...entry,imageAlt:e.target.value}:entry)})}/></span></label><button type="button" disabled={(section.slides ?? []).length <= 2} onClick={()=>update(index,{slides:(section.slides ?? []).filter((_,i)=>i!==slideIndex)})} className="self-start rounded-lg border px-3 py-2 text-xs font-bold text-red-700 disabled:opacity-30">Remove</button></div>)}<button type="button" disabled={(section.slides ?? []).length >= 8} onClick={()=>update(index,{slides:[...(section.slides ?? []),{imageUrl:"",imageAlt:"",caption:"New RESA moment"}]})} className="rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs font-bold text-amber-950 disabled:opacity-40">+ Add picture</button></div>}
      {(section.type === "hero" || section.type === "cta") && <div className="mt-3 grid gap-3 sm:grid-cols-2"><label className={label}>Button label<input className={field} maxLength={60} value={section.buttonLabel} onChange={e => update(index,{buttonLabel:e.target.value})}/></label><label className={label}>Button link (site path or HTTPS)<input className={field} type="text" maxLength={500} value={section.buttonUrl} onChange={e => update(index,{buttonUrl:e.target.value})} placeholder="/admissions"/></label></div>}
    </article>)}</div>
    <div><h4 className="mb-2 text-sm font-extrabold text-slate-800">Live page preview</h4><ResaPageLayoutPreview sections={value} compact/></div>
  </section>;
}
