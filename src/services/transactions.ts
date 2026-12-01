import { supabase } from "../lib/supabase";

export type TransactionRow = {
  id: string;
  user_id: string;
  tipo: "receita" | "despesa" | "transferencia" | "cartao_credito";
  valor: number;
  data: string;
  descricao: string;
  categoria: string;
  tag: string;
  pago: boolean;

  conta_id: string | null;
  conta_origem_id: string | null;
  conta_destino_id: string | null;
  cartao_id: string | null;

  transfer_from_id: string;
  transfer_to_id: string;
  qual_conta: string;
  criado_em?: number | null;

  payload?: Record<string, any>;
  created_at?: string;
  updated_at?: string;
};

export async function fetchTransactions(userId: string) {
  const pageSize = 1000;
  let from = 0;
  let allRows: TransactionRow[] = [];

  while (true) {
    const { data, error } = await supabase
      .from("transactions")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: true })
      .range(from, from + pageSize - 1);

    if (error) throw error;

    const rows = (data ?? []) as TransactionRow[];
    allRows = [...allRows, ...rows];

    if (rows.length < pageSize) {
      break;
    }

    from += pageSize;
  }

  return allRows;
}

export type InsertTransactionInput = {
  user_id: string;
  tipo: "receita" | "despesa" | "transferencia" | "cartao_credito";
  valor: number;
  data: string;
  descricao?: string;
  categoria?: string;
  tag?: string;
  pago?: boolean;

  conta_id?: string | null;
  conta_origem_id?: string | null;
  conta_destino_id?: string | null;
  cartao_id?: string | null;

  transfer_from_id?: string;
  transfer_to_id?: string;
  qual_conta?: string;
  criado_em?: number | null;

  payload?: Record<string, any>;
};

export async function insertTransaction(input: InsertTransactionInput) {
  const { data, error } = await supabase
    .from("transactions")
    .insert([
      {
        user_id: input.user_id,
        tipo: input.tipo,
        valor: input.valor,
        data: input.data,
        descricao: input.descricao ?? "",
        categoria: input.categoria ?? "",
        tag: input.tag ?? "",
        pago: input.pago ?? false,

        conta_id: input.conta_id ?? null,
        conta_origem_id: input.conta_origem_id ?? null,
        conta_destino_id: input.conta_destino_id ?? null,
        cartao_id: input.cartao_id ?? null,

        transfer_from_id: input.transfer_from_id ?? "",
        transfer_to_id: input.transfer_to_id ?? "",
        qual_conta: input.qual_conta ?? "",
        criado_em: input.criado_em ?? Date.now(),

        payload: input.payload ?? {},
      },
    ])
    .select()
    .single();

  if (error) throw error;
  return data as TransactionRow;
}

export function mapTransactionRowToApp(row: TransactionRow) {
  const payload = row.payload ?? {};

return {
  id: row.id,
  tipo: row.tipo,
  valor: Number(row.valor ?? 0),
  data: row.data,
  descricao: row.descricao ?? "",
  categoria: row.categoria ?? "",
  tag: row.tag ?? "",
  pago: !!row.pago,

  contaId: row.conta_id ?? undefined,
  contaOrigemId: row.conta_origem_id ?? undefined,
  contaDestinoId: row.conta_destino_id ?? undefined,

  cartaoId: row.cartao_id ?? payload.cartaoId ?? "",
  qualCartao: row.cartao_id ?? payload.qualCartao ?? payload.cartaoId ?? "",

  transferFromId: row.transfer_from_id ?? "",
  transferToId: row.transfer_to_id ?? "",
  qualConta: row.qual_conta ?? "",
  criadoEm: row.criado_em ?? undefined,

metodoPagamento: payload.metodoPagamento ?? "",
tipoGasto: payload.tipoGasto ?? "",
recorrenciaId: row.payload?.recorrenciaId ?? (row as any).recorrenciaId ?? "",
isRecorrente: payload.isRecorrente ?? false,
recurrenceKind: payload.recurrenceKind ?? "",
recurrenceWindowMonths: payload.recurrenceWindowMonths ?? null,
recurrenceOriginDate: payload.recurrenceOriginDate ?? "",
recurrenceWindowStart: payload.recurrenceWindowStart ?? "",
recurrenceWindowEnd: payload.recurrenceWindowEnd ?? "",
recurrenceStatus: payload.recurrenceStatus ?? "",
recurrenceRenewalDecision: payload.recurrenceRenewalDecision ?? "",
recurrenceDismissedAt: payload.recurrenceDismissedAt ?? "",
recurrenceCanceledAt: payload.recurrenceCanceledAt ?? "",
recurrenceLastActionAt: payload.recurrenceLastActionAt ?? "",
contraParte: payload.contraParte ?? "",
transferId: row.payload?.transferId ?? (row as any).transferId ?? "",
observacoes: payload.observacoes ?? "",

parcelaAtual:
  row.payload?.parcelaAtual ?? (row as any).parcelaAtual ?? undefined,
totalParcelas:
  row.payload?.totalParcelas ?? (row as any).totalParcelas ?? undefined,

  origemLancamento: payload.origemLancamento ?? "",
  parcelamentoFaturaId: payload.parcelamentoFaturaId ?? "",
  faturaOrigemCicloKey: payload.faturaOrigemCicloKey ?? "",
  faturaMes: payload.faturaMes ?? "",

  payload,
};
}

export async function updateTransactionPago(
  id: string,
  userId: string,
  pago: boolean
) {
  const { data, error } = await supabase
    .from("transactions")
    .update({ pago })
    .eq("id", id)
    .eq("user_id", userId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateTransactionById(
  id: string,
  userId: string,
  updates: any
) {
  const { data, error } = await supabase
    .from("transactions")
    .update(updates)
    .eq("id", id)
    .eq("user_id", userId)
    .select()
    .single();

  if (error) throw error;
  return data as TransactionRow;
}

export async function deleteTransactionById(id: string, userId: string) {
  const { error } = await supabase
    .from("transactions")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);

  if (error) throw error;
}

export async function updateTransactionsPagoByTransferId(
  transferId: string,
  pago: boolean
) {
  const { data: rows, error: fetchError } = await supabase
    .from("transactions")
    .select("id, payload");

  if (fetchError) throw fetchError;

  const ids = (rows ?? [])
    .filter((r: any) => String(r?.payload?.transferId ?? "") === String(transferId))
    .map((r: any) => r.id);

  if (!ids.length) return [];
}
