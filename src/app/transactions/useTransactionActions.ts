// src/app/transactions/useTransactionActions.ts
import type { Transaction } from "../types";

const isPaid = (v: any) => {
  const s = String(v ?? "").toLowerCase();
  return v === true || v === 1 || s === "1" || s === "true" || s === "pago";
};

export const getTransactionRecurrenceId = (tx: any) =>
  String(
    tx?.recorrenciaId ??
      tx?.payload?.recorrenciaId ??
      tx?.payload?.recurrenceId ??
      ""
  ).trim();

export const getTransactionInstallmentNumber = (tx: any) =>
  Number(
    tx?.parcelaAtual ??
      tx?.installmentCurrent ??
      tx?.payload?.parcelaAtual ??
      tx?.payload?.installmentCurrent ??
      0
  );

export const getTransactionInstallmentTotal = (tx: any) =>
  Number(
    tx?.totalParcelas ??
      tx?.parcelasTotal ??
      tx?.installmentTotal ??
      tx?.payload?.totalParcelas ??
      tx?.payload?.parcelasTotal ??
      tx?.payload?.installmentTotal ??
      0
  );

export const getTransactionCardId = (tx: any) =>
  String(
    tx?.cartaoId ??
      tx?.qualCartao ??
      tx?.payload?.cartaoId ??
      tx?.payload?.qualCartao ??
      ""
  ).trim();

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const isCreditCardInstallmentTransaction = (tx: any) =>
  String(tx?.tipo ?? "").trim().toLowerCase() === "cartao_credito" &&
  getTransactionInstallmentNumber(tx) > 0 &&
  getTransactionInstallmentTotal(tx) > 1;

export const canEditCreditCardTransactionDate = (tx: any) =>
  !isCreditCardInstallmentTransaction(tx) ||
  getTransactionInstallmentNumber(tx) === 1;

export function addMonthsToIsoDateClamped(
  isoDate: string,
  monthsToAdd: number
): string {
  const raw = String(isoDate ?? "").trim();
  if (!ISO_DATE_REGEX.test(raw)) return "";

  const [year, month, day] = raw.split("-").map(Number);
  const monthIndex = month - 1 + Number(monthsToAdd || 0);
  const targetYear = year + Math.floor(monthIndex / 12);
  const targetMonthIndex = ((monthIndex % 12) + 12) % 12;
  const lastDay = new Date(targetYear, targetMonthIndex + 1, 0).getDate();
  const safeDay = Math.min(day, lastDay);

  return `${targetYear}-${String(targetMonthIndex + 1).padStart(2, "0")}-${String(
    safeDay
  ).padStart(2, "0")}`;
}

export function getCreditCardDateUpdates(
  transactions: Transaction[],
  editingTransaction: Transaction,
  nextDate: string
): Map<string, string> {
  const updates = new Map<string, string>();
  const editingId = String((editingTransaction as any)?.id ?? "").trim();
  const normalizedDate = String(nextDate ?? "").trim();

  if (!editingId || !ISO_DATE_REGEX.test(normalizedDate)) return updates;

  if (!isCreditCardInstallmentTransaction(editingTransaction)) {
    updates.set(editingId, normalizedDate);
    return updates;
  }

  if (!canEditCreditCardTransactionDate(editingTransaction)) return updates;

  const recurrenceId = getTransactionRecurrenceId(editingTransaction);
  if (!recurrenceId) return updates;

  const editingCardId = getTransactionCardId(editingTransaction);

  transactions.forEach((tx: any) => {
    if (!isCreditCardInstallmentTransaction(tx)) return;
    if (getTransactionRecurrenceId(tx) !== recurrenceId) return;

    const txCardId = getTransactionCardId(tx);
    if (editingCardId && txCardId && txCardId !== editingCardId) return;

    const id = String(tx?.id ?? "").trim();
    const installmentNumber = getTransactionInstallmentNumber(tx);
    if (!id || installmentNumber < 1) return;

    const installmentDate = addMonthsToIsoDateClamped(
      normalizedDate,
      installmentNumber - 1
    );
    if (installmentDate) updates.set(id, installmentDate);
  });

  return updates;
}

export function getEditTargetIds(
  transactions: Transaction[],
  editingTransaction: Transaction,
  includeFuture: boolean
): string[] {
  const editingId = String((editingTransaction as any)?.id ?? "").trim();
  if (!editingId) return [];
  if (!includeFuture) return [editingId];

  const recurrenceId = getTransactionRecurrenceId(editingTransaction);
  if (!recurrenceId) return [editingId];

  const editingType = String((editingTransaction as any)?.tipo ?? "")
    .trim()
    .toLowerCase();
  const editingInstallment = getTransactionInstallmentNumber(editingTransaction);
  const editingInstallmentTotal = getTransactionInstallmentTotal(editingTransaction);
  const isCreditCardInstallment =
    editingType === "cartao_credito" &&
    editingInstallment > 0 &&
    editingInstallmentTotal > 1;
  const editingCardId = getTransactionCardId(editingTransaction);
  const editingDate = String((editingTransaction as any)?.data ?? "").trim();

  const ids = transactions
    .filter((tx: any) => {
      if (getTransactionRecurrenceId(tx) !== recurrenceId) return false;

      if (isCreditCardInstallment) {
        const txCardId = getTransactionCardId(tx);
        if (editingCardId && txCardId && txCardId !== editingCardId) return false;

        const installment = getTransactionInstallmentNumber(tx);
        return installment > 0 && installment >= editingInstallment;
      }

      return String(tx?.data ?? "").trim() >= editingDate;
    })
    .map((tx: any) => String(tx?.id ?? "").trim())
    .filter(Boolean);

  if (!ids.includes(editingId)) ids.push(editingId);
  return ids;
}

export function togglePagoById(prev: Transaction[], payload: any): Transaction[] {
  const normTid = (v: any) => String(v ?? "").trim().replace(/^tr_+/g, "");

  const getIdStr = (x: any) => {
    if (typeof x === "string" || typeof x === "number") return String(x);
    if (x?.id != null) return String(x.id);
    return "";
  };

  const getTransferId = (x: any) => {
    const v = x?.transferId ?? x?.transferID ?? x?.transfer_id;
    return normTid(v);
  };

  const idStr = getIdStr(payload);

  // ✅ 0) PRIORIDADE MÁXIMA: se vier _sourceIds do item mesclado, toggle por eles
  const sourceIds = Array.isArray(payload?._sourceIds)
    ? payload._sourceIds.map((x: any) => String(x)).filter(Boolean)
    : [];

  if (sourceIds.length > 0) {
    const group = prev.filter((t: any) => sourceIds.includes(String(t?.id)));

    if (group.length > 0) {
      const allPaid = group.every((t: any) => isPaid(t?.pago));
      const nextPaid = !allPaid;

      return prev.map((t: any) =>
        sourceIds.includes(String(t?.id)) ? ({ ...t, pago: nextPaid } as Transaction) : t
      );
    }
  }

  // 1) tenta resolver transferId (normalizado)
  let transferId = getTransferId(payload);

  // se clicou no item mesclado e veio só id "tr_<tid>"
  if (!transferId && idStr.startsWith("tr_")) {
    transferId = normTid(idStr.slice(3));
  }

  // 2) se for transferência, marca/desmarca TODAS as pernas pelo transferId
  if (transferId) {
    const group = prev.filter((t: any) => getTransferId(t) === transferId);

    if (group.length > 0) {
      const allPaid = group.every((t: any) => isPaid(t?.pago));
      const nextPaid = !allPaid;

      return prev.map((t: any) =>
        getTransferId(t) === transferId ? ({ ...t, pago: nextPaid } as Transaction) : t
      );
    }
  }

  // 3) fallback: toggle normal por id
  if (!idStr) return prev;

  const exists = prev.some((t: any) => String(t?.id) === idStr);
  if (!exists) return prev;

  return prev.map((t: any) =>
    String(t?.id) === idStr ? ({ ...t, pago: !isPaid(t?.pago) } as Transaction) : t
  );
}


/**
 * Editar transação (mantém teu comportamento atual):
 * - Atualiza 1 item por id
 * - Opcionalmente aplica em todos relacionados (recorrenciaId)
 */
export function applyEditToTransactions(
  prev: Transaction[],
  editingTransaction: Transaction,
  novoValorAbs: number,
  novaDesc: string,
  applyToAllRelated: boolean,
  editDataInput: string,
  editCategoriaInput: string
): Transaction[] {
  const normTid = (v: any) => String(v ?? "").trim().replace(/^tr_+/g, "");
  const getTransferId = (x: any) =>
    normTid(x?.transferId ?? x?.transferID ?? x?.transfer_id);

  const nextDescRaw = String(novaDesc ?? "").trim();
  const nextData = String(editDataInput ?? "").trim();
  const nextCategoria = String(editCategoriaInput ?? "").trim();

  const PARCELA_REGEX = /\((\d+)\s*\/\s*(\d+)\)\s*$/;

  const stripParcelSuffix = (value: any) =>
    String(value ?? "")
      .replace(/\s*\(\d+\s*\/\s*\d+\)\s*$/g, "")
      .trim();

  const parseParcelInfo = (tx: any) => {
    const descricao = String(tx?.descricao ?? "").trim();
    const match = descricao.match(PARCELA_REGEX);

    const parcelaAtualEstruturada = Number(
      tx?.parcelaAtual ?? tx?.payload?.parcelaAtual ?? 0
    );

    const totalParcelasEstruturada = Number(
      tx?.totalParcelas ?? tx?.payload?.totalParcelas ?? 0
    );

    const parcelaAtual =
      parcelaAtualEstruturada > 0
        ? parcelaAtualEstruturada
        : Number(match?.[1] ?? 0);

    const totalParcelas =
      totalParcelasEstruturada > 0
        ? totalParcelasEstruturada
        : Number(match?.[2] ?? 0);

    return {
      parcelaAtual,
      totalParcelas,
      descricaoBase: stripParcelSuffix(descricao),
    };
  };

  const buildParcelDescription = (
    base: string,
    parcelaAtual: number,
    totalParcelas: number
  ) => {
    const safeBase = String(base ?? "").trim();
    if (parcelaAtual > 0 && totalParcelas > 0) {
      return `${safeBase} (${parcelaAtual}/${totalParcelas})`.trim();
    }
    return safeBase;
  };

  const getTimeSafe = (value: any) => {
    const raw = String(value ?? "").trim();
    if (!raw) return Number.NaN;

    const date = new Date(`${raw}T12:00:00`);
    return Number.isNaN(date.getTime()) ? Number.NaN : date.getTime();
  };

  const editingId = String((editingTransaction as any)?.id ?? "").trim();
  const editingRecurringId = getTransactionRecurrenceId(editingTransaction);
  const editingTime = getTimeSafe((editingTransaction as any)?.data);

  const editingTipoGasto = String(
    (editingTransaction as any)?.tipoGasto ?? ""
  )
    .trim()
    .toLowerCase();

  const editingParcelInfo = parseParcelInfo(editingTransaction);
  const editingParcelaAtual = editingParcelInfo.parcelaAtual;
  const editingTotalParcelas = editingParcelInfo.totalParcelas;

  const isParcelado =
    editingTipoGasto === "parcelado" || editingTotalParcelas > 1;
  const isCreditCardInstallment =
    String((editingTransaction as any)?.tipo ?? "").trim().toLowerCase() ===
      "cartao_credito" &&
    editingParcelaAtual > 0 &&
    editingTotalParcelas > 1;

  const editingOriginalDate = String(
    (editingTransaction as any)?.data ?? ""
  ).trim();
  const creditCardDateChanged =
    String((editingTransaction as any)?.tipo ?? "").trim().toLowerCase() ===
      "cartao_credito" &&
    ISO_DATE_REGEX.test(nextData) &&
    nextData !== editingOriginalDate;
  const creditCardDateUpdates = creditCardDateChanged
    ? getCreditCardDateUpdates(prev, editingTransaction, nextData)
    : new Map<string, string>();
  const blockedCreditCardInstallmentDateChange =
    creditCardDateChanged &&
    isCreditCardInstallment &&
    !canEditCreditCardTransactionDate(editingTransaction);

  const editTargetIds = new Set(
    getEditTargetIds(prev, editingTransaction, applyToAllRelated)
  );

  const nextDescBase = stripParcelSuffix(nextDescRaw);

  const getFinalDescription = (
    tx: Transaction,
    parcelaAtualOverride?: number,
    totalParcelasOverride?: number
  ) => {
    if (!isParcelado) return nextDescRaw;

    const txParcelInfo = parseParcelInfo(tx);

    const parcelaAtualFinal =
      Number(parcelaAtualOverride ?? 0) > 0
        ? Number(parcelaAtualOverride)
        : txParcelInfo.parcelaAtual;

    const totalParcelasFinal =
      Number(totalParcelasOverride ?? 0) > 0
        ? Number(totalParcelasOverride)
        : txParcelInfo.totalParcelas;

    const baseFinal =
      nextDescBase || txParcelInfo.descricaoBase || stripParcelSuffix(tx.descricao);

    return buildParcelDescription(baseFinal, parcelaAtualFinal, totalParcelasFinal);
  };

  const applyCurrentFields = (
    t: Transaction,
    signedValue: number
  ): Transaction => {
    const info = parseParcelInfo(t);

    return {
      ...t,
      valor: signedValue,
      descricao: getFinalDescription(
        t,
        info.parcelaAtual,
        editingTotalParcelas || info.totalParcelas
      ),
      data: blockedCreditCardInstallmentDateChange
        ? t.data
        : creditCardDateUpdates.get(String((t as any)?.id ?? "")) ||
          nextData ||
          t.data,
      categoria: nextCategoria || t.categoria,
      ...(isParcelado && info.parcelaAtual > 0
        ? {
            parcelaAtual: info.parcelaAtual,
            totalParcelas:
              editingTotalParcelas > 0
                ? editingTotalParcelas
                : info.totalParcelas,
          }
        : {}),
    };
  };

const applyRelatedFutureFields = (
  t: Transaction,
  signedValue: number,
  nextParcelaAtual?: number
): Transaction => {
  const info = parseParcelInfo(t);

  const totalFinal =
    editingTotalParcelas > 0 ? editingTotalParcelas : info.totalParcelas;

  const currentDateRaw = String((t as any)?.data ?? "").trim();
  const nextDateRaw = String(nextData ?? "").trim();

  let replicatedDate =
    creditCardDateUpdates.get(String((t as any)?.id ?? "")) || currentDateRaw;

  if (
    !isCreditCardInstallment &&
    !creditCardDateUpdates.has(String((t as any)?.id ?? "")) &&
    /^\d{4}-\d{2}-\d{2}$/.test(currentDateRaw) &&
    /^\d{4}-\d{2}-\d{2}$/.test(nextDateRaw)
  ) {
const year = currentDateRaw.slice(0, 4);
const month = currentDateRaw.slice(5, 7);
const desiredDay = Number(nextDateRaw.slice(8, 10));
const lastDayOfMonth = new Date(Number(year), Number(month), 0).getDate();
const safeDay = String(Math.min(desiredDay, lastDayOfMonth)).padStart(2, "0");

replicatedDate = `${year}-${month}-${safeDay}`;
  }

  return {
    ...t,
    valor: signedValue,
    descricao: getFinalDescription(t, nextParcelaAtual, totalFinal),
    data: replicatedDate,
    categoria: nextCategoria || t.categoria,
    ...(isParcelado && Number(nextParcelaAtual ?? 0) > 0
      ? {
          parcelaAtual: Number(nextParcelaAtual),
          totalParcelas: totalFinal,
        }
      : {}),
  };
};

  // transferência continua aplicando nas duas pernas
  const tid =
    getTransferId(editingTransaction as any) ||
    (editingId.startsWith("tr_") ? normTid(editingId.slice(3)) : "");

  if (tid) {
    const abs = Math.abs(Number(novoValorAbs || 0)) || 0;

    return prev.map((t: any) => {
      if (getTransferId(t) !== tid) return t;

      const tipo = String(t?.tipo ?? "");
      const curr = Number(t?.valor ?? 0);

      let signed = curr < 0 ? -abs : abs;
      if (tipo === "despesa") signed = -abs;
      if (tipo === "receita") signed = abs;

      return applyCurrentFields(t as Transaction, signed);
    });
  }

  const sign = (editingTransaction as any).tipo === "receita" ? 1 : -1;
  const valor = sign * novoValorAbs;

  const futureRelatedIdsOrdered =
    applyToAllRelated && editingRecurringId
      ? [...prev]
          .filter((t: any) => {
            const currentId = String((t as any)?.id ?? "").trim();
            const recurringId = getTransactionRecurrenceId(t);
            const currentTime = getTimeSafe((t as any)?.data);

            return (
              currentId !== editingId &&
              editTargetIds.has(currentId) &&
              recurringId === editingRecurringId &&
              (isCreditCardInstallment ||
                (!Number.isNaN(editingTime) &&
                  !Number.isNaN(currentTime) &&
                  currentTime > editingTime))
            );
          })
          .sort((a: any, b: any) => {
            if (isCreditCardInstallment) {
              return (
                getTransactionInstallmentNumber(a) -
                getTransactionInstallmentNumber(b)
              );
            }

            const diff =
              getTimeSafe((a as any)?.data) - getTimeSafe((b as any)?.data);

            if (diff !== 0) return diff;

            const aCreated = Number(
              (a as any)?.criadoEm ?? (a as any)?.createdAt ?? 0
            );
            const bCreated = Number(
              (b as any)?.criadoEm ?? (b as any)?.createdAt ?? 0
            );

            if (aCreated !== bCreated) return aCreated - bCreated;

            return String((a as any)?.id ?? "").localeCompare(
              String((b as any)?.id ?? "")
            );
          })
          .map((t: any) => String((t as any)?.id ?? "").trim())
      : [];

  const parcelaAtualPorId = new Map<string, number>();

  if (isParcelado && editingParcelaAtual > 0) {
    futureRelatedIdsOrdered.forEach((id, index) => {
      parcelaAtualPorId.set(id, editingParcelaAtual + index + 1);
    });
  }

  return prev.map((t: any) => {
    const currentId = String((t as any)?.id ?? "").trim();

    // atual
    if (currentId === editingId) {
      return applyCurrentFields(t as Transaction, valor);
    }

    // futuras da mesma série
    if (
      applyToAllRelated &&
      editingRecurringId &&
      editTargetIds.has(currentId) &&
      getTransactionRecurrenceId(t) === editingRecurringId
    ) {
      const currentTime = getTimeSafe((t as any)?.data);

      if (
        isCreditCardInstallment ||
        (!Number.isNaN(editingTime) &&
          !Number.isNaN(currentTime) &&
          currentTime > editingTime)
      ) {
        const nextParcelaAtual =
          getTransactionInstallmentNumber(t) || parcelaAtualPorId.get(currentId);
        return applyRelatedFutureFields(
          t as Transaction,
          valor,
          nextParcelaAtual
        );
      }
    }

    const dateOnlyUpdate = creditCardDateUpdates.get(currentId);
    if (dateOnlyUpdate) {
      return {
        ...t,
        data: dateOnlyUpdate,
      } as Transaction;
    }

    return t;
  });
}
