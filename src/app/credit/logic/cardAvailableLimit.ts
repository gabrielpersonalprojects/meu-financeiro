import { getCreditTransactionCardRef } from "./cardRefs";
import {
  getCurrentOpenInvoiceMonth,
  getStoredInvoiceMonth,
} from "./invoiceIdentity";
import { roundMoney } from "./invoiceStatus";

type CardLimitTransaction = {
  id?: string | number;
  tipo?: string;
  valor?: number;
  data?: string;
  parcelamentoFaturaId?: string;
  payload?: any;
  [key: string]: any;
};

type CardLimitPayment = {
  cartaoId?: string;
  cicloKey?: string;
  valor?: number;
  [key: string]: any;
};

type CardLimitManualStatus = {
  cartaoId?: string;
  cicloKey?: string;
  statusManual?: string;
  [key: string]: any;
};

type CardInvoiceInstallment = {
  id?: string;
  cartaoId?: string;
  [key: string]: any;
};

export type CardLimitInvoiceBalance = {
  invoiceMonth: string;
  total: number;
  paid: number;
  status: string;
  committed: number;
};

const MONTH_KEY_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

const normalizeDay = (value: unknown, fallback: number) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(1, Math.min(31, Math.trunc(parsed)));
};

const formatMonthKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

export const getCardLimitTransactionInvoiceMonth = ({
  transaction,
  closingDay,
  dueDay,
}: {
  transaction: CardLimitTransaction;
  closingDay: number;
  dueDay: number;
}) => {
  const storedMonth = getStoredInvoiceMonth(transaction);
  if (storedMonth) return storedMonth;

  const rawDate = String(transaction?.data ?? "").trim();
  const match = rawDate.match(DATE_PATTERN);
  if (!match) return "";

  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const day = Number(match[3]);
  const safeClosingDay = normalizeDay(closingDay, 1);
  const safeDueDay = normalizeDay(dueDay, 10);
  const lastDayOfMonth = new Date(year, monthIndex + 1, 0).getDate();
  const effectiveClosingDay = Math.min(safeClosingDay, lastDayOfMonth);
  const invoiceMonth = new Date(year, monthIndex, 1, 12, 0, 0, 0);

  // O próprio dia de fechamento ainda pertence à fatura atual.
  if (day > effectiveClosingDay) invoiceMonth.setMonth(invoiceMonth.getMonth() + 1);

  // Quando o vencimento vem antes do fechamento, a competência é o mês seguinte.
  if (safeDueDay <= safeClosingDay) invoiceMonth.setMonth(invoiceMonth.getMonth() + 1);

  return formatMonthKey(invoiceMonth);
};

export const getCardLimitInvoiceMonthFromCycleKey = (
  rawCycleKey: unknown,
  dueDay: number
) => {
  const cycleKey = String(rawCycleKey ?? "").trim();
  if (MONTH_KEY_PATTERN.test(cycleKey)) return cycleKey;

  const parts = cycleKey.split("__");
  const endMatch = String(parts[parts.length - 1] ?? "").match(DATE_PATTERN);
  if (!endMatch) return "";

  const year = Number(endMatch[1]);
  const monthIndex = Number(endMatch[2]) - 1;
  const cycleClosingDay = Number(endMatch[3]);
  const safeDueDay = normalizeDay(dueDay, 10);
  const invoiceMonth = new Date(year, monthIndex, 1, 12, 0, 0, 0);

  if (safeDueDay <= cycleClosingDay) invoiceMonth.setMonth(invoiceMonth.getMonth() + 1);

  return formatMonthKey(invoiceMonth);
};

export const getTransactionsCommittedToCard = ({
  cardId,
  transactions,
  invoiceInstallments,
}: {
  cardId: string;
  transactions: CardLimitTransaction[];
  invoiceInstallments?: CardInvoiceInstallment[];
}) => {
  const safeCardId = String(cardId ?? "").trim();
  if (!safeCardId) return [];

  const installmentIds = new Set(
    (invoiceInstallments ?? [])
      .filter((item) => String(item?.cartaoId ?? "").trim() === safeCardId)
      .map((item) => String(item?.id ?? "").trim())
      .filter(Boolean)
  );

  return (transactions ?? []).filter((transaction) => {
    const type = String(transaction?.tipo ?? "").trim().toLowerCase();
    const directCardTransaction =
      type === "cartao_credito" &&
      getCreditTransactionCardRef(transaction) === safeCardId;

    const installmentId = String(
      transaction?.parcelamentoFaturaId ??
        transaction?.payload?.parcelamentoFaturaId ??
        ""
    ).trim();
    const invoiceInstallmentTransaction =
      Boolean(installmentId) && installmentIds.has(installmentId);

    return directCardTransaction || invoiceInstallmentTransaction;
  });
};

const normalizeManualStatus = (value: unknown) =>
  String(value ?? "").trim().toLowerCase();

const isPaidStatus = (status: string) =>
  status === "paga" ||
  status === "pago" ||
  status === "quitada" ||
  status === "quitado";

const isInstallmentStatus = (status: string) =>
  status === "parcelada" || status === "parcelado";

const isFutureInstallmentCommitment = (
  transaction: CardLimitTransaction,
  invoiceInstallmentIds: Set<string>
) => {
  const installmentId = String(
    transaction?.parcelamentoFaturaId ??
      transaction?.payload?.parcelamentoFaturaId ??
      ""
  ).trim();
  if (installmentId && invoiceInstallmentIds.has(installmentId)) return true;

  const currentInstallment = Number(
    transaction?.parcelaAtual ?? transaction?.payload?.parcelaAtual
  );
  const totalInstallments = Number(
    transaction?.totalParcelas ?? transaction?.payload?.totalParcelas
  );

  return (
    Number.isFinite(currentInstallment) &&
    currentInstallment >= 1 &&
    Number.isFinite(totalInstallments) &&
    totalInstallments > 1
  );
};

const parseReferenceDate = (value: string | Date | undefined) => {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return new Date(value.getTime());
  }

  const raw = String(value ?? "").trim();
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(raw)
    ? new Date(`${raw}T12:00:00`)
    : new Date(raw);

  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
};

export const calculateCardAvailableLimit = ({
  limit,
  cardId,
  closingDay,
  dueDay,
  transactions,
  payments,
  manualStatuses,
  invoiceInstallments,
  today,
}: {
  limit: number;
  cardId: string;
  closingDay: number;
  dueDay: number;
  transactions: CardLimitTransaction[];
  payments: CardLimitPayment[];
  manualStatuses: CardLimitManualStatus[];
  invoiceInstallments?: CardInvoiceInstallment[];
  today?: string | Date;
}) => {
  const safeCardId = String(cardId ?? "").trim();
  const invoiceInstallmentIds = new Set(
    (invoiceInstallments ?? [])
      .filter((item) => String(item?.cartaoId ?? "").trim() === safeCardId)
      .map((item) => String(item?.id ?? "").trim())
      .filter(Boolean)
  );
  const currentOpenInvoiceMonth = getCurrentOpenInvoiceMonth({
    today: parseReferenceDate(today),
    diaFechamento: closingDay,
    diaVencimento: dueDay,
  });
  const totalsByInvoice = new Map<
    string,
    { total: number; paid: number; status: string }
  >();

  const ensureInvoice = (invoiceMonth: string) => {
    const current = totalsByInvoice.get(invoiceMonth) ?? {
      total: 0,
      paid: 0,
      status: "",
    };
    totalsByInvoice.set(invoiceMonth, current);
    return current;
  };

  getTransactionsCommittedToCard({
    cardId: safeCardId,
    transactions,
    invoiceInstallments,
  }).forEach((transaction) => {
    const invoiceMonth = getCardLimitTransactionInvoiceMonth({
      transaction,
      closingDay,
      dueDay,
    });
    if (!invoiceMonth) return;

    // Mensalidades/assinaturas futuras ainda não foram efetivamente cobradas
    // pelo cartão. Compras parceladas, por outro lado, comprometem o limite
    // desde a compra e por isso suas parcelas futuras continuam entrando.
    if (
      invoiceMonth > currentOpenInvoiceMonth &&
      !isFutureInstallmentCommitment(transaction, invoiceInstallmentIds)
    ) {
      return;
    }

    const current = ensureInvoice(invoiceMonth);
    current.total = roundMoney(
      current.total + Math.abs(Number(transaction?.valor) || 0)
    );
  });

  (payments ?? []).forEach((payment) => {
    if (String(payment?.cartaoId ?? "").trim() !== safeCardId) return;

    const invoiceMonth = getCardLimitInvoiceMonthFromCycleKey(
      payment?.cicloKey,
      dueDay
    );
    if (!invoiceMonth) return;

    const current = ensureInvoice(invoiceMonth);
    current.paid = roundMoney(
      current.paid + Math.abs(Number(payment?.valor) || 0)
    );
  });

  (manualStatuses ?? []).forEach((manualStatus) => {
    if (String(manualStatus?.cartaoId ?? "").trim() !== safeCardId) return;

    const invoiceMonth = getCardLimitInvoiceMonthFromCycleKey(
      manualStatus?.cicloKey,
      dueDay
    );
    if (!invoiceMonth) return;

    ensureInvoice(invoiceMonth).status = normalizeManualStatus(
      manualStatus?.statusManual ??
        manualStatus?.status ??
        manualStatus?.payload?.statusManual
    );
  });

  const invoices: CardLimitInvoiceBalance[] = Array.from(
    totalsByInvoice.entries()
  )
    .map(([invoiceMonth, info]) => {
      const total = roundMoney(Math.max(0, Number(info.total) || 0));
      const paid = roundMoney(Math.max(0, Number(info.paid) || 0));
      const status = normalizeManualStatus(info.status);
      const committed =
        isPaidStatus(status) || isInstallmentStatus(status)
          ? 0
          : roundMoney(Math.max(0, total - paid));

      return { invoiceMonth, total, paid, status, committed };
    })
    .sort((a, b) => a.invoiceMonth.localeCompare(b.invoiceMonth));

  const committed = roundMoney(
    invoices.reduce((sum, invoice) => sum + invoice.committed, 0)
  );
  const safeLimit = roundMoney(Math.max(0, Number(limit) || 0));
  const available = roundMoney(Math.max(0, safeLimit - committed));

  return {
    limit: safeLimit,
    committed,
    available,
    invoices,
  };
};
