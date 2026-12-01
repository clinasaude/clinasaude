# CLINA — Plano de implementação pelo GitHub

## Estado verificado
- Aplicação TanStack Start + React + TypeScript.
- Supabase client configurado para o projeto CLINA.
- Marketplace e agendamento consultam Supabase.
- Portal do paciente consulta appointments e emotional_entries.
- Portal profissional consulta appointments, medical_records e transactions.
- CRM clínico ainda contém funções e dados em memória; o paciente demonstrativo foi removido na branch de implementação.
- Acolhimento do paciente usa localStorage para Mochila da sessão e Insights; migrar para persistência autenticada.
- Escalas PHQ-9/GAD-7 no CRM ainda guardam resultados apenas em memória e não estão vinculadas ao paciente real.
- Documentos do CRM são modelos para revisão e assinatura; não tratar como emissão oficial automática.

## Próximas fases
1. Alinhar o CRM ao modelo real de paciente/profissional e às consultas do banco; remover cadastro fictício e armazenamento local de dados clínicos.
2. Persistir Mochila/Insights com Supabase, usuário autenticado, RLS e consentimento apropriado.
3. Persistir avaliações/escala com autorização, vinculação ao paciente e validação profissional; garantir aviso clínico e fluxo de resposta para itens de risco.
4. Revisar cadastro, perfil, autenticação, papéis e rotas protegidas.
5. Validar agendamento: bloqueio contra dupla reserva, status, cancelamento, timezone e cobrança.
6. Implementar pagamentos e assinaturas via provedor, usando credenciais secretas apenas em backend/Edge Functions e webhooks verificados.
7. Integrar teleconsulta por provedor externo; não simular salas funcionais.
8. Completar administração, auditoria e validação de profissionais, sem acesso indevido a prontuários.
9. Revisar RLS, políticas, índices e LGPD; garantir prontuários restritos ao profissional responsável e ao paciente conforme política clínica/legal.
10. Fazer verificação essencial de build, rotas, autenticação e fluxos principais; publicar apenas após revisão dos bloqueios.

## Regras de segurança
- Nunca armazenar dados clínicos sensíveis em localStorage/sessionStorage.
- Não usar dados demonstrativos como se fossem pacientes reais.
- Não expor chaves secretas no frontend.
- Não declarar pagamento, consulta, certificado ou teleconsulta concluídos sem confirmação do serviço real.
- Evitar migrações destrutivas; preservar dados e tabelas existentes.
