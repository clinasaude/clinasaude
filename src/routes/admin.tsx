import {createFileRoute} from "@tanstack/react-router";
import {useEffect,useState} from "react";
import {BadgeCheck,Users,RefreshCw,Search} from "lucide-react";
import {toast} from "sonner";
import {PortalLayout,Panel,Stat} from "@/components/clina/PortalLayout";
import {RequireAuth} from "@/components/clina/RequireAuth";
import {listPendingProfessionals,reviewProfessional} from "@/lib/clina-data";
import type {PendingProfessional} from "@/lib/clina-types";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";

export const Route=createFileRoute("/admin")({
  head:()=>({meta:[{title:"Super Painel — CLINA"}]}),
  component:Admin
});

function normalizeSearch(value:string){
  return value.normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").trim().toLowerCase();
}

function Admin(){
  const [tab,setTab]=useState("valid");
  const [queue,setQueue]=useState<PendingProfessional[]>([]);
  const [loading,setLoading]=useState(true);
  const [search,setSearch]=useState("");
  const [pendingReviewId,setPendingReviewId]=useState<string|null>(null);

  async function reload(){
    setLoading(true);
    try{
      setQueue(await listPendingProfessionals());
    }catch(e){
      toast.error(e instanceof Error?e.message:"Falha ao carregar fila de validação.");
    }finally{
      setLoading(false);
    }
  }

  useEffect(()=>{void reload()},[]);

  async function decide(id:string,approved:boolean){
    if(pendingReviewId)return;
    setPendingReviewId(id);
    try{
      await reviewProfessional(id,approved,approved?undefined:"Documentação não validada. Entre em contato para regularização.");
      toast.success(approved?"Profissional aprovado.":"Cadastro recusado.");
      await reload();
    }catch(e){
      toast.error(e instanceof Error?e.message:"Não foi possível atualizar o cadastro.");
    }finally{
      setPendingReviewId(null);
    }
  }

  const nav=[
    {key:"valid",label:"Validação CRP/CRM",icon:BadgeCheck},
    {key:"users",label:"Fila de cadastros",icon:Users}
  ];
  const normalizedSearch=normalizeSearch(search);
  const filteredQueue=queue.filter(p=>normalizeSearch([p.public_name,p.category,p.registration_type,p.registration_number].filter(Boolean).join(" ")).includes(normalizedSearch));

  return <RequireAuth allowedRoles={["admin"]}><PortalLayout title="Super Painel" role="Administração CLINA" nav={nav} active={tab} onChange={setTab}><div className="space-y-5"><div className="grid gap-4 md:grid-cols-2"><Stat label="Cadastros pendentes" value={String(queue.length)}/><Stat label="Acesso a prontuários" value="Bloqueado"/></div><Panel title={tab==="valid"?"Validação profissional":"Fila de cadastros"}><div className="mb-4 flex flex-col gap-2 sm:flex-row"><div className="relative flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"/><Input className="pl-9" value={search} onChange={e=>setSearch(e.target.value.slice(0,120))} placeholder="Buscar por nome, categoria ou registro"/></div><Button variant="outline" onClick={()=>void reload()} disabled={loading||pendingReviewId!==null}><RefreshCw className="mr-2 h-4 w-4"/>Atualizar fila</Button></div>{loading?"Carregando fila…":filteredQueue.length?filteredQueue.map(p=><div key={p.user_id} className="flex flex-wrap items-center justify-between gap-4 border-b py-4 last:border-0"><div className="min-w-0"><p className="font-semibold">{p.public_name}</p><p className="text-sm text-muted-foreground">{p.category} · {p.registration_type} {p.registration_number}</p>{tab==="users"&&<><p className="mt-1 text-sm">{p.biography||"Biografia não informada"}</p><p className="text-xs text-muted-foreground">Especialidades: {(p.specialties||[]).join(", ")||"Não informadas"}</p></>}<p className="mt-1 text-xs text-muted-foreground">Cadastro: {new Date(p.created_at).toLocaleDateString("pt-BR")}</p></div>{tab==="valid"&&<div className="flex gap-2"><Button size="sm" disabled={pendingReviewId!==null} onClick={()=>void decide(p.user_id,true)}>{pendingReviewId===p.user_id?"Processando…":"Aprovar"}</Button><Button size="sm" variant="destructive" disabled={pendingReviewId!==null} onClick={()=>void decide(p.user_id,false)}>{pendingReviewId===p.user_id?"Processando…":"Reprovar"}</Button></div>}</div>):<p className="text-sm text-muted-foreground">{search?"Nenhum cadastro corresponde à busca.":"Não há cadastros pendentes para validação."}</p>}</Panel><p className="text-xs text-muted-foreground">Este painel não possui consultas nem permissões para acessar prontuários ou diário emocional. Métricas financeiras e auditoria só serão exibidas quando houver dados reais e serviços administrativos específicos.</p></div></PortalLayout></RequireAuth>;
}
