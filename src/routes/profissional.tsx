import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CalendarDays, FileLock2, Wallet, RefreshCw, CalendarPlus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PortalLayout, Panel, Stat } from "@/components/clina/PortalLayout";
import { RequireAuth } from "@/components/clina/RequireAuth";
import { useAuth } from "@/components/clina/AuthProvider";
import { listMyAppointments, listMyClinicalRecords, saveClinicalRecord, listMyTransactions, listAvailableSlots, createAvailabilitySlot, deleteAvailabilitySlot } from "@/lib/clina-data";
import type { ClinaAppointment, ClinaClinicalRecord, ClinaTransaction, ClinaSlot } from "@/lib/clina-types";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/profissional")({
  head: () => ({ meta: [{ title: "Portal profissional — CLINA" }] }),
  component: Professional,
});

function Professional() {
  const { user } = useAuth();
  const [tab, setTab] = useState("agenda");
  const [appointments, setAppointments] = useState<ClinaAppointment[]>([]);
  const [records, setRecords] = useState<ClinaClinicalRecord[]>([]);
  const [transactions, setTransactions] = useState<ClinaTransaction[]>([]);
  const [slots, setSlots] = useState<ClinaSlot[]>([]);
  const [selected, setSelected] = useState<ClinaAppointment | null>(null);
  const [draft, setDraft] = useState("");
  const [slotDate, setSlotDate] = useState("");
  const [slotTime, setSlotTime] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingRecord, setSavingRecord] = useState(false);
  const [savingSlot, setSavingSlot] = useState(false);

  async function loadData(uid: string) {
    const [a, t, s] = await Promise.all([
      listMyAppointments(uid, "professional"),
      listMyTransactions(uid),
      listAvailableSlots(uid),
    ]);
    setAppointments(a);
    setTransactions(t);
    setSlots(s);
  }

  useEffect(() => {
    if (!user) return;
    let active = true;
    const reloadAppointments = () => {
      void listMyAppointments(user.id, "professional")
        .then((data) => { if (active) setAppointments(data); })
        .catch((error) => toast.error(error instanceof Error ? error.message : "Falha ao sincronizar agenda."));
    };
    const channel = supabase?.channel("professional-appointments-" + user.id)
      .on("postgres_changes", { event: "*", schema: "public", table: "appointments", filter: "professional_id=eq." + user.id }, reloadAppointments)
      .subscribe();
    void loadData(user.id).catch((error) => toast.error(error instanceof Error ? error.message : "Falha ao carregar portal."))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; if (channel) supabase?.removeChannel(channel); };
  }, [user]);

  async function refresh() {
    if (!user || loading) return;
    setLoading(true);
    try { await loadData(user.id); toast.success("Agenda e disponibilidade atualizadas."); }
    catch (error) { toast.error(error instanceof Error ? error.message : "Falha ao atualizar."); }
    finally { setLoading(false); }
  }

  async function addSlot() {
    if (!user || savingSlot) return;
    if (!slotDate || !slotTime) { toast.error("Informe data e horário."); return; }
    const start = new Date(slotDate + "T" + slotTime + ":00");
    if (!Number.isFinite(start.getTime()) || start.getTime() <= Date.now()) { toast.error("Escolha um horário futuro válido."); return; }
    const end = new Date(start.getTime() + 50 * 60 * 1000);
    setSavingSlot(true);
    try {
      await createAvailabilitySlot({ professional_id: user.id, starts_at: start.toISOString(), ends_at: end.toISOString() });
      setSlotDate(""); setSlotTime("");
      setSlots(await listAvailableSlots(user.id));
      toast.success("Horário disponibilizado.");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Não foi possível adicionar horário."); }
    finally { setSavingSlot(false); }
  }

  async function removeSlot(id: string) {
    if (!user) return;
    try { await deleteAvailabilitySlot(id, user.id); setSlots((old) => old.filter((slot) => slot.id !== id)); toast.success("Horário removido."); }
    catch (error) { toast.error(error instanceof Error ? error.message : "Não foi possível remover horário."); }
  }

  async function openRecord(appointment: ClinaAppointment) {
    if (!user) return;
    setSelected(appointment);
    setDraft("");
    try { setRecords(await listMyClinicalRecords(user.id, appointment.id)); }
    catch (error) { setRecords([]); toast.error(error instanceof Error ? error.message : "Acesso ao prontuário negado."); }
  }

  async function saveRecord() {
    if (!user || !selected || savingRecord || !draft.trim()) return;
    if (draft.trim().length > 4000) { toast.error("A evolução deve ter no máximo 4.000 caracteres."); return; }
    setSavingRecord(true);
    try {
      await saveClinicalRecord({ appointment_id: selected.id, patient_id: selected.patient_id, professional_id: user.id, record_type: "note", title: "Evolução de sessão", content: draft.trim() });
      setDraft("");
      setRecords(await listMyClinicalRecords(user.id, selected.id));
      toast.success("Evolução registrada no prontuário.");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Não foi possível salvar."); }
    finally { setSavingRecord(false); }
  }

  const nav = [{ key: "agenda", label: "Agenda", icon: CalendarDays }, { key: "pront", label: "Prontuário", icon: FileLock2 }, { key: "fin", label: "Extrato financeiro", icon: Wallet }];

  return <RequireAuth allowedRoles={["professional"]}>
    <PortalLayout title={nav.find((item) => item.key === tab)?.label ?? "Portal"} role="Profissional" nav={nav} active={tab} onChange={setTab}>
      {tab === "agenda" ? <div className="space-y-5">
        <div className="grid gap-4 md:grid-cols-2"><Stat label="Consultas" value={String(appointments.length)} /><Stat label="Próximas consultas" value={String(appointments.filter((a) => new Date(a.starts_at) > new Date() && a.status !== "cancelled").length)} /></div>
        <Panel title="Agenda" action={<Button size="sm" variant="outline" disabled={loading} onClick={() => void refresh()}><RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />Atualizar</Button>}>
          {loading ? "Carregando…" : appointments.length ? appointments.map((a) => <div key={a.id} className="flex flex-wrap items-center justify-between gap-3 border-b py-4 last:border-0"><div><p className="font-semibold">{new Date(a.starts_at).toLocaleString("pt-BR", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Sao_Paulo" })}</p><p className="text-xs text-muted-foreground">Consulta {a.id.slice(0, 8)} · {a.status}</p></div>{a.status !== "cancelled" && <Button size="sm" variant="outline" onClick={() => { void openRecord(a); setTab("pront"); }}>Abrir prontuário</Button>}</div>) : <p className="text-sm text-muted-foreground">Nenhum agendamento vinculado à sua conta.</p>}
        </Panel>
        <Panel title="Disponibilidade para agendamento">
          <p className="mb-3 text-sm text-muted-foreground">Cadastre horários de 50 minutos. Horários livres aparecem no perfil público.</p>
          <div className="flex flex-wrap items-end gap-3"><label className="grid gap-1 text-sm">Data<input type="date" min={new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" })} value={slotDate} onChange={(e) => setSlotDate(e.target.value)} className="rounded-lg border bg-background px-3 py-2" /></label><label className="grid gap-1 text-sm">Hora<input type="time" value={slotTime} onChange={(e) => setSlotTime(e.target.value)} className="rounded-lg border bg-background px-3 py-2" /></label><Button disabled={savingSlot || loading} onClick={() => void addSlot()}><CalendarPlus className="mr-2 h-4 w-4" />{savingSlot ? "Salvando…" : "Adicionar horário"}</Button></div>
          <div className="mt-4 space-y-2">{slots.filter((slot) => slot.is_available && new Date(slot.starts_at) > new Date()).length ? slots.filter((slot) => slot.is_available && new Date(slot.starts_at) > new Date()).map((slot) => <div key={slot.id} className="flex items-center justify-between rounded-lg border p-3"><span className="text-sm">{new Date(slot.starts_at).toLocaleString("pt-BR", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Sao_Paulo" })} · 50 min</span><Button size="sm" variant="ghost" onClick={() => void removeSlot(slot.id)} aria-label="Remover horário"><Trash2 className="h-4 w-4" /></Button></div>) : <p className="text-sm text-muted-foreground">Nenhum horário futuro aberto.</p>}</div>
        </Panel>
      </div> : tab === "pront" ? <Panel title="Prontuário eletrônico — acesso restrito ao profissional titular">
        <p className="mb-4 text-xs text-muted-foreground">Selecione uma consulta da sua agenda. Pacientes e administradores não têm acesso às anotações clínicas.</p>
        {!selected ? <p className="text-sm text-muted-foreground">Abra um prontuário pela agenda.</p> : <><p className="mb-3 text-sm">Consulta {selected.id.slice(0, 8)} · {new Date(selected.starts_at).toLocaleDateString("pt-BR")}</p><Textarea rows={5} maxLength={4000} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Evolução clínica da sessão…" /><p className="mt-1 text-right text-xs text-muted-foreground">{draft.length}/4000 caracteres</p><Button className="mt-3" disabled={!draft.trim() || savingRecord} onClick={() => void saveRecord()}>{savingRecord ? "Salvando…" : "Salvar evolução"}</Button><div className="mt-5 space-y-3">{records.map((record) => <div key={record.id} className="rounded-xl border p-3"><p className="text-xs text-muted-foreground">{new Date(record.created_at).toLocaleString("pt-BR")}</p><p className="whitespace-pre-wrap text-sm">{record.content}</p></div>)}</div></>}
      </Panel> : <Panel title="Transações e repasses">{transactions.length ? transactions.map((t) => <div key={t.id} className="flex justify-between border-b py-3 text-sm"><span>{new Date(t.created_at).toLocaleDateString("pt-BR")} · {t.payout_status}</span><b>R$ {(t.professional_payout_cents / 100).toFixed(2)}</b></div>) : <p className="text-sm text-muted-foreground">Nenhuma transação registrada. Pagamentos ainda não foram integrados.</p>}</Panel>}
    </PortalLayout>
  </RequireAuth>;
}
