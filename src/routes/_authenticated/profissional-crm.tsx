import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarDays, FileLock2, RefreshCw, Search, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/clina/AuthProvider";
import { RequireAuth } from "@/components/clina/RequireAuth";
import { listMyAppointments, listMyClinicalRecords, saveClinicalRecord } from "@/lib/clina-data";
import type { ClinaAppointment, ClinaClinicalRecord } from "@/lib/clina-types";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authenticated/profissional-crm")({
  head: () => ({ meta: [{ title: "CRM clínico — CLINA" }] }),
  component: ProfessionalCRM,
});

function ProfessionalCRM() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState<ClinaAppointment[]>([]);
  const [selected, setSelected] = useState<ClinaAppointment | null>(null);
  const [records, setRecords] = useState<ClinaClinicalRecord[]>([]);
  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  async function loadAppointments() {
    if (!user) return;
    setLoading(true);
    try {
      const data = await listMyAppointments(user.id, "professional");
      setAppointments(data);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível carregar os pacientes.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void loadAppointments(); }, [user]);

  async function selectAppointment(appointment: ClinaAppointment) {
    setSelected(appointment);
    setDraft("");
    try {
      const data = await listMyClinicalRecords(user!.id, appointment.id);
      setRecords(data);
    } catch (error) {
      setRecords([]);
      toast.error(error instanceof Error ? error.message : "Acesso ao prontuário negado.");
    }
  }

  async function saveNote() {
    if (!user || !selected || !draft.trim() || saving) return;
    if (draft.trim().length > 4000) {
      toast.error("A evolução deve ter no máximo 4.000 caracteres.");
      return;
    }
    setSaving(true);
    try {
      await saveClinicalRecord({
        appointment_id: selected.id,
        patient_id: selected.patient_id,
        professional_id: user.id,
        record_type: "note",
        title: "Evolução de sessão",
        content: draft.trim(),
      });
      setDraft("");
      const updated = await listMyClinicalRecords(user.id, selected.id);
      setRecords(updated);
      toast.success("Evolução salva no prontuário seguro.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Falha ao salvar evolução.");
    } finally {
      setSaving(false);
    }
  }

  const filtered = useMemo(() => appointments.filter((appointment) => {
    const term = search.trim().toLowerCase();
    return !term || appointment.id.toLowerCase().includes(term) || appointment.patient_id.toLowerCase().includes(term);
  }), [appointments, search]);

  return <RequireAuth allowedRoles={["professional"]}>
    <main className="min-h-screen bg-slate-50 px-4 py-6 text-slate-800 md:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="rounded-3xl bg-gradient-to-r from-violet-800 to-indigo-700 p-6 text-white shadow-sm md:p-8">
          <p className="text-sm text-violet-100">CLINA · Área do profissional</p>
          <h1 className="mt-2 text-3xl font-semibold">CRM clínico</h1>
          <p className="mt-2 max-w-2xl text-violet-100">Acompanhamento dos pacientes vinculados às suas consultas e registros clínicos com acesso restrito.</p>
          <div className="mt-4 flex items-center gap-2 text-sm text-violet-100"><ShieldCheck size={17}/> Prontuários protegidos por autenticação e políticas do banco de dados.</div>
        </header>

        <div className="grid gap-5 lg:grid-cols-[minmax(280px,0.85fr)_minmax(0,1.4fr)]">
          <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-semibold">Consultas e pacientes</h2>
              <Button size="sm" variant="outline" onClick={() => void loadAppointments()} disabled={loading} aria-label="Atualizar consultas"><RefreshCw className={loading ? "animate-spin" : ""} size={16}/></Button>
            </div>
            <div className="relative mt-4">
              <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400"/>
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filtrar por ID de consulta/paciente" className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-violet-300"/>
            </div>
            {loading ? <p className="py-8 text-center text-sm text-slate-500">Carregando consultas…</p> : filtered.length === 0 ? <p className="py-8 text-center text-sm text-slate-500">Nenhuma consulta vinculada encontrada.</p> : <div className="mt-4 max-h-[65vh] space-y-2 overflow-y-auto">{filtered.map((appointment) => <button key={appointment.id} onClick={() => void selectAppointment(appointment)} className={`w-full rounded-xl border p-3 text-left transition hover:border-violet-300 hover:bg-violet-50 ${selected?.id === appointment.id ? "border-violet-400 bg-violet-50 ring-1 ring-violet-200" : "border-slate-200"}`}><span className="flex items-center gap-2 text-xs text-slate-500"><CalendarDays size={14}/>{new Date(appointment.starts_at).toLocaleString("pt-BR",{dateStyle:"medium",timeStyle:"short",timeZone:"America/Sao_Paulo"})}</span><p className="mt-1 font-medium">Paciente · {appointment.patient_id.slice(0,8)}</p><p className="mt-1 text-xs text-slate-500">Consulta {appointment.id.slice(0,8)} · {appointment.status}</p></button>)}</div>}
          </section>

          <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <h2 className="flex items-center gap-2 font-semibold"><FileLock2 size={18} className="text-violet-700"/> Prontuário da consulta</h2>
            {!selected ? <div className="mt-6 rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">Selecione uma consulta na lista para consultar e registrar evoluções.</div> : <>
              <div className="mt-4 rounded-xl bg-slate-50 p-3 text-sm"><p className="font-medium">Paciente · {selected.patient_id}</p><p className="mt-1 text-slate-500">Consulta {selected.id} · {new Date(selected.starts_at).toLocaleString("pt-BR",{dateStyle:"medium",timeStyle:"short",timeZone:"America/Sao_Paulo"})}</p></div>
              <label className="mt-4 block text-sm font-medium" htmlFor="clinical-note">Nova evolução clínica</label>
              <Textarea id="clinical-note" rows={5} maxLength={4000} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Registre a evolução desta sessão (até 4.000 caracteres)..." className="mt-2"/>
              <p className="mt-1 text-right text-xs text-slate-400">{draft.length}/4000</p>
              <Button className="mt-2" disabled={!draft.trim() || saving} onClick={() => void saveNote()}>{saving ? "Salvando…" : "Salvar evolução"}</Button>
              <div className="mt-6 space-y-3"><h3 className="font-medium">Histórico clínico desta consulta</h3>{records.length === 0 ? <p className="text-sm text-slate-500">Nenhum registro anterior nesta consulta.</p> : records.map((record) => <article key={record.id} className="rounded-xl border border-slate-200 p-4"><p className="text-xs text-slate-500">{new Date(record.created_at).toLocaleString("pt-BR")}</p><p className="mt-2 whitespace-pre-wrap text-sm">{record.content}</p></article>)}</div>
            </>}
          </section>
        </div>
        <Link to="/profissional" className="inline-flex text-sm font-medium text-violet-700 underline">Voltar ao portal profissional</Link>
        <p className="text-xs text-slate-500">Dados clínicos sensíveis: utilize este espaço somente para registros necessários ao atendimento e mantenha a confidencialidade.</p>
      </div>
    </main>
  </RequireAuth>;
}
