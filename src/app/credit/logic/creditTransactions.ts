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
  }).filter((tx: any) => {
    const dataTx = String(tx?.data ?? "").trim();

    if (!/^\d{4}-\d{2}-\d{2}$/.test(dataTx)) {
      return false;
    }

    return (
      getTransactionInvoiceMonth({
        transaction: tx,
        diaFechamento,
        diaVencimento,
      }) === safeMonthKey
    );
  });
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
