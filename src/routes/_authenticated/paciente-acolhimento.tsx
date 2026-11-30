import { useEffect, useState } from "react";
import { Heart, Wind, NotebookPen, Sparkles, CheckCircle2, Clock, Plus, Trash2 } from "lucide-react";

type Note = { id: string; text: string; tag: string; createdAt: string };
type Insight = { id: string; text: string; createdAt: string };

const NOTE_KEY = "clina-patient-backpack-v1";
const INSIGHT_KEY = "clina-patient-insights-v1";

const breathingSteps = [
  { title: "Inspire", instruction: "Inspire pelo nariz, com calma.", seconds: 4 },
  { title: "Segure", instruction: "Mantenha o ar sem forçar.", seconds: 4 },
  { title: "Expire", instruction: "Solte o ar lentamente.", seconds: 4 },
];

export default function PatientWelcomingPortal() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [insights, setInsights] = useState<Insight[]>([]);
  const [noteText, setNoteText] = useState("");
  const [noteTag, setNoteTag] = useState("Geral");
  const [insightText, setInsightText] = useState("");
  const [breathing, setBreathing] = useState(false);
  const [phase, setPhase] = useState(0);
  const [checklist, setChecklist] = useState([false, false, false]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      setNotes(JSON.parse(localStorage.getItem(NOTE_KEY) || "[]"));
      setInsights(JSON.parse(localStorage.getItem(INSIGHT_KEY) || "[]"));
    } catch {
      setNotes([]);
      setInsights([]);
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    localStorage.setItem(NOTE_KEY, JSON.stringify(notes));
    localStorage.setItem(INSIGHT_KEY, JSON.stringify(insights));
  }, [loaded, notes, insights]);

  useEffect(() => {
    if (!breathing) return;
    const timer = window.setTimeout(() => setPhase((p) => (p + 1) % breathingSteps.length), 4000);
    return () => window.clearTimeout(timer);
  }, [breathing, phase]);

  const addNote = () => {
    const text = noteText.trim();
    if (!text) return;
    setNotes((old) => [{ id: crypto.randomUUID(), text, tag: noteTag, createdAt: new Date().toISOString() }, ...old]);
    setNoteText("");
  };
  const addInsight = () => {
    const text = insightText.trim();
    if (!text) return;
    setInsights((old) => [{ id: crypto.randomUUID(), text, createdAt: new Date().toISOString() }, ...old]);
    setInsightText("");
  };
  const removeNote = (id: string) => setNotes((old) => old.filter((n) => n.id !== id));
  const removeInsight = (id: string) => setInsights((old) => old.filter((i) => i.id !== id));
  const fmt = (iso: string) => new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

  return (
    <main className="min-h-screen bg-gradient-to-br from-violet-50 via-white to-emerald-50 px-4 py-8 text-slate-800">
      <div className="mx-auto max-w-5xl space-y-8">
        <header className="rounded-3xl bg-white/90 p-6 shadow-sm ring-1 ring-violet-100 sm:p-8">
          <div className="flex items-center gap-2 text-violet-600"><Heart size={20} /><span className="text-sm font-semibold">CLINA · cuidado com você</span></div>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Um espaço para chegar como você está.</h1>
          <p className="mt-3 max-w-2xl text-slate-600">Não precisa organizar tudo agora. Este espaço é seu para respirar, registrar o que importa e se preparar para o encontro.</p>
        </header>

        <section className="grid gap-5 md:grid-cols-2">
          <article className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-violet-100">
            <div className="flex items-center gap-2 text-violet-700"><NotebookPen size={20}/><h2 className="text-xl font-semibold">Mochila da sessão</h2></div>
            <p className="mt-2 text-sm text-slate-500">Anote algo que gostaria de conversar. Você pode escrever só uma palavra.</p>
            <div className="mt-4 flex gap-2">
              <select value={noteTag} onChange={(e) => setNoteTag(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm">
                {["Geral","Emoção","Pensamento","Gatilho","Conquista"].map((tag) => <option key={tag}>{tag}</option>)}
              </select>
            </div>
            <textarea value={noteText} onChange={(e) => setNoteText(e.target.value)} placeholder="O que ficou na sua cabeça ou no coração esta semana?" className="mt-3 min-h-28 w-full resize-y rounded-2xl border border-slate-200 p-3 outline-none focus:ring-2 focus:ring-violet-300"/>
            <button onClick={addNote} disabled={!noteText.trim()} className="mt-3 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-40"><Plus size={16}/> Guardar anotação</button>
            <div className="mt-5 space-y-3">
              {notes.length === 0 && <p className="rounded-xl bg-violet-50 p-3 text-sm text-violet-700">Sua mochila está vazia por enquanto. Quando quiser, pode adicionar algo aqui.</p>}
              {notes.map((n) => <div key={n.id} className="rounded-2xl bg-violet-50 p-3"><div className="flex items-center justify-between gap-2"><span className="text-xs font-semibold text-violet-700">{n.tag} · {fmt(n.createdAt)}</span><button onClick={() => removeNote(n.id)} aria-label="Excluir anotação" className="text-slate-400 hover:text-rose-600"><Trash2 size={15}/></button></div><p className="mt-1 whitespace-pre-wrap text-sm">{n.text}</p></div>)}
            </div>
          </article>

          <article className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-emerald-100">
            <div className="flex items-center gap-2 text-emerald-700"><Wind size={20}/><h2 className="text-xl font-semibold">Pausa antes da consulta</h2></div>
            <p className="mt-2 text-sm text-slate-500">Se fizer sentido para você, reserve um instante para desacelerar. Não force a respiração; se ficar desconfortável, pare e respire normalmente.</p>
            <div className="mt-5 rounded-3xl bg-gradient-to-br from-emerald-50 to-teal-50 p-6 text-center">
              <div className="mx-auto flex h-36 w-36 items-center justify-center rounded-full border-4 border-emerald-200 bg-white/80 shadow-inner">
                <div><p className="text-sm font-medium text-emerald-700">{breathing ? breathingSteps[phase].title : "No seu ritmo"}</p><p className="mt-1 text-4xl font-semibold text-emerald-800">{breathing ? "4" : "♡"}</p></div>
              </div>
              <p className="mt-4 font-medium">{breathing ? breathingSteps[phase].instruction : "Pronto para uma pausa gentil?"}</p>
              <button onClick={() => { setBreathing((b) => !b); setPhase(0); }} className="mt-4 rounded-xl bg-emerald-600 px-5 py-2.5 font-medium text-white">{breathing ? "Encerrar exercício" : "Iniciar respiração 4–4–4"}</button>
            </div>
            <div className="mt-5 space-y-3">
              <h3 className="font-semibold">Checklist de acolhimento</h3>
              {["Estou em um lugar onde me sinto minimamente confortável.","Tenho água por perto, se desejar.","Posso chegar à sessão sem precisar ter tudo resolvido."].map((label,i)=><label key={label} className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-100 p-3 text-sm"><input type="checkbox" checked={checklist[i]} onChange={(e)=>setChecklist((old)=>old.map((v,j)=>j===i?e.target.checked:v))} className="mt-0.5 accent-emerald-600"/><span className={checklist[i]?"text-slate-400 line-through":"text-slate-700"}>{label}</span></label>)}
              <p className="text-xs text-slate-400">{checklist.filter(Boolean).length} de 3 concluídos</p>
            </div>
          </article>
        </section>

        <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-amber-100 sm:p-8">
          <div className="flex items-center gap-2 text-amber-700"><Sparkles size={20}/><h2 className="text-xl font-semibold">Meus Insights</h2></div>
          <p className="mt-2 text-sm text-slate-500">Se quiser, guarde uma frase, descoberta ou intenção que ficou da sessão.</p>
          <textarea value={insightText} onChange={(e)=>setInsightText(e.target.value)} placeholder="Hoje eu percebi que..." className="mt-4 min-h-24 w-full rounded-2xl border border-slate-200 p-3 outline-none focus:ring-2 focus:ring-amber-300"/>
          <button onClick={addInsight} disabled={!insightText.trim()} className="mt-3 inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-40"><Sparkles size={16}/> Guardar insight</button>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {insights.length === 0 && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-700">Seu mural começa quando você quiser guardar uma reflexão.</p>}
            {insights.map((i)=><div key={i.id} className="rounded-2xl bg-amber-50 p-4"><div className="flex items-center justify-between gap-2 text-xs text-amber-700"><span className="flex items-center gap-1"><Clock size={14}/>{fmt(i.createdAt)}</span><button onClick={()=>removeInsight(i.id)} aria-label="Excluir insight" className="text-slate-400 hover:text-rose-600"><Trash2 size={15}/></button></div><p className="mt-2 whitespace-pre-wrap text-sm">{i.text}</p></div>)}
          </div>
        </section>
        <footer className="pb-6 text-center text-xs text-slate-400">CLINA · Este espaço não substitui atendimento profissional. Em uma emergência, procure o serviço de urgência local.</footer>
      </div>
    </main>
  );
}
