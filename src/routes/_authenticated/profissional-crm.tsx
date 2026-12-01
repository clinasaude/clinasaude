import { ShieldAlert, Database, LockKeyhole, ArrowLeft } from "lucide-react";
import { Link } from "@tanstack/react-router";

export default function ProfessionalCRM() {
  return (
    <main className="min-h-screen bg-slate-50 p-4 text-slate-800 md:p-8">
      <div className="mx-auto max-w-3xl space-y-6">
        <header className="rounded-3xl bg-gradient-to-r from-violet-800 to-indigo-700 p-7 text-white shadow-sm">
          <p className="text-sm text-violet-100">CLINA · Área do profissional</p>
          <h1 className="mt-2 text-3xl font-semibold">CRM Clínico</h1>
          <p className="mt-2 text-violet-100">Prontuários e acompanhamento com privacidade e segurança.</p>
        </header>
        <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5 md:p-7">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-1 shrink-0 text-amber-700" size={24}/>
            <div>
              <h2 className="text-lg font-semibold text-amber-900">Módulo em integração segura</h2>
              <p className="mt-2 text-sm leading-6 text-amber-900">
                Este CRM anterior armazenava anotações e avaliações no navegador. Por segurança, o registro clínico local foi descontinuado neste módulo. Não insira dados de pacientes nesta tela.
              </p>
            </div>
          </div>
        </section>
        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 md:p-7">
          <div className="flex items-start gap-3">
            <Database className="mt-1 shrink-0 text-violet-700" size={22}/>
            <div>
              <h2 className="font-semibold">Próxima integração</h2>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-600">
                <li>Carregar pacientes a partir de consultas autorizadas no Supabase.</li>
                <li>Persistir notas clínicas em banco de dados, com RLS e vínculo a consultas.</li>
                <li>Registrar avaliações clínicas com autorização e acesso restrito.</li>
                <li>Verificar profissional responsável e permissões antes de exibir ou salvar dados.</li>
              </ul>
            </div>
          </div>
          <div className="mt-5 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
            <LockKeyhole className="mr-2 inline text-violet-700" size={16}/>
            Os prontuários são dados sensíveis e devem permanecer acessíveis apenas ao profissional autorizado, conforme as regras de acesso do sistema.
          </div>
        </section>
        <Link to="/profissional" className="inline-flex items-center gap-2 rounded-xl border bg-white px-4 py-2 text-sm font-medium hover:bg-slate-100">
          <ArrowLeft size={16}/> Voltar ao portal profissional
        </Link>
      </div>
    </main>
  );
}
