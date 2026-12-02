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

type RecurringOccurrenceLike = {
  id?: unknown;
  tipo?: unknown;
  data?: unknown;
  contaId?: unknown;
  conta_id?: unknown;
  cartaoId?: unknown;
  cartao_id?: unknown;
  recorrenciaId?: unknown;
  isRecorrente?: unknown;
  payload?: Record<string, unknown> | null;
};

export type RecurringOccurrenceCollision = {
  recurrenceId: string;
  date: string;
  firstTransactionId: string;
  secondTransactionId: string;
};

const isTrue = (value: unknown) =>
  value === true || String(value ?? "").trim().toLowerCase() === "true";

/**
 * Espelha, no navegador, a chave protegida pelo índice
 * transactions_recurring_occurrence_unique. Assim uma edição de série com
 * datas conflitantes é interrompida antes do primeiro UPDATE.
 */
export const findRecurringOccurrenceCollision = (
  transactions: RecurringOccurrenceLike[]
): RecurringOccurrenceCollision | null => {
  const seen = new Map<string, string>();

  for (const transaction of transactions ?? []) {
    const payload =
      transaction?.payload && typeof transaction.payload === "object"
        ? transaction.payload
        : {};
    const recurrenceId = String(
      transaction?.recorrenciaId ??
        payload?.recorrenciaId ??
        payload?.recurrenceId ??
        ""
    ).trim();
    const recurringFlag =
      payload?.isRecorrente !== undefined
        ? payload.isRecorrente
        : transaction?.isRecorrente;

    if (!recurrenceId || !isTrue(recurringFlag)) continue;

    const transactionId = String(transaction?.id ?? "").trim();
    const date = String(transaction?.data ?? "").trim();
    const type = String(transaction?.tipo ?? "").trim();
    const accountId = String(
      transaction?.contaId ?? transaction?.conta_id ?? ""
    ).trim();
    const cardId = String(
      transaction?.cartaoId ?? transaction?.cartao_id ?? ""
    ).trim();

    if (!transactionId || !date || !type) continue;

    const uniqueKey = JSON.stringify([
      recurrenceId,
      date,
      type,
      accountId,
      cardId,
    ]);
    const previousTransactionId = seen.get(uniqueKey);

    if (previousTransactionId && previousTransactionId !== transactionId) {
      return {
        recurrenceId,
        date,
        firstTransactionId: previousTransactionId,
        secondTransactionId: transactionId,
      };
    }

    seen.set(uniqueKey, transactionId);
  }

  return null;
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
