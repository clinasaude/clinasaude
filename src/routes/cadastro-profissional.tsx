import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useAuth } from "@/components/clina/AuthProvider";
import { supabase } from "@/lib/supabase";
import { Logo } from "@/components/clina/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/cadastro-profissional")({
  head: () => ({ meta: [{ title: "Cadastro profissional — CLINA" }, { name: "description", content: "Solicite sua validação profissional na CLINA." }] }),
  component: ProfessionalApplication,
});

function ProfessionalApplication() {
  const { user, profile, loading, configured } = useAuth();
  const navigate = useNavigate();
  const [publicName, setPublicName] = useState("");
  const [category, setCategory] = useState("Psicologia");
  const [registrationType, setRegistrationType] = useState("CRP");
  const [registrationNumber, setRegistrationNumber] = useState("");
  const [registrationState, setRegistrationState] = useState("");
  const [price, setPrice] = useState("");
  const [biography, setBiography] = useState("");
  const [specialties, setSpecialties] = useState("");
  const [busy, setBusy] = useState(false);
  const [existingStatus, setExistingStatus] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) void navigate({ to: "/entrar" });
  }, [loading, user, navigate]);

  useEffect(() => {
    if (!user || !supabase) return;
    let active = true;
    void supabase.from("professional_profiles").select("public_name,category,registration_type,registration_number,registration_state,session_price_cents,biography,specialties,status").eq("user_id", user.id).maybeSingle().then(({ data, error }) => {
      if (error) { toast.error(error.message); return; }
      if (!active || !data) return;
      setExistingStatus(data.status);
      setPublicName(data.public_name ?? "");
      setCategory(data.category ?? "Psicologia");
      setRegistrationType(data.registration_type ?? "CRP");
      setRegistrationNumber(data.registration_number ?? "");
      setRegistrationState(data.registration_state?.trim() ?? "");
      setPrice(data.session_price_cents ? String(data.session_price_cents / 100) : "");
      setBiography(data.biography ?? "");
      setSpecialties((data.specialties ?? []).join(", "));
    });
    return () => { active = false; };
  }, [user]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !user || profile?.role !== "patient") {
      toast.error("Entre com uma conta de paciente para solicitar validação profissional.");
      return;
    }
    const cents = Math.round(Number(price.replace(",", ".")) * 100);
    if (!Number.isFinite(cents) || cents < 100) {
      toast.error("Informe um valor de sessão válido (mínimo R$ 1,00).");
      return;
    }
    setBusy(true);
    try {
      const payload = {
        status: "pending" as const,
        public_name: publicName.trim(),
        category,
        registration_type: registrationType,
        registration_number: registrationNumber.trim(),
        registration_state: registrationState.trim().toUpperCase(),
        session_price_cents: cents,
        biography: biography.trim() || null,
        specialties: specialties.split(",").map((item) => item.trim()).filter(Boolean).slice(0, 20),
        updated_at: new Date().toISOString(),
      };
      const { data: current, error: readError } = await supabase.from("professional_profiles").select("status").eq("user_id", user.id).maybeSingle();
      if (readError) throw readError;
      if (current) {
        if (current.status === "approved") throw new Error("Seu cadastro já foi aprovado. Acesse o portal profissional.");
        const { error } = await supabase.from("professional_profiles").update(payload).eq("user_id", user.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("professional_profiles").insert({ ...payload, user_id: user.id });
        if (error) throw error;
      }
      setExistingStatus("pending");
      toast.success("Solicitação enviada. A equipe CLINA fará a validação do seu registro.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível enviar seu cadastro.");
    } finally {
      setBusy(false);
    }
  }

  if (loading || (user && !profile)) return <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">Verificando sua conta…</div>;
  if (!configured || !user) return null;
  if (profile?.role === "professional") return <div className="mx-auto max-w-xl px-6 py-20 text-center"><h1 className="text-2xl font-semibold">Cadastro aprovado</h1><p className="mt-3 text-muted-foreground">Sua conta já possui acesso ao portal profissional.</p><Button className="mt-6" onClick={() => void navigate({ to: "/profissional" })}>Acessar portal</Button></div>;
  if (profile?.role === "admin") return <div className="mx-auto max-w-xl px-6 py-20 text-center"><h1 className="text-2xl font-semibold">Conta administrativa</h1><Button className="mt-6" onClick={() => void navigate({ to: "/admin" })}>Acessar administração</Button></div>;

  return (
    <main className="min-h-screen bg-background px-5 py-10">
      <div className="mx-auto max-w-2xl">
        <Link to="/" className="mb-8 inline-flex items-center gap-2 text-sm text-muted-foreground"><ArrowLeft className="h-4 w-4" /> Voltar ao site</Link>
        <div className="mb-8 flex justify-center"><Logo className="h-12" /></div>
        <section className="rounded-3xl border border-border bg-card p-6 shadow-soft sm:p-9">
          <h1 className="text-3xl text-primary">Seja um profissional CLINA</h1>
          <p className="mt-2 text-sm text-muted-foreground">Envie seus dados profissionais para análise. Seu perfil só ficará visível no marketplace após aprovação administrativa.</p>
          {existingStatus === "pending" && <p className="mt-5 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">Seu cadastro está em análise. Você pode atualizar os dados enquanto aguarda.</p>}
          {existingStatus === "rejected" && <p className="mt-5 rounded-xl border border-border bg-muted p-3 text-sm">Seu cadastro precisa de ajustes. Atualize as informações e envie novamente para análise.</p>}
          <form onSubmit={submit} className="mt-7 space-y-4">
            <div><label className="mb-1 block text-sm font-medium">Nome profissional</label><Input required minLength={3} maxLength={120} value={publicName} onChange={(e) => setPublicName(e.target.value)} /></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className="mb-1 block text-sm font-medium">Categoria</label><select className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={category} onChange={(e) => { setCategory(e.target.value); setRegistrationType(e.target.value === "Psiquiatria" ? "CRM" : "CRP"); }}><option value="Psicologia">Psicologia</option><option value="Psicanálise">Psicanálise</option><option value="Psiquiatria">Psiquiatria</option></select></div>
              <div><label className="mb-1 block text-sm font-medium">Conselho / registro</label><select className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={registrationType} onChange={(e) => setRegistrationType(e.target.value)}><option>CRP</option><option>CRM</option><option>Outro</option></select></div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className="mb-1 block text-sm font-medium">Número do registro</label><Input required maxLength={40} value={registrationNumber} onChange={(e) => setRegistrationNumber(e.target.value)} /></div>
              <div><label className="mb-1 block text-sm font-medium">UF do registro</label><Input required minLength={2} maxLength={2} value={registrationState} onChange={(e) => setRegistrationState(e.target.value.toUpperCase())} placeholder="SP" /></div>
            </div>
            <div><label className="mb-1 block text-sm font-medium">Valor da sessão (R$)</label><Input required inputMode="decimal" type="number" min="1" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="150,00" /></div>
            <div><label className="mb-1 block text-sm font-medium">Especialidades (separadas por vírgula)</label><Input maxLength={500} value={specialties} onChange={(e) => setSpecialties(e.target.value)} placeholder="Ansiedade, relacionamentos, luto…" /></div>
            <div><label className="mb-1 block text-sm font-medium">Biografia profissional</label><Textarea maxLength={3000} rows={5} value={biography} onChange={(e) => setBiography(e.target.value)} placeholder="Conte sobre sua formação, experiência e abordagem de atendimento." /></div>
            <Button type="submit" disabled={busy} className="w-full rounded-full">{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{existingStatus ? "Atualizar cadastro para análise" : "Enviar para validação"}</Button>
          </form>
          <p className="mt-5 text-xs text-muted-foreground">A CLINA poderá solicitar comprovação documental. Não envie dados de pacientes neste formulário.</p>
        </section>
      </div>
    </main>
  );
}
