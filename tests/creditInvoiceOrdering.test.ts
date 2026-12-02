import test from "node:test";
import assert from "node:assert/strict";
import { sortCreditTransactionsByDateAscending } from "../src/app/credit/logic/creditTransactions";

const makeTransaction = (
  id: string,
  data: string,
  criadoEm: number
) => ({
  id,
  tipo: "cartao_credito" as const,
  cartaoId: "card-a",
  data,
  criadoEm,
  descricao: id,
  valor: -10,
});

test("fatura exibe lancamentos por data crescente antes da paginacao", () => {
  const transactions = [
    makeTransaction("day-28", "2026-12-28", 28),
    makeTransaction("day-01", "2026-12-01", 1),
    makeTransaction("day-15", "2026-12-15", 15),
    makeTransaction("day-02", "2026-12-02", 2),
  ];

  const ordered = sortCreditTransactionsByDateAscending(transactions);

  assert.deepEqual(
    ordered.map((tx) => tx.id),
    ["day-01", "day-02", "day-15", "day-28"]
  );
  assert.deepEqual(transactions.map((tx) => tx.id), [
    "day-28",
    "day-01",
    "day-15",
    "day-02",
  ]);
});

test("lancamentos do mesmo dia mantem ordem cronologica e estavel", () => {
  const ordered = sortCreditTransactionsByDateAscending([
    makeTransaction("third", "2026-12-01", 300),
    makeTransaction("second", "2026-12-01", 200),
    makeTransaction("first", "2026-12-01", 100),
  ]);

  assert.deepEqual(ordered.map((tx) => tx.id), ["first", "second", "third"]);
});

test("primeira pagina recebe as dez datas mais antigas da fatura", () => {
  const transactions = Array.from({ length: 18 }, (_, index) => {
    const day = String(index + 1).padStart(2, "0");
    return makeTransaction(`day-${day}`, `2026-12-${day}`, index + 1);
  }).reverse();

  const firstPage = sortCreditTransactionsByDateAscending(transactions).slice(0, 10);

  assert.deepEqual(
    firstPage.map((tx) => tx.data),
    Array.from({ length: 10 }, (_, index) =>
      `2026-12-${String(index + 1).padStart(2, "0")}`
    )
  );
});
