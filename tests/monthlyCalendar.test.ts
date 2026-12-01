import test from "node:test";
import assert from "node:assert/strict";
import { addMonthsClamped, buildMonthlyCalendar } from "../src/app/transactions/monthlyCalendar";
import { buildTransactionsFromStatementImportDraft } from "../src/services/statementImportTransactions";

test("dia 31 usa o ultimo dia valido sem transbordar para o mes seguinte", () => {
  assert.equal(addMonthsClamped("2026-10-31", 1), "2026-11-30");
  assert.equal(addMonthsClamped("2026-10-31", 2), "2026-12-31");
  assert.equal(addMonthsClamped("2027-01-31", 1), "2027-02-28");
  assert.equal(addMonthsClamped("2028-01-31", 1), "2028-02-29");
});

test("calendario mensal preserva exatamente uma ocorrencia por mes", () => {
  assert.deepEqual(buildMonthlyCalendar("2026-10-31", 6), [
    "2026-10-31",
    "2026-11-30",
    "2026-12-31",
    "2027-01-31",
    "2027-02-28",
    "2027-03-31",
  ]);
});

test("importacao parcelada do cartao nao joga 31 de novembro para dezembro", () => {
  const transactions = buildTransactionsFromStatementImportDraft({
    selectedCardLabel: "Nubank PJ",
    draftItems: [
      {
        externalRowHash: "row-1",
        sourceHash: "source-1",
        targetId: "card-1",
        mode: "credit_card",
        transactionType: "cartao_credito",
        descricao: "Jim.Com Byte Digital",
        categoria: "Escala Vendas",
        tag: "Escala Vendas",
        valor: 995.24,
        data: "2026-10-31",
        direction: "saida",
        planningType: "parcelado",
        installmentCurrent: 4,
        installmentTotal: 6,
      },
    ],
  });

  assert.deepEqual(
    transactions.map((transaction) => transaction.data),
    ["2026-10-31", "2026-11-30", "2026-12-31"]
  );
  assert.deepEqual(
    transactions.map((transaction: any) => transaction.parcelaAtual),
    [4, 5, 6]
  );
});
