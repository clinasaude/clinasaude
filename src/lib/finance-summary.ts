import type { ClinaTransaction } from "@/lib/clina-types";

/** Totais do extrato calculados em centavos, sem arredondamento de float intermediário. */
export type FinanceSummary = {
  transactionCount: number;
  grossCents: number;
  platformFeeCents: number;
  professionalPayoutCents: number;
  pendingPayoutCents: number;
  paidPayoutCents: number;
};

export function summarizeTransactions(rows: ClinaTransaction[]): FinanceSummary {
  return rows.reduce<FinanceSummary>((summary, row) => {
    summary.transactionCount += 1;
    summary.grossCents += row.gross_amount_cents;
    summary.platformFeeCents += row.platform_fee_cents;
    summary.professionalPayoutCents += row.professional_payout_cents;
    const status = String(row.payout_status).toLowerCase();
    if (status === "paid" || status === "pago" || status === "completed") {
      summary.paidPayoutCents += row.professional_payout_cents;
    } else {
      summary.pendingPayoutCents += row.professional_payout_cents;
    }
    return summary;
  }, {
    transactionCount: 0,
    grossCents: 0,
    platformFeeCents: 0,
    professionalPayoutCents: 0,
    pendingPayoutCents: 0,
    paidPayoutCents: 0,
  });
}

/** Split financeiro 80/20 com valores monetários representados em centavos. */
export function splitConsultationCents(grossCents: number, platformFeePercent = 20) {
  if (!Number.isSafeInteger(grossCents) || grossCents < 0) {
    throw new Error("O valor bruto deve ser um número inteiro de centavos não negativo.");
  }
  if (!Number.isFinite(platformFeePercent) || platformFeePercent < 0 || platformFeePercent > 100) {
    throw new Error("Percentual da plataforma inválido.");
  }
  const platformFeeCents = Math.round(grossCents * platformFeePercent / 100);
  return {
    grossCents,
    platformFeeCents,
    professionalPayoutCents: grossCents - platformFeeCents,
  };
}

export function formatBRLFromCents(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
