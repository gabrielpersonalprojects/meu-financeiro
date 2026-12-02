import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateCardAvailableLimit,
  getCardLimitInvoiceMonthFromCycleKey,
  getCardLimitTransactionInvoiceMonth,
} from "../src/app/credit/logic/cardAvailableLimit";

const cardId = "nubank-pj";
const base = {
  cardId,
  closingDay: 31,
  dueDay: 7,
  today: "2026-12-02",
  payments: [],
  manualStatuses: [],
  invoiceInstallments: [],
};

const purchase = (
  id: string,
  value: number,
  invoiceMonth: string,
  extra: Record<string, unknown> = {}
) => ({
  id,
  tipo: "cartao_credito",
  cartaoId: cardId,
  data: `${invoiceMonth}-01`,
  valor: -value,
  faturaMes: invoiceMonth,
  ...extra,
});

test("faturas pagas por status historico liberam o limite do cartao", () => {
  const result = calculateCardAvailableLimit({
    ...base,
    limit: 19_200,
    transactions: [
      purchase("old", 15_000, "2026-12"),
      purchase("current", 4_105.13, "2027-01"),
      purchase("future", 3_000, "2027-02", {
        parcelaAtual: 2,
        totalParcelas: 3,
      }),
    ],
    manualStatuses: [
      {
        cartaoId: cardId,
        cicloKey: `${cardId}__2026-11-01__2026-11-30`,
        statusManual: "paga",
      },
    ],
  });

  assert.equal(result.committed, 7_105.13);
  assert.equal(result.available, 12_094.87);
  assert.equal(
    result.invoices.find((invoice) => invoice.invoiceMonth === "2026-12")
      ?.committed,
    0
  );
});

test("pagamento parcial libera apenas o valor efetivamente pago", () => {
  const result = calculateCardAvailableLimit({
    ...base,
    limit: 10_000,
    transactions: [purchase("current", 5_000, "2027-01")],
    payments: [
      {
        cartaoId: cardId,
        cicloKey: `${cardId}__2026-12-01__2026-12-31`,
        valor: 2_000,
      },
    ],
  });

  assert.equal(result.committed, 3_000);
  assert.equal(result.available, 7_000);
});

test("cartao sem faturas pagas preserva o calculo de compromissos atual", () => {
  const result = calculateCardAvailableLimit({
    ...base,
    limit: 11_250,
    transactions: [purchase("pf-total", 6_370.65, "2027-01")],
  });

  assert.equal(result.committed, 6_370.65);
  assert.equal(result.available, 4_879.35);
});

test("fatura parcelada sai do limite e suas novas parcelas continuam comprometidas", () => {
  const installmentId = "agreement-1";
  const result = calculateCardAvailableLimit({
    ...base,
    limit: 10_000,
    transactions: [
      purchase("original-invoice", 6_000, "2026-12"),
      {
        id: "agreement-installment",
        tipo: "despesa",
        data: "2027-01-31",
        valor: -1_000,
        faturaMes: "2027-02",
        parcelamentoFaturaId: installmentId,
      },
    ],
    manualStatuses: [
      {
        cartaoId: cardId,
        cicloKey: `${cardId}__2026-11-01__2026-11-30`,
        statusManual: "parcelada",
      },
    ],
    invoiceInstallments: [{ id: installmentId, cartaoId: cardId }],
  });

  assert.equal(result.committed, 1_000);
  assert.equal(result.available, 9_000);
});

test("fechamento 31 usa o ultimo dia real sem deslocar duas parcelas para o mesmo mes", () => {
  assert.equal(
    getCardLimitTransactionInvoiceMonth({
      transaction: { data: "2026-11-30" },
      closingDay: 31,
      dueDay: 7,
    }),
    "2026-12"
  );
  assert.equal(
    getCardLimitTransactionInvoiceMonth({
      transaction: { data: "2026-12-31" },
      closingDay: 31,
      dueDay: 7,
    }),
    "2027-01"
  );
  assert.equal(
    getCardLimitInvoiceMonthFromCycleKey(
      `${cardId}__2026-12-01__2026-12-31`,
      7
    ),
    "2027-01"
  );
});

test("mensalidades recorrentes futuras ainda nao consomem limite do cartao", () => {
  const result = calculateCardAvailableLimit({
    ...base,
    limit: 19_200,
    transactions: [
      purchase("current-subscription", 112.76, "2027-01", {
        isRecorrente: true,
        recurrenceKind: "monthly",
      }),
      purchase("future-subscription", 112.76, "2027-02", {
        isRecorrente: true,
        recurrenceKind: "monthly",
      }),
      purchase("later-subscription", 112.76, "2027-03", {
        isRecorrente: true,
        recurrenceKind: "monthly",
      }),
    ],
  });

  assert.equal(result.committed, 112.76);
  assert.equal(result.available, 19_087.24);
});

test("parcelas futuras de compras continuam comprometendo o limite", () => {
  const result = calculateCardAvailableLimit({
    ...base,
    limit: 10_000,
    transactions: [
      purchase("installment-1", 1_000, "2027-01", {
        parcelaAtual: 1,
        totalParcelas: 3,
      }),
      purchase("installment-2", 1_000, "2027-02", {
        parcelaAtual: 2,
        totalParcelas: 3,
      }),
      purchase("installment-3", 1_000, "2027-03", {
        parcelaAtual: 3,
        totalParcelas: 3,
      }),
    ],
  });

  assert.equal(result.committed, 3_000);
  assert.equal(result.available, 7_000);
});
