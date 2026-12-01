import { getInvoiceMonthKeyForTransaction, pad2 } from "./cardCycles";

const MONTH_KEY_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

export const normalizeInvoiceMonthKey = (value: unknown) => {
  const safe = String(value ?? "").trim();
  return MONTH_KEY_PATTERN.test(safe) ? safe : "";
};

export const getStoredInvoiceMonth = (transaction: any) =>
  normalizeInvoiceMonthKey(
    transaction?.faturaMes ?? transaction?.payload?.faturaMes
  );

export const getTransactionInvoiceMonth = ({
  transaction,
  diaFechamento,
  diaVencimento,
}: {
  transaction: any;
  diaFechamento: number;
  diaVencimento: number;
}) =>
  getStoredInvoiceMonth(transaction) ||
  getInvoiceMonthKeyForTransaction({
    iso: String(transaction?.data ?? ""),
    diaFechamento,
    diaVencimento,
  });

export const getCurrentOpenInvoiceMonth = ({
  today,
  diaFechamento,
  diaVencimento,
}: {
  today: Date;
  diaFechamento: number;
  diaVencimento: number;
}) => {
  const y = today.getFullYear();
  const m = today.getMonth();
  const fechamento = Math.max(1, Math.min(31, Number(diaFechamento ?? 1)));
  const ultimoDia = new Date(y, m + 1, 0).getDate();
  const fechamentoReal = Math.min(fechamento, ultimoDia);
  const dataReferencia =
    today.getDate() > fechamentoReal
      ? new Date(y, m + 1, 1, 12, 0, 0, 0)
      : new Date(y, m, 1, 12, 0, 0, 0);
  const offsetVencimento = Number(diaVencimento ?? 1) > fechamento ? 0 : 1;
  dataReferencia.setMonth(dataReferencia.getMonth() + offsetVencimento);
  return `${dataReferencia.getFullYear()}-${pad2(dataReferencia.getMonth() + 1)}`;
};

export const buildInvoiceMonthMigrationPlan = ({
  transactions,
  cardId,
  oldClosingDay,
  oldDueDay,
  newClosingDay,
  newDueDay,
  today,
}: {
  transactions: any[];
  cardId: string;
  oldClosingDay: number;
  oldDueDay: number;
  newClosingDay: number;
  newDueDay: number;
  today: Date;
}) => {
  const currentOpenMonth = getCurrentOpenInvoiceMonth({
    today,
    diaFechamento: oldClosingDay,
    diaVencimento: oldDueDay,
  });

  return (transactions ?? []).flatMap((transaction: any) => {
    const transactionCardId = String(
      transaction?.cartaoId ??
        transaction?.qualCartao ??
        transaction?.payload?.cartaoId ??
        transaction?.payload?.qualCartao ??
        ""
    ).trim();
    if (
      String(transaction?.tipo ?? "") !== "cartao_credito" ||
      transactionCardId !== String(cardId ?? "").trim()
    ) {
      return [];
    }

    const oldCalculatedMonth = getInvoiceMonthKeyForTransaction({
      iso: String(transaction?.data ?? ""),
      diaFechamento: oldClosingDay,
      diaVencimento: oldDueDay,
    });
    if (!oldCalculatedMonth) return [];

    const historical = oldCalculatedMonth < currentOpenMonth;
    const targetMonth = historical
      ? getStoredInvoiceMonth(transaction) || oldCalculatedMonth
      : getInvoiceMonthKeyForTransaction({
          iso: String(transaction?.data ?? ""),
          diaFechamento: newClosingDay,
          diaVencimento: newDueDay,
        });

    if (!targetMonth) return [];
    return [{ transaction, targetMonth, historical }];
  });
};

const invoiceMonthFromCycleKey = (cycleKey: string, dueDay: number) => {
  const match = String(cycleKey ?? "").match(
    /__(\d{4})-(\d{2})-(\d{2})__(\d{4})-(\d{2})-(\d{2})$/
  );
  if (!match) return "";

  const endYear = Number(match[4]);
  const endMonth = Number(match[5]);
  const closingDay = Number(match[6]);
  const date = new Date(endYear, endMonth - 1, 1, 12, 0, 0, 0);
  if (Number(dueDay ?? 1) <= closingDay) date.setMonth(date.getMonth() + 1);
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}`;
};

export const resolveInvoiceCycleKey = ({
  cardId,
  invoiceMonth,
  calculatedCycleKey,
  payments,
  manualStatuses,
  dueDay,
}: {
  cardId: string;
  invoiceMonth: string;
  calculatedCycleKey: string;
  payments: any[];
  manualStatuses: any[];
  dueDay: number;
}) => {
  const records = [...(payments ?? []), ...(manualStatuses ?? [])].filter(
    (item: any) => String(item?.cartaoId ?? "") === String(cardId ?? "")
  );
  if (records.some((item: any) => item?.cicloKey === calculatedCycleKey)) {
    return calculatedCycleKey;
  }

  const legacy = records.find(
    (item: any) =>
      invoiceMonthFromCycleKey(String(item?.cicloKey ?? ""), dueDay) ===
      invoiceMonth
  );
  return String(legacy?.cicloKey ?? calculatedCycleKey);
};
