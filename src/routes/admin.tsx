import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BadgeCheck, RefreshCw, Users } from "lucide-react";
import { toast } from "sonner";
import { PortalLayout, Panel, Stat } from "@/components/clina/PortalLayout";
import { RequireAuth } from "@/components/clina/RequireAuth";
import { listPendingProfessionals, reviewProfessional } from "@/lib/clina-data";
import type { PendingProfessional } from "@/lib/clina-types";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "Super Painel — CLINA" }] }),
  component: Admin,
});

function Admin() {
  const [tab, setTab] = useState("valid");
  const [queue, setQueue] = useState<PendingProfessional[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function reload() {
    setLoading(true);
    try {
      setQueue(await listPendingProfessionals());
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Falha ao carregar fila de validação.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void reload();
  }, []);

  async function decide(id: string, approved: boolean) {
    if (busyId) return;
    setBusyId(id);
    try {
      await reviewProfessional(id, approved, approved ? undefined : "Documentação não validada. Entre em contato para regularização.");
      toast.success(approved ? "Profissional aprovado." : "Cadastro recusado.");
      await reload();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível atualizar o cadastro.");
    } finally {
      setBusyId(null);
    }
  }

  const nav = [
    { key: "valid", label: "Validação CRP/CRM", icon: BadgeCheck },
    { key: "users", label: "Fila de cadastros", icon: Users },
  ];

  return (
    <RequireAuth allowedRoles={["admin"]}>
      <PortalLayout title="Super Painel" role="Administração CLINA" nav={nav} active={tab} onChange={setTab}>
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="grid flex-1 gap-4 sm:grid-cols-2">
              <Stat label="Cadastros pendentes" value={String(queue.length)} />
              <Stat label="Acesso a prontuários" value="Bloqueado" />
            </div>
            <Button variant="outline" onClick={() => void reload()} disabled={loading || !!busyId}>
              <RefreshCw className={loading ? "mr-2 h-4 w-4 animate-spin" : "mr-2 h-4 w-4"} />
              Atualizar fila
            </Button>
          </div>

          <Panel title="Validação profissional">
            {loading ? (
              <p className="py-4 text-sm text-muted-foreground">Carregando fila…</p>
            ) : queue.length ? (
              <div className="divide-y">
                {queue.map((professional) => (
                  <article key={professional.user_id} className="space-y-3 py-5 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="min-w-0 space-y-1">
                        <p className="font-semibold">{professional.public_name}</p>
                        <p className="text-sm text-muted-foreground">
                          {professional.category} · {professional.registration_type} {professional.registration_number}
                        </p>
                        <p className="text-sm text-muted-foreground">UF do registro: {professional.registration_state || "Não informada"}</p>
                        <p className="text-xs text-muted-foreground">Cadastro: {new Date(professional.created_at).toLocaleDateString("pt-BR")}</p>
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" disabled={!!busyId || loading} onClick={() => void decide(professional.user_id, true)}>
                          {busyId === professional.user_id ? "Processando…" : "Aprovar"}
                        </Button>
                        <Button size="sm" variant="destructive" disabled={!!busyId || loading} onClick={() => void decide(professional.user_id, false)}>
                          Reprovar
                        </Button>
                      </div>
                    </div>
                    {professional.specialties?.length > 0 && (
                      <p className="text-sm"><span className="font-medium">Especialidades: </span>{professional.specialties.join(", ")}</p>
                    )}
                    {professional.biography && (
                      <p className="whitespace-pre-wrap text-sm text-muted-foreground">{professional.biography}</p>
                    )}
                  </article>
                ))}
              </div>
            ) : (
              <p className="py-4 text-sm text-muted-foreground">Não há cadastros pendentes para validação.</p>
            )}
          </Panel>
          <p className="text-xs text-muted-foreground">
            Este painel não possui consultas nem permissões para acessar prontuários ou diário emocional. Métricas financeiras e auditoria só serão exibidas quando houver dados reais e serviços administrativos específicos.
          </p>
        </div>
      </PortalLayout>
    </RequireAuth>
  );
}
