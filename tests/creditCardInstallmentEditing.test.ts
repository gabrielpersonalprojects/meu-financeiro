import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  addMonthsToIsoDateClamped,
  applyEditToTransactions,
  canEditCreditCardTransactionDate,
  getCreditCardDateUpdates,
  getEditTargetIds,
} from "../src/app/transactions/useTransactionActions";

const installments: any[] = [1, 2, 3, 4].map((number) => ({
  id: `installment-${number}`,
  tipo: "cartao_credito",
  cartaoId: "card-a",
  data: new Date(2026, 9 + number - 1, 10, 12).toISOString().slice(0, 10),
  descricao: `Loja (${number}/4)`,
  valor: -100,
  parcelaAtual: number,
  totalParcelas: 4,
  payload: { recorrenciaId: "series-a" },
}));

test("edita somente a parcela selecionada quando futuras nao sao marcadas", () => {
  const result = applyEditToTransactions(
    installments as any,
    installments[1] as any,
    75,
    "Loja",
    false,
    installments[1].data,
    "Compras"
  );

  assert.deepEqual(result.map((tx: any) => tx.valor), [-100, -75, -100, -100]);
});

test("edita a parcela selecionada e as futuras preservando as anteriores", () => {
  const result = applyEditToTransactions(
    installments as any,
    installments[1] as any,
    75,
    "Loja ajustada",
    true,
    installments[1].data,
    "Compras"
  );

  assert.deepEqual(result.map((tx: any) => tx.valor), [-100, -75, -75, -75]);
  assert.deepEqual(
    result.map((tx: any) => tx.descricao),
    ["Loja (1/4)", "Loja ajustada (2/4)", "Loja ajustada (3/4)", "Loja ajustada (4/4)"]
  );
});

test("reconhece recorrencia armazenada somente no payload", () => {
  assert.deepEqual(
    getEditTargetIds(installments as any, installments[2] as any, true),
    ["installment-3", "installment-4"]
  );
});

test("nao mistura parcelas de outro cartao mesmo com recorrencia repetida", () => {
  const otherCard = {
    ...installments[3],
    id: "other-card-installment",
    cartaoId: "card-b",
  };

  assert.deepEqual(
    getEditTargetIds(
      [...installments, otherCard] as any,
      installments[1] as any,
      true
    ),
    ["installment-2", "installment-3", "installment-4"]
  );
});

test("dashboard libera edicao de compra parcelada sem enfraquecer bloqueios da fatura", () => {
  const source = readFileSync(
    path.join(process.cwd(), "src/app/credit/CreditDashboard.tsx"),
    "utf8"
  );

  const editRules = source.match(/const podeEditarCompra\s*=([\s\S]*?)podeAlterarCompraNoCiclo\(t\);/g) ?? [];
  assert.equal(editRules.length, 2);
  for (const rule of editRules) {
    assert.doesNotMatch(rule, /!isParcelado/);
    assert.match(rule, /!isParcelaDeAcordoFatura/);
    assert.match(rule, /!isTransacaoOriginalDaFaturaParcelada/);
    assert.match(rule, /podeAlterarCompraNoCiclo/);
  }
});

test("modal oferece escolha explicita entre parcela atual e futuras", () => {
  const source = readFileSync(path.join(process.cwd(), "src/App.tsx"), "utf8");
  assert.match(source, /Atualizar esta parcela e as próximas/);
  assert.match(source, /Parcelas anteriores não serão alteradas/);
  assert.match(source, /getTransactionRecurrenceId\(editingTransaction\)/);
});

test("calcula as datas mensais a partir da primeira parcela sem estourar o mes", () => {
  assert.equal(addMonthsToIsoDateClamped("2027-01-31", 1), "2027-02-28");
  assert.equal(addMonthsToIsoDateClamped("2027-01-31", 2), "2027-03-31");
});

test("alterar a data da parcela 1 reposiciona toda a serie sem alterar os demais campos", () => {
  const firstDate = "2027-01-31";
  const result = applyEditToTransactions(
    installments as any,
    installments[0] as any,
    75,
    "Loja ajustada",
    false,
    firstDate,
    "Compras"
  );

  assert.deepEqual(
    result.map((tx: any) => tx.data),
    ["2027-01-31", "2027-02-28", "2027-03-31", "2027-04-30"]
  );
  assert.deepEqual(result.map((tx: any) => tx.valor), [-75, -100, -100, -100]);
  assert.deepEqual(
    result.map((tx: any) => tx.descricao),
    ["Loja ajustada (1/4)", "Loja (2/4)", "Loja (3/4)", "Loja (4/4)"]
  );
});

test("plano de datas inclui todas as parcelas oficiais da serie", () => {
  const updates = getCreditCardDateUpdates(
    installments as any,
    installments[0] as any,
    "2026-11-30"
  );

  assert.deepEqual(Array.from(updates.entries()), [
    ["installment-1", "2026-11-30"],
    ["installment-2", "2026-12-30"],
    ["installment-3", "2027-01-30"],
    ["installment-4", "2027-02-28"],
  ]);
});

test("bloqueia mudanca de data a partir da parcela 2 tambem na regra de persistencia", () => {
  assert.equal(canEditCreditCardTransactionDate(installments[1]), false);

  const result = applyEditToTransactions(
    installments as any,
    installments[1] as any,
    75,
    "Loja",
    false,
    "2026-12-20",
    "Compras"
  );

  assert.equal(result[1].data, installments[1].data);
  assert.equal(getCreditCardDateUpdates(
    installments as any,
    installments[1] as any,
    "2026-12-20"
  ).size, 0);
});

test("compra comum de cartao continua permitindo editar a propria data", () => {
  const purchase: any = {
    id: "single-card-purchase",
    tipo: "cartao_credito",
    cartaoId: "card-a",
    data: "2026-12-07",
    descricao: "Compra comum",
    valor: -50,
  };

  assert.equal(canEditCreditCardTransactionDate(purchase), true);

  const result = applyEditToTransactions(
    [purchase] as any,
    purchase,
    50,
    "Compra comum",
    false,
    "2026-11-30",
    "Compras"
  );

  assert.equal(result[0].data, "2026-11-30");
});

test("modal explica a trava e exige confirmacao para realocar o parcelamento", () => {
  const source = readFileSync(path.join(process.cwd(), "src/App.tsx"), "utf8");

  assert.match(source, /Para corrigir a data, edite a parcela 1\./);
  assert.match(source, /Realocar parcelamento\?/);
  assert.match(source, /Realocar parcelas/);
  assert.match(source, /todas as parcelas serão\s*reposicionadas nas faturas corretas/);
  assert.match(source, /getCreditCardDateUpdates/);
});
