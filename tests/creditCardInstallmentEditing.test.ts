import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  applyEditToTransactions,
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
