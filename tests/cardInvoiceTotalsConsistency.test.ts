import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { CreditTransactionUI } from "../src/app/credit/types";
import { getInvoiceMonthKeyForTransaction } from "../src/app/credit/logic/cardCycles";
import {
  getCreditCardInvoiceTotalsByMonth,
  getCreditCardTransactionsByInvoiceMonth,
  sumCreditTransactionsAbs,
} from "../src/app/credit/logic/creditTransactions";
import { resolveInvoiceCycleKey } from "../src/app/credit/logic/invoiceIdentity";
import {
  getInvoicePaymentsByCycle,
  getInvoiceRemainingBalance,
  sumInvoicePayments,
} from "../src/app/credit/logic/invoicePayments";

const card = { cartaoId: "nubank-pj", diaFechamento: 31, diaVencimento: 7 };
const monthKey = "2027-01";
const tx = (id: string, data: string, valor: number, extra: Partial<CreditTransactionUI> = {}): CreditTransactionUI => ({
  id, tipo: "cartao_credito", cartaoId: card.cartaoId, data, valor, ...extra,
});

test("Nubank PJ: parcela de 995,24 pertence a competencia salva e ambos os cartoes somam 4.878,08", () => {
  const transactions = [
    tx("demais-lancamentos", "2026-12-15", -3882.84),
    tx("jim-com-5-de-6", "2026-11-30", -995.24, { faturaMes: monthKey, parcelaAtual: 5, totalParcelas: 6 }),
    tx("outra-fatura", "2027-01-15", -995.24, { faturaMes: "2027-02" }),
    tx("nubank-pf", "2026-12-15", -400, { cartaoId: "nubank-pf" }),
  ];
  assert.equal(getInvoiceMonthKeyForTransaction({
    iso: "2026-11-30", diaFechamento: 31, diaVencimento: 7,
  }), "2026-12");
  const expanded = getCreditCardTransactionsByInvoiceMonth({ ...card, transactions, monthKey });
  const minimized = getCreditCardInvoiceTotalsByMonth({ ...card, transactions });
  assert.deepEqual(expanded.map((item) => item.id), ["demais-lancamentos", "jim-com-5-de-6"]);
  assert.equal(sumCreditTransactionsAbs(expanded), 4878.08);
  assert.equal(minimized.get(monthKey), 4878.08);
  assert.equal(minimized.has("2026-12"), false);
  assert.equal(minimized.get("2027-02"), 995.24);
});

test("agrupamento descobre competencias historicas salvas no payload e usa o mesmo fallback do expandido", () => {
  const transactions = [
    tx("historica", "2026-12-20", -10, { payload: { faturaMes: "2026-11" } }),
    tx("sem-competencia", "2026-12-31", -20),
    tx("conta-bancaria", "2026-12-20", -999, { tipo: "despesa" }),
    tx("data-invalida", "", -999, { faturaMes: "2027-01" }),
  ];
  const totals = getCreditCardInvoiceTotalsByMonth({ ...card, transactions });
  assert.deepEqual([...totals], [["2026-11", 10], ["2027-02", 20]]);
  for (const [month, total] of totals) {
    assert.equal(total, sumCreditTransactionsAbs(getCreditCardTransactionsByInvoiceMonth({
      ...card, transactions, monthKey: month,
    })));
  }
  assert.equal(getCreditCardInvoiceTotalsByMonth({ ...card, transactions: [] }).size, 0);
});

test("saldo da mesma competencia desconta apenas seus pagamentos, inclusive chave historica", () => {
  const transactions = [tx("compra", "2026-11-30", -4878.08, { faturaMes: monthKey })];
  const legacyKey = "nubank-pj__2026-11-30__2026-12-29";
  const calculatedKey = "nubank-pj__2026-12-01__2026-12-31";
  const payments = [
    { id: "p1", cartaoId: card.cartaoId, cicloKey: legacyKey, dataPagamento: "2026-12-30", valor: 1000 },
    { id: "p2", cartaoId: "nubank-pf", cicloKey: legacyKey, dataPagamento: "2026-12-30", valor: 2000 },
    { id: "p3", cartaoId: card.cartaoId, cicloKey: "nubank-pj__2026-10-30__2026-11-29", dataPagamento: "2026-12-10", valor: 700 },
  ];
  const cycleKey = resolveInvoiceCycleKey({
    cardId: card.cartaoId, invoiceMonth: monthKey, calculatedCycleKey: calculatedKey,
    payments, manualStatuses: [], dueDay: card.diaVencimento,
  });
  assert.equal(cycleKey, legacyKey);
  const paidTotal = sumInvoicePayments(getInvoicePaymentsByCycle({ payments, cartaoId: card.cartaoId, cicloKey: cycleKey }));
  const miniTotal = getCreditCardInvoiceTotalsByMonth({ ...card, transactions }).get(monthKey) ?? 0;
  const expandedTotal = sumCreditTransactionsAbs(getCreditCardTransactionsByInvoiceMonth({ ...card, transactions, monthKey }));
  assert.equal(paidTotal, 1000);
  assert.equal(getInvoiceRemainingBalance({ invoiceTotal: miniTotal, paidTotal }), 3878.08);
  assert.equal(getInvoiceRemainingBalance({ invoiceTotal: expandedTotal, paidTotal }), 3878.08);
});

test("a lista de cartoes e o mini-card usam o agrupamento canonico, sem recalcular o mes pela data", () => {
  const app = readFileSync("src/App.tsx", "utf8");
  const mini = app.slice(app.indexOf("{paginatedCreditCards.map((c) => {"), app.indexOf("const miniCardDueLabel ="));
  const ordering = app.slice(app.indexOf("const orderedCreditCards = useMemo"), app.indexOf("const totalCreditCardsPages ="));
  assert.match(mini, /getCreditCardInvoiceTotalsByMonth\(/);
  assert.match(mini, /const totalFatura = totaisPorCiclo\.get\(cicloBase\)\?\.total/);
  assert.match(mini, /const cicloKeyAtual = resolveInvoiceCycleKey\(/);
  assert.match(mini, /const emAberto = getInvoiceRemainingBalance\(/);
  assert.match(ordering, /getCreditCardInvoiceTotalsByMonth\(/);
  assert.doesNotMatch(mini + ordering, /getInvoiceMonthKeyForTransaction\(/);
  const expanded = readFileSync("src/app/credit/CreditDashboard.tsx", "utf8");
  assert.match(expanded, /getCreditCardTransactionsByInvoiceMonth\(/);
  assert.match(expanded, /resolveInvoiceCycleKey\(/);
});
