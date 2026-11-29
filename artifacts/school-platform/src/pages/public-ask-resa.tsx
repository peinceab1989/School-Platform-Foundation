import { Link } from "wouter";
import { PublicLayout } from "@/components/public-site";
import { Bot, MessageCircle, ShieldCheck } from "lucide-react";

export default function PublicAskResaPage() {
  return (
    <PublicLayout>
    <main className="min-h-screen bg-[#f4f7f1] px-4 py-10 text-slate-900">
      <section className="mx-auto max-w-3xl rounded-3xl border border-emerald-100 bg-white p-6 shadow-sm sm:p-10">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-950 text-white">
          <Bot size={28} />
        </div>
        <p className="mt-6 text-xs font-bold uppercase tracking-[.18em] text-emerald-800">Public help · no portal account required</p>
        <h1 className="mt-2 text-3xl font-extrabold text-emerald-950 sm:text-4xl">Ask RESA</h1>
        <p className="mt-4 text-base leading-7 text-slate-700">
          Get general guidance about RESA, admissions, payment safety and using the school portal.
          You can also contact the school Customer Care team without signing in or creating a portal account.
        </p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <article className="rounded-2xl bg-emerald-50 p-5">
            <Bot className="text-emerald-900" size={22} />
            <h2 className="mt-3 font-bold text-emerald-950">Ask the RESA guide</h2>
            <p className="mt-2 text-sm leading-6 text-slate-700">Get approved public information and basic portal guidance from the local help service.</p>
          </article>
          <article className="rounded-2xl bg-slate-50 p-5">
            <MessageCircle className="text-emerald-900" size={22} />
            <h2 className="mt-3 font-bold text-slate-950">Chat with Customer Care</h2>
            <p className="mt-2 text-sm leading-6 text-slate-700">Send an enquiry to the school team and return to the same conversation later on this device.</p>
          </article>
        </div>
        <div className="mt-6 flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
          <ShieldCheck className="mt-0.5 shrink-0" size={20} />
          <p>Never share passwords, one-time codes, card PINs or private learner records in a public chat. Ask RESA cannot approve admissions, confirm payments or change student records.</p>
        </div>
        <p className="mt-6 text-sm text-slate-600">The Ask RESA chat panel opens automatically when the school has enabled the service. If it is not visible, please use the school's official contact page.</p>
        <Link href="/contact" className="mt-4 inline-flex rounded-lg bg-emerald-950 px-5 py-3 text-sm font-bold text-white">Visit RESA Contact</Link>
      </section>
    </main>
    </PublicLayout>
  );
}
