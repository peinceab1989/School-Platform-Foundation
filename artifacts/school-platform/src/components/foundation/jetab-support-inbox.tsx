import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { AlertCircle, CheckCircle2, RefreshCw, Send, ShieldCheck, Wrench } from "lucide-react";
import { getSupabaseClient } from "@/lib/supabase/client";

type Ticket = {
  id: string; ticket_number: number; school_id: string; reporter_user_id: string;
  reporter_role: string; category: string; title: string; description: string;
  page_url: string | null; priority: string; status: string; assigned_to: string | null;
  resolution_note: string | null; created_at: string; updated_at: string;
};
type Reply = { id: string; ticket_id: string; school_id: string; author_user_id: string; body: string; is_internal: boolean; created_at: string };
type Assignee = { user_id: string; name: string; role: string };
const statuses = ["open", "acknowledged", "in_progress", "waiting_for_reporter", "resolved", "closed"];
const priorities = ["low", "normal", "high", "urgent"];
const statusNames: Record<string,string> = { open:"New", acknowledged:"Received", in_progress:"In progress", waiting_for_reporter:"Awaiting reporter", resolved:"Resolved", closed:"Closed" };
const dateText = (value: string) => new Date(value).toLocaleString("en-NG", { timeZone:"Africa/Lagos", dateStyle:"medium", timeStyle:"short" });

export default function JetabSupportInbox() {
  const db = useMemo(() => getSupabaseClient() as any, []);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [replies, setReplies] = useState<Reply[]>([]);
  const [assignees, setAssignees] = useState<Assignee[]>([]);
  const [reporterDisplay, setReporterDisplay] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [status, setStatus] = useState("open");
  const [priority, setPriority] = useState("normal");
  const [assignedTo, setAssignedTo] = useState("");
  const [resolution, setResolution] = useState("");
  const [replyText, setReplyText] = useState("");
  const [replyKind, setReplyKind] = useState<"internal"|"reporter">("internal");

  const active = useMemo(() => tickets.find(t => t.id === selectedId) ?? null, [tickets, selectedId]);
  const filtered = useMemo(() => tickets.filter(t => {
    const q = search.trim().toLowerCase();
    const haystack = [t.ticket_number,t.school_id,t.reporter_user_id,t.reporter_role,t.category,t.title,t.description,t.status,t.priority].join(" ").toLowerCase();
    return (!q || haystack.includes(q)) && (statusFilter === "all" || t.status === statusFilter);
  }), [tickets, search, statusFilter]);

  const load = useCallback(async () => {
    setError("");
    const { data, error: queryError } = await db.from("resa_support_tickets").select("*").order("created_at", { ascending:false }).limit(500);
    if (queryError) throw queryError;
    const rows = (data ?? []) as Ticket[];
    setTickets(rows);
    if (selectedId && !rows.some(t => t.id === selectedId)) setSelectedId("");
    if (!selectedId && rows.length) setSelectedId(rows[0].id);
  }, [db, selectedId]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    load().catch(e => { if (alive) setError(e instanceof Error ? e.message : "The global issue queue could not be loaded."); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [load]);

  useEffect(() => {
    const timer = window.setInterval(() => { void load().catch(e => setError(e instanceof Error ? e.message : "Issue queue refresh failed.")); }, 30000);
    return () => window.clearInterval(timer);
  }, [load]);

  useEffect(() => {
    if (!active) { setReplies([]); setAssignees([]); return; }
    setStatus(active.status);
    setPriority(active.priority);
    setAssignedTo(active.assigned_to ?? "");
    setResolution(active.resolution_note ?? "");
    let alive = true;
    const loadDetails = async () => {
      const [replyResult, membershipResult] = await Promise.all([
        db.from("resa_support_ticket_replies").select("*").eq("ticket_id", active.id).eq("school_id", active.school_id).order("created_at"),
        db.from("school_memberships").select("user_id,role,status").eq("school_id", active.school_id).eq("status", "active").in("role", ["admin","teacher"]),
      ]);
      if (replyResult.error) throw replyResult.error;
      if (membershipResult.error) throw membershipResult.error;
      const memberRows = membershipResult.data ?? [];
      const ids = [...new Set([...memberRows.map((m: any) => m.user_id), active.reporter_user_id])];
      const peopleResult = ids.length
        ? await db.from("people").select("user_id,first_name,last_name,email").in("user_id", ids)
        : { data: [], error: null };
      if (peopleResult.error) throw peopleResult.error;
      if (!alive) return;
      setReplies((replyResult.data ?? []) as Reply[]);
      const reporter = (peopleResult.data ?? []).find((person: any) => person.user_id === active.reporter_user_id);
      const reporterName = reporter ? [reporter.first_name, reporter.last_name].filter(Boolean).join(" ").trim() : "";
      setReporterDisplay(reporterName ? (reporter.email ? reporterName + " · " + reporter.email : reporterName) : reporter?.email || active.reporter_user_id);
      setAssignees(memberRows.map((m: any) => {
        const p = (peopleResult.data ?? []).find((person: any) => person.user_id === m.user_id);
        return { user_id:m.user_id, role:m.role, name:p ? [p.first_name,p.last_name].filter(Boolean).join(" ") || p.email || m.user_id : m.user_id };
      }));
    };
    void loadDetails().catch(e => { if (alive) setError(e instanceof Error ? e.message : "Report details could not be loaded."); });
    const channel = db.channel("jetab-support-"+active.id)
      .on("postgres_changes", { event:"*", schema:"public", table:"resa_support_ticket_replies", filter:"ticket_id=eq."+active.id }, () => {
        void loadDetails().catch(e => { if (alive) setError(e instanceof Error ? e.message : "Report updates could not be refreshed."); });
      }).subscribe();
    return () => { alive = false; void db.removeChannel(channel); };
  }, [db, active]);

  async function saveTicket() {
    if (!active) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const patch = {
        status, priority, assigned_to: assignedTo || null,
        resolution_note: resolution.trim() || null,
        updated_at: new Date().toISOString(),
        resolved_at: status === "resolved" ? new Date().toISOString() : null,
      };
      const { data, error: updateError } = await db.from("resa_support_tickets").update(patch).eq("id", active.id).eq("school_id", active.school_id).select("*").single();
      if (updateError) throw updateError;
      setTickets(rows => rows.map(t => t.id === data.id ? data : t));
      setNotice("Issue record updated. The report remains in its audit history.");
    } catch (e) { setError(e instanceof Error ? e.message : "The issue could not be updated."); }
    finally { setBusy(false); }
  }

  async function sendReply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!active || !replyText.trim()) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const { data: { user }, error: userError } = await db.auth.getUser();
      if (userError || !user) throw new Error("Your JETAB owner session has expired. Sign in again.");
      const { error: insertError } = await db.from("resa_support_ticket_replies").insert({
        ticket_id:active.id, school_id:active.school_id, author_user_id:user.id,
        body:replyText.trim(), is_internal:replyKind === "internal",
      });
      if (insertError) throw insertError;
      setReplyText("");
      setNotice(replyKind === "internal" ? "Internal investigation note added." : "Response sent to the reporter.");
      const { data } = await db.from("resa_support_ticket_replies").select("*").eq("ticket_id", active.id).eq("school_id", active.school_id).order("created_at");
      setReplies((data ?? []) as Reply[]);
    } catch (e) { setError(e instanceof Error ? e.message : "The report update could not be sent."); }
    finally { setBusy(false); }
  }

  const openCount = tickets.filter(t => !["resolved","closed"].includes(t.status)).length;
  const urgentCount = tickets.filter(t => t.priority === "urgent" && !["resolved","closed"].includes(t.status)).length;
  const resolvedCount = tickets.filter(t => ["resolved","closed"].includes(t.status)).length;

  return (
    <section className="space-y-4">
      <header className="rounded-2xl bg-gradient-to-br from-slate-950 via-emerald-950 to-emerald-900 p-5 text-white">
        <div className="flex items-center gap-3"><span className="rounded-xl bg-white/10 p-3"><Wrench size={24}/></span><div><p className="text-xs font-black uppercase tracking-[.18em] text-emerald-200">JETAB Engine Room · Global support</p><h3 className="text-xl font-black">Issues, complaints & resolution</h3></div></div>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-emerald-50/90">Central view of reports submitted across RESA. Review the evidence, assign an authorised school administrator or teacher, record internal investigation notes, respond to the reporter and track resolution. This workspace does not make automatic changes to school records.</p>
      </header>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border bg-white p-4"><p className="text-xs text-slate-500">All reports</p><p className="text-2xl font-black">{tickets.length}</p></div>
        <div className="rounded-xl border bg-white p-4"><p className="text-xs text-slate-500">Open / in progress</p><p className="text-2xl font-black">{openCount}</p></div>
        <div className="rounded-xl border bg-white p-4"><p className="text-xs text-slate-500">Urgent open · Resolved</p><p className="text-2xl font-black">{urgentCount} · {resolvedCount}</p></div>
      </div>
      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {notice && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">{notice}</p>}
      <div className="flex flex-wrap gap-2">
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search reports, school, category, user…" className="min-w-[220px] flex-1 rounded-xl border px-3 py-2 text-sm"/>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="rounded-xl border px-3 py-2 text-sm"><option value="all">All statuses</option>{statuses.map(s=><option key={s} value={s}>{statusNames[s]}</option>)}</select>
        <button type="button" onClick={() => void load().catch(e => setError(e.message))} className="inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-bold" disabled={loading}><RefreshCw size={15}/>Refresh</button>
      </div>
      <div className="grid gap-4 xl:grid-cols-[minmax(270px,.8fr)_minmax(0,1.4fr)]">
        <section className="overflow-hidden rounded-2xl border bg-white">
          <div className="border-b bg-slate-50 px-4 py-3 font-bold">Global report queue ({filtered.length})</div>
          {loading ? <p className="p-4 text-sm text-slate-500">Loading reports…</p> : filtered.length === 0 ? <p className="p-4 text-sm text-slate-500">No reports match this filter.</p> : <div className="max-h-[650px] divide-y overflow-y-auto">{filtered.map(t=><button key={t.id} type="button" onClick={()=>setSelectedId(t.id)} className={`block w-full p-4 text-left hover:bg-emerald-50 ${selectedId===t.id?"bg-emerald-50":""}`}><div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-xs text-emerald-900">RESA-{t.ticket_number}</strong><span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-bold">{statusNames[t.status]??t.status}</span></div><p className="mt-2 text-sm font-bold">{t.title}</p><p className="mt-1 text-xs text-slate-500">{t.category.replaceAll("_"," ")} · {t.priority} · {t.reporter_role}</p><p className="mt-1 truncate text-[10px] text-slate-400">School {t.school_id}</p><p className="mt-1 text-[10px] text-slate-400">{dateText(t.created_at)}</p></button>)}</div>}
        </section>
        <section className="min-w-0 rounded-2xl border bg-white p-4 sm:p-5">
          {!active ? <div className="flex min-h-48 flex-col items-center justify-center text-center text-slate-500"><AlertCircle size={28}/><p className="mt-3 text-sm">Select a report to investigate and manage its resolution.</p></div> : <>
            <div className="flex flex-wrap items-start justify-between gap-3 border-b pb-4"><div><p className="text-xs font-black text-emerald-900">RESA-{active.ticket_number} · {active.category.replaceAll("_"," ")}</p><h4 className="mt-1 text-lg font-black">{active.title}</h4><p className="mt-1 text-xs text-slate-500">Reported {dateText(active.created_at)} · {active.reporter_role} · {reporterDisplay || active.reporter_user_id}</p></div><span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-900">{statusNames[active.status]??active.status}</span></div>
            <div className="mt-4 rounded-xl bg-slate-50 p-4"><p className="whitespace-pre-wrap text-sm leading-6">{active.description}</p>{active.page_url&&<a href={active.page_url} target="_blank" rel="noreferrer" className="mt-3 inline-block break-all text-xs font-semibold text-emerald-800 underline">Open reported portal page</a>}</div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-bold text-slate-600">Status<select value={status} onChange={e=>setStatus(e.target.value)} className="mt-1 w-full rounded-lg border p-2.5 text-sm">{statuses.map(s=><option key={s} value={s}>{statusNames[s]}</option>)}</select></label>
              <label className="text-xs font-bold text-slate-600">Priority<select value={priority} onChange={e=>setPriority(e.target.value)} className="mt-1 w-full rounded-lg border p-2.5 text-sm">{priorities.map(p=><option key={p} value={p}>{p}</option>)}</select></label>
              <label className="text-xs font-bold text-slate-600 sm:col-span-2">Assign to school administrator / teacher<select value={assignedTo} onChange={e=>setAssignedTo(e.target.value)} className="mt-1 w-full rounded-lg border p-2.5 text-sm"><option value="">Unassigned</option>{assignees.map(a=><option key={a.user_id} value={a.user_id}>{a.name} · {a.role}</option>)}</select></label>
              <label className="text-xs font-bold text-slate-600 sm:col-span-2">Resolution summary<textarea value={resolution} onChange={e=>setResolution(e.target.value)} maxLength={4000} rows={3} placeholder="Record what was investigated, corrected or why it remains pending…" className="mt-1 w-full rounded-lg border p-3 text-sm"/></label>
            </div>
            <button type="button" onClick={()=>void saveTicket()} disabled={busy} className="mt-3 inline-flex items-center gap-2 rounded-xl bg-emerald-900 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50"><CheckCircle2 size={16}/>{busy?"Saving…":"Save issue status and resolution"}</button>
            <div className="mt-6 border-t pt-4"><h5 className="font-extrabold">Conversation & investigation history</h5><div className="mt-3 space-y-2">{replies.map(r=><article key={r.id} className={`rounded-xl p-3 ${r.is_internal?"border border-amber-200 bg-amber-50":"bg-slate-50"}`}><div className="flex flex-wrap justify-between gap-2 text-[10px] font-bold text-slate-500"><span>{r.is_internal?"Internal JETAB note":"Reporter-visible response"}</span><span>{dateText(r.created_at)}</span></div><p className="mt-2 whitespace-pre-wrap text-sm leading-6">{r.body}</p></article>)}{replies.length===0&&<p className="text-sm text-slate-500">No follow-up notes or replies yet.</p>}</div>
              <form onSubmit={sendReply} className="mt-4 space-y-2"><label className="block text-xs font-bold text-slate-600">Add an update<select value={replyKind} onChange={e=>setReplyKind(e.target.value as "internal"|"reporter")} className="mt-1 w-full rounded-lg border p-2.5 text-sm"><option value="internal">Private investigation note (JETAB only)</option><option value="reporter">Send response to the reporter</option></select></label><textarea value={replyText} onChange={e=>setReplyText(e.target.value)} required maxLength={4000} rows={3} placeholder="Record investigation findings, request clarification or explain the resolution…" className="w-full rounded-lg border p-3 text-sm"/><button type="submit" disabled={busy||!replyText.trim()} className="inline-flex items-center gap-2 rounded-xl border border-emerald-900 px-4 py-2 text-sm font-bold text-emerald-950 disabled:opacity-50"><Send size={15}/>{busy?"Sending…":"Add update"}</button></form>
            </div>
            <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-slate-500"><ShieldCheck size={15} className="mt-0.5 shrink-0"/>Only the verified JETAB owner can access this cross-school queue. Assignments and status changes remain limited to the selected report; no automatic student, finance or permission changes are performed.</p>
          </>}
        </section>
      </div>
    </section>
  );
}
