import type { CreditTransactionUI } from "../types";
import { getCreditTransactionCardRef } from "./cardRefs";
import { getTransactionInvoiceMonth } from "./invoiceIdentity";
import { roundMoney } from "./invoiceStatus";

export const isCreditCardTransaction = (tx: any) => {
  return String(tx?.tipo ?? "").trim().toLowerCase() === "cartao_credito";
};

export const getCreditCardTransactions = ({
  transactions,
  cartaoId,
}: {
  transactions: CreditTransactionUI[];
  cartaoId: string;
}) => {
  const safeCartaoId = String(cartaoId ?? "").trim();

  if (!safeCartaoId) return [];

  return (transactions ?? []).filter((tx: any) => {
    if (!isCreditCardTransaction(tx)) return false;
    return getCreditTransactionCardRef(tx) === safeCartaoId;
  });
};

// The stored invoice month is authoritative, including for old purchases and
// installments whose original closing date differs from the current card settings.
const getValidTransactionInvoiceMonth = (
  tx: CreditTransactionUI,
  diaFechamento: number,
  diaVencimento: number
) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(tx?.data ?? "").trim())) return "";
  return getTransactionInvoiceMonth({ transaction: tx, diaFechamento, diaVencimento });
};

export const getCreditCardTransactionsByInvoiceMonth = ({
  transactions,
  cartaoId,
  monthKey,
  diaFechamento,
  diaVencimento,
}: {
  transactions: CreditTransactionUI[];
  cartaoId: string;
  monthKey: string;
  diaFechamento: number;
  diaVencimento: number;
}) => {
  const safeMonthKey = String(monthKey ?? "").trim();

  if (!safeMonthKey) return [];

  return getCreditCardTransactions({
    transactions,
    cartaoId,
  }).filter((tx) =>
    getValidTransactionInvoiceMonth(tx, diaFechamento, diaVencimento) === safeMonthKey
  );
};

export const getCreditCardInvoiceTotalsByMonth = ({
  transactions,
  cartaoId,
  diaFechamento,
  diaVencimento,
}: {
  transactions: CreditTransactionUI[];
  cartaoId: string;
  diaFechamento: number;
  diaVencimento: number;
}) => {
  const groups = new Map<string, CreditTransactionUI[]>();
  for (const tx of getCreditCardTransactions({ transactions, cartaoId })) {
    const month = getValidTransactionInvoiceMonth(tx, diaFechamento, diaVencimento);
    if (!month) continue;
    const group = groups.get(month);
    if (group) group.push(tx);
    else groups.set(month, [tx]);
  }
  return new Map(Array.from(groups, ([month, items]) => [
    month, sumCreditTransactionsAbs(items),
  ] as const));
};

export const sumCreditTransactionsAbs = (transactions: CreditTransactionUI[]) => {
  return roundMoney(
    (transactions ?? []).reduce(
      (acc, tx: any) => acc + Math.abs(Number(tx?.valor) || 0),
      0
    )
  );
};

export const sortCreditTransactionsByDateAscending = (
  transactions: CreditTransactionUI[]
) => {
  return [...(transactions ?? [])].sort((a: any, b: any) => {
    const dataA = String(a?.data ?? "").trim();
    const dataB = String(b?.data ?? "").trim();

    if (dataA !== dataB) {
      if (!dataA) return 1;
      if (!dataB) return -1;
      return dataA.localeCompare(dataB);
    }

    const criadoA = Number(a?.criadoEm ?? 0);
    const criadoB = Number(b?.criadoEm ?? 0);

    if (criadoA !== criadoB) {
      return criadoA - criadoB;
    }

    return String(a?.id ?? "").localeCompare(String(b?.id ?? ""));
  });
};
