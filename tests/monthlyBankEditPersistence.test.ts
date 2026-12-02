import assert from "node:assert/strict";
import test from "node:test";

import {
  buildTransactionEditPersistenceUpdate,
  findRecurringOccurrenceCollision,
  persistTransactionEditsSequentially,
} from "../src/app/transactions/editPersistence";
import { applyEditToTransactions } from "../src/app/transactions/useTransactionActions";

test("edicao mensal bancaria preserva integralmente a conta PJ e o payload", () => {
  const update = buildTransactionEditPersistenceUpdate({
    transaction: {
      tipo: "receita",
      valor: 29.9,
      data: "2026-11-29",
      descricao: "Stripe",
      categoria: "FluxMoney",
      pago: true,
      tag: "nao-deve-ir",
      contaId: "conta-pj",
      qualConta: "conta-pj",
      payload: { recorrenciaId: "stripe-mensal" },
    } as any,
  });

  assert.deepEqual(update, {
    valor: 29.9,
    data: "2026-11-29",
    descricao: "Stripe",
    categoria: "FluxMoney",
    pago: true,
  });
  assert.equal("conta_id" in update, false);
  assert.equal("qual_conta" in update, false);
  assert.equal("payload" in update, false);
});

test("edicao de cartao continua persistindo tag e metadados da fatura", () => {
  const update = buildTransactionEditPersistenceUpdate({
    transaction: {
      tipo: "cartao_credito",
      valor: -100,
      data: "2026-12-01",
      descricao: "Compra",
      categoria: "Compras",
      tag: "PJ",
      pago: false,
    },
    creditCardPayload: {
      recorrenciaId: "cartao-serie",
      faturaMes: "2027-01",
    },
  });

  assert.deepEqual(update, {
    valor: -100,
    data: "2026-12-01",
    descricao: "Compra",
    categoria: "Compras",
    pago: false,
    tag: "PJ",
    payload: {
      recorrenciaId: "cartao-serie",
      faturaMes: "2027-01",
    },
  });
});

test("mensalidade atual e futuras sao salvas em ordem, sem rajada concorrente", async () => {
  const rows = new Map([
    ["atual", { data: "2026-11-29" }],
    ["dezembro", { data: "2026-12-29" }],
    ["janeiro", { data: "2027-01-29" }],
  ]);
  const calls: string[] = [];

  await persistTransactionEditsSequentially({
    transactionIds: ["atual", "dezembro", "janeiro"],
    transactionById: rows,
    persistOne: async (id) => {
      calls.push(id);
    },
  });

  assert.deepEqual(calls, ["atual", "dezembro", "janeiro"]);
});

test("falha interrompe a serie antes de alterar mensalidades posteriores", async () => {
  const rows = new Map([
    ["atual", {}],
    ["dezembro", {}],
    ["janeiro", {}],
  ]);
  const calls: string[] = [];

  await assert.rejects(
    persistTransactionEditsSequentially({
      transactionIds: ["atual", "dezembro", "janeiro"],
      transactionById: rows,
      persistOne: async (id) => {
        calls.push(id);
        if (id === "dezembro") throw new Error("falha simulada");
      },
    }),
    /falha simulada/
  );

  assert.deepEqual(calls, ["atual", "dezembro"]);
});

test("editar somente o valor preserva as datas originais das mensalidades futuras", () => {
  const transactions = [
    {
      id: "atual",
      tipo: "receita",
      valor: 16.67,
      data: "2026-11-29",
      descricao: "Stripe",
      categoria: "FluxMoney",
      contaId: "conta-pj",
      tipoGasto: "fixo",
      recorrenciaId: "stripe-mensal",
      isRecorrente: true,
      payload: { recorrenciaId: "stripe-mensal", isRecorrente: true },
    },
    {
      id: "futura-no-mes",
      tipo: "receita",
      valor: 16.67,
      data: "2026-11-30",
      descricao: "Stripe",
      categoria: "FluxMoney",
      contaId: "conta-pj",
      tipoGasto: "fixo",
      recorrenciaId: "stripe-mensal",
      isRecorrente: true,
      payload: { recorrenciaId: "stripe-mensal", isRecorrente: true },
    },
    {
      id: "dezembro",
      tipo: "receita",
      valor: 16.67,
      data: "2026-12-29",
      descricao: "Stripe",
      categoria: "FluxMoney",
      contaId: "conta-pj",
      tipoGasto: "fixo",
      recorrenciaId: "stripe-mensal",
      isRecorrente: true,
      payload: { recorrenciaId: "stripe-mensal", isRecorrente: true },
    },
  ];

  const result = applyEditToTransactions(
    transactions as any,
    transactions[0] as any,
    20,
    "Stripe",
    true,
    "2026-11-29",
    "FluxMoney"
  );

  assert.deepEqual(
    result.map((transaction: any) => transaction.data),
    ["2026-11-29", "2026-11-30", "2026-12-29"]
  );
  assert.deepEqual(
    result.map((transaction: any) => transaction.valor),
    [20, 20, 20]
  );
  assert.equal(findRecurringOccurrenceCollision(result as any), null);
});

test("detecta conflito de recorrencia antes do primeiro salvamento", () => {
  const collision = findRecurringOccurrenceCollision([
    {
      id: "mensalidade-a",
      tipo: "receita",
      data: "2026-11-29",
      contaId: "conta-pj",
      payload: { recorrenciaId: "stripe-mensal", isRecorrente: true },
    },
    {
      id: "mensalidade-b",
      tipo: "receita",
      data: "2026-11-29",
      contaId: "conta-pj",
      payload: { recorrenciaId: "stripe-mensal", isRecorrente: true },
    },
  ]);

  assert.deepEqual(collision, {
    recurrenceId: "stripe-mensal",
    date: "2026-11-29",
    firstTransactionId: "mensalidade-a",
    secondTransactionId: "mensalidade-b",
  });
});
