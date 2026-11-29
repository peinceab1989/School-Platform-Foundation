import { useState } from "react";
import { Bot, WandSparkles, Send, Sparkles, ShieldCheck } from "lucide-react";
import { getSupabaseClient } from "@/lib/supabase/client";
import { makeResaPageSection, makeResaPageTemplate, type ResaPageSection } from "@/components/resa-page-layout-builder";

export type ResaBeautDraft = {
  title: string;
  slug: string;
  summary: string;
  body: string;
  sections: ResaPageSection[];
};

type Props = { onBuild: (draft: ResaBeautDraft) => void };

function buildLocalDraft(instruction: string): ResaBeautDraft | null {
  const text = instruction.toLowerCase();
  const kind = text.includes("admission") ? "admissions"
    : text.includes("about") || text.includes("vision") ? "about"
    : text.includes("home") || text.includes("welcome") || text.includes("homepage") ? "welcome"
    : null;
  if (!kind) return null;
  const sections = makeResaPageTemplate(kind);
  const title = kind === "admissions" ? "Admissions at RESA" : kind === "about" ? "About RESA" : "Welcome to RESA";
  const slug = kind === "welcome" ? "home" : kind;
  const summary = kind === "admissions"
    ? "Explore the RESA admissions process and find out how to contact the school for verified guidance."
    : kind === "about"
      ? "Discover the vision, values and learning culture of Rhema Exploits Science Academy International."
      : "Welcome to Rhema Exploits Science Academy International — Passion • Skills • Excellent Spirit.";
  if (/(slider|slideshow|carousel|rotat(e|ing) pictures|picture gallery)/.test(text)) {
    sections.splice(1, 0, makeResaPageSection("slider"));
  }
  return {
    title,
    slug,
    summary,
    body: "Review and replace this suggested copy with the school's approved information before publishing.",
    sections,
  };
}

export default function ResaAiBeautAssistant({ onBuild }: Props) {
  const [instruction, setInstruction] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  function build() {
    setError(""); setNotice("");
    const prompt = instruction.trim();
    if (!prompt) { setError("Describe the page or visual change you want."); return; }
    const draft = buildLocalDraft(prompt);
    if (!draft) {
      setNotice("I can currently create a guided RESA Welcome, About or Admissions draft. For other page types, use the visual section controls below and I can still answer general questions.");
      return;
    }
    onBuild(draft);
    setNotice("Draft prepared in the editor. Review every detail, add your approved photos and save it as a draft. Nothing has been published.");
  }

  async function ask() {
    const prompt = question.trim();
    if (!prompt) return;
    setLoading(true); setError(""); setAnswer("");
    try {
      const { data, error: invokeError } = await getSupabaseClient().functions.invoke("resa-ai-assistant", {
        body: { messages: [{ role: "user", content: prompt }], currentPage: "RESA Visual Website Builder" },
      });
      if (invokeError) throw invokeError;
      if (typeof data?.answer !== "string" || !data.answer.trim()) throw new Error(data?.error || "The assistant did not return an answer.");
      setAnswer(data.answer.trim());
      if (data.mode === "local_faq") setNotice("RESA is using its built-in school-help responses. Advanced AI replies depend on an administrator-enabled provider and may incur provider charges.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "RESA AI Beaut could not connect. Try again or use the visual builder directly.");
    } finally { setLoading(false); }
  }

  return <section className="overflow-hidden rounded-2xl border border-violet-200 bg-gradient-to-br from-violet-50 via-white to-amber-50 shadow-sm">
    <header className="flex items-start gap-3 border-b border-violet-100 p-4 sm:p-5">
      <span className="rounded-xl bg-violet-900 p-3 text-white"><WandSparkles size={20}/></span>
      <div className="min-w-0"><p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[.16em] text-violet-800"><Sparkles size={13}/> RESA AI Beaut</p><h3 className="mt-1 text-lg font-black text-slate-950">Your website design companion</h3><p className="mt-1 text-xs leading-5 text-slate-600">Describe a Welcome, About or Admissions page and prepare a no-code draft. Ask school and website questions in the same panel.</p></div>
    </header>
    <div className="grid gap-4 p-4 sm:p-5 lg:grid-cols-2">
      <div className="space-y-2"><label className="text-xs font-bold text-slate-700" htmlFor="resa-beaut-instruction">Tell RESA what to build</label><textarea id="resa-beaut-instruction" value={instruction} onChange={e=>setInstruction(e.target.value)} rows={4} maxLength={1200} placeholder="Example: Create a modern RESA welcome homepage with a rotating school-photo slider and admissions button." className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm outline-none focus:border-violet-700 focus:ring-2 focus:ring-violet-100"/><button type="button" onClick={build} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-violet-900 px-4 py-3 text-sm font-bold text-white hover:bg-violet-800"><WandSparkles size={16}/> Prepare page draft</button><p className="text-[11px] leading-5 text-slate-500">This assistant prepares draft layouts only. It cannot publish, change permissions, alter payments or overwrite live pages without your separate action.</p></div>
      <div className="space-y-2"><label className="text-xs font-bold text-slate-700" htmlFor="resa-beaut-question">Ask a question</label><textarea id="resa-beaut-question" value={question} onChange={e=>setQuestion(e.target.value)} rows={4} maxLength={1200} placeholder="Ask how to improve the page, write a headline, explain a feature or use the RESA portal." className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm outline-none focus:border-violet-700 focus:ring-2 focus:ring-violet-100"/><button type="button" onClick={()=>void ask()} disabled={loading || !question.trim()} className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-violet-300 bg-white px-4 py-3 text-sm font-bold text-violet-950 disabled:opacity-50"><Send size={16}/>{loading ? "Thinking…" : "Ask RESA AI"}</button>{answer && <div className="max-h-52 overflow-y-auto rounded-xl border border-violet-100 bg-white p-3 text-sm leading-6 text-slate-700"><div className="mb-2 flex items-center gap-2 text-xs font-bold text-violet-900"><Bot size={15}/> RESA AI response</div>{answer}</div>}</div>
    </div>
    {(notice || error) && <div className={`mx-4 mb-4 rounded-xl p-3 text-xs leading-5 sm:mx-5 ${error ? "border border-red-200 bg-red-50 text-red-800" : "border border-emerald-200 bg-emerald-50 text-emerald-900"}`}>{error || notice}</div>}
    <footer className="flex items-start gap-2 border-t border-violet-100 bg-white/70 px-4 py-3 text-[11px] leading-5 text-slate-500 sm:px-5"><ShieldCheck size={14} className="mt-0.5 shrink-0"/> Human approval remains required. Built-in templates work without paid AI; conversational answers use the existing RESA assistant service and fall back to its local school-help mode when advanced AI is unavailable.</footer>
  </section>;
}
