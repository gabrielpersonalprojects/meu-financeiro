import test from "node:test";
import assert from "node:assert/strict";
import {
  buildInvoiceMonthMigrationPlan,
  getCurrentOpenInvoiceMonth,
  resolveInvoiceCycleKey,
} from "../src/app/credit/logic/invoiceIdentity";
import { getCreditCardTransactionsByInvoiceMonth } from "../src/app/credit/logic/creditTransactions";

const cardId = "sams";

test("preserva o mes historico armazenado mesmo apos alterar o fechamento", () => {
  const transaction: any = {
    id: "old-purchase",
    tipo: "cartao_credito",
    cartaoId: cardId,
    data: "2026-11-24",
    valor: -100,
    payload: { faturaMes: "2026-12" },
  };

  const result = getCreditCardTransactionsByInvoiceMonth({
    transactions: [transaction],
    cartaoId: cardId,
    monthKey: "2026-12",
    diaFechamento: 29,
    diaVencimento: 3,
  });
  assert.deepEqual(result.map((item) => item.id), ["old-purchase"]);
});

test("mudanca no dia 30 congela faturas anteriores e recalcula somente a aberta e futuras", () => {
  assert.equal(
    getCurrentOpenInvoiceMonth({
      today: new Date(2026, 10, 30, 12),
      diaFechamento: 23,
      diaVencimento: 3,
    }),
    "2027-01"
  );

  const plan = buildInvoiceMonthMigrationPlan({
    transactions: [
      { id: "historical", tipo: "cartao_credito", cartaoId: cardId, data: "2026-11-20", payload: {} },
      { id: "open", tipo: "cartao_credito", cartaoId: cardId, data: "2026-11-30", payload: {} },
    ],
    cardId,
    oldClosingDay: 23,
    oldDueDay: 3,
    newClosingDay: 29,
    newDueDay: 3,
    today: new Date(2026, 10, 30, 12),
  });

  assert.deepEqual(
    plan.map(({ transaction, targetMonth, historical }) => ({
      id: transaction.id,
      targetMonth,
      historical,
    })),
    [
      { id: "historical", targetMonth: "2026-12", historical: true },
      { id: "open", targetMonth: "2027-01", historical: false },
    ]
  );
});

test("reutiliza a chave historica que contem o pagamento da fatura", () => {
  const oldCycleKey = "sams__2026-10-24__2026-11-23";
  const newCycleKey = "sams__2026-10-30__2026-11-29";
  assert.equal(
    resolveInvoiceCycleKey({
      cardId,
      invoiceMonth: "2026-12",
      calculatedCycleKey: newCycleKey,
      payments: [{ cartaoId: cardId, cicloKey: oldCycleKey, valor: 500 }],
      manualStatuses: [],
      dueDay: 3,
    }),
    oldCycleKey
  );
});
