type EditTransactionLike = {
  tipo?: unknown;
  valor?: unknown;
  data?: unknown;
  descricao?: unknown;
  categoria?: unknown;
  tag?: unknown;
  pago?: unknown;
};

type BuildEditUpdateOptions = {
  transaction: EditTransactionLike;
  creditCardPayload?: Record<string, unknown>;
};

/**
 * Monta o patch mínimo enviado ao Supabase durante uma edição.
 *
 * Para receitas e despesas bancárias, conta_id, qual_conta e payload não
 * participam do UPDATE. Como o Supabase faz atualização parcial, isso mantém
 * exatamente a conta PF/PJ e os metadados originais da mensalidade.
 *
 * Compras no cartão continuam enviando tag e payload porque faturaMes e os
 * metadados do parcelamento podem mudar durante a edição.
 */
export const buildTransactionEditPersistenceUpdate = ({
  transaction,
  creditCardPayload,
}: BuildEditUpdateOptions) => {
  const categoria =
    typeof transaction?.categoria === "string"
      ? transaction.categoria
      : String((transaction as any)?.categoria?.nome ?? "");

  const baseUpdate = {
    valor: Number(transaction?.valor ?? 0),
    data: String(transaction?.data ?? ""),
    descricao: String(transaction?.descricao ?? ""),
    categoria,
    pago: !!transaction?.pago,
  };

  if (String(transaction?.tipo ?? "").trim().toLowerCase() !== "cartao_credito") {
    return baseUpdate;
  }

  return {
    ...baseUpdate,
    tag: String(transaction?.tag ?? ""),
    payload: creditCardPayload ?? {},
  };
};

export async function persistTransactionEditsSequentially<T>({
  transactionIds,
  transactionById,
  persistOne,
}: {
  transactionIds: string[];
  transactionById: Map<string, T>;
  persistOne: (transactionId: string, transaction: T) => Promise<unknown>;
}) {
  for (const transactionId of transactionIds) {
    const transaction = transactionById.get(transactionId);
    if (!transaction) continue;

    // Evita disparar todas as mensalidades simultaneamente. Além de ser mais
    // estável no navegador/Supabase, preserva a ordem cronológica da série.
    await persistOne(transactionId, transaction);
  }
}
