# Pagamentos CLINA — Asaas (estrutura inicial)


Este commit cria funções Supabase Edge para cobrança PIX e webhook. Não ativa pagamentos em produção nem faz deploy automático.

## Secrets necessários no Supabase Edge Functions
- `SUPABASE_URL` (fornecido pelo ambiente)
- `SUPABASE_ANON_KEY` (para validar token do usuário na função de checkout)
- `SUPABASE_SERVICE_ROLE_KEY` (somente secret da função, nunca no frontend)
- `ASAAS_API_KEY` (chave de sandbox inicialmente)
- `ASAAS_API_URL` = `https://api-sandbox.asaas.com/v3` para sandbox; produção só após revisão
- `ASAAS_WEBHOOK_TOKEN` (segredo forte configurado também no painel Asaas)

## Fluxo PIX
1. Paciente autenticado chama `create-asaas-payment` com `appointment_id`.
2. Função valida sessão e vínculo paciente/consulta, lê valor da consulta no banco e calcula 20% CLINA / 80% profissional.
3. Cria cobrança PIX Asaas, grava `payments` e devolve payload/QR para frontend.
4. Asaas chama `asaas-webhook`; o token do webhook é validado e o pagamento é marcado como paid; cria/atualiza ledger `transactions`.

## Antes de habilitar
- Confirmar schema de `payments` e enum `payment_status` (status `pending/paid/failed/refunded`) e enum de `transactions.payout_status` (`pending`).
- Confirmar RLS e que funções não estão expostas indevidamente.
- Revisar comportamento de idempotência e conciliação de cobranças (charge criada sem row local pode exigir suporte manual).
- Deploy apenas em sandbox; cadastrar webhook Asaas com URL da função e segredo.
- Checkout de cartão e assinaturas recorrentes não estão incluídos nesta entrega.
- Testar eventos de pagamento e reembolso antes de produção.
