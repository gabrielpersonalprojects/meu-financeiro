import { memo, useState } from "react";

export type AccountFieldsDraft = {
  banco: string;
  numeroConta: string;
  numeroAgencia: string;
  saldoInicial: string;
};

type BufferedAccountFieldsProps = {
  initialDraft: AccountFieldsDraft;
  editing: boolean;
  onDraftChange: (draft: AccountFieldsDraft) => void;
};

const formatBRLFromAnyInput = (raw: string) => {
  const digits = String(raw || "").replace(/\D/g, "");
  const cents = Number(digits || "0");

  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
};

function BufferedAccountFieldsComponent({
  initialDraft,
  editing,
  onDraftChange,
}: BufferedAccountFieldsProps) {
  const [draft, setDraft] = useState(initialDraft);

  const updateDraft = (patch: Partial<AccountFieldsDraft>) => {
    setDraft((previous) => {
      const next = { ...previous, ...patch };
      onDraftChange(next);
      return next;
    });
  };

  return (
    <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
      <div className="md:col-span-1">
        <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500 dark:text-slate-400">
          Banco <span className="text-violet-600 dark:text-violet-400">*</span>
        </label>
        <input
          value={draft.banco}
          onChange={(event) =>
            updateDraft({
              banco: event.target.value.replace(/[^a-zA-Z0-9À-ÿ\s]/g, ""),
            })
          }
          placeholder="Ex: Nubank"
          className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-100"
        />
      </div>

      <div className="md:col-span-1">
        <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500 dark:text-slate-400">
          Nº Conta
        </label>
        <input
          value={draft.numeroConta}
          onChange={(event) =>
            updateDraft({ numeroConta: event.target.value.replace(/\D/g, "") })
          }
          inputMode="numeric"
          pattern="[0-9]*"
          placeholder="12345-6"
          className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-100"
        />
      </div>

      <div className="max-w-[170px] md:col-span-1">
        <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500 dark:text-slate-400">
          Nº Agência
        </label>
        <input
          value={draft.numeroAgencia}
          onChange={(event) =>
            updateDraft({ numeroAgencia: event.target.value.replace(/\D/g, "") })
          }
          inputMode="numeric"
          pattern="[0-9]*"
          placeholder="0001"
          className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-100"
        />
      </div>

      <div className="mt-2 max-w-[160px] md:col-span-1">
        <label className="mb-2 block text-xs font-bold uppercase text-slate-500 dark:text-slate-400">
          Saldo inicial
        </label>

        <input
          value={draft.saldoInicial}
          onChange={(event) =>
            updateDraft({
              saldoInicial: formatBRLFromAnyInput(event.target.value),
            })
          }
          onFocus={(event) => !editing && event.currentTarget.select()}
          onClick={(event) => !editing && event.currentTarget.select()}
          placeholder="R$ 0,00"
          inputMode="numeric"
          readOnly={editing}
          className={`w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900/40 dark:text-white ${
            editing ? "cursor-not-allowed opacity-80" : ""
          }`}
        />

        {!editing ? (
          <p className="mt-1.5 whitespace-nowrap text-[12px] leading-4 text-rose-500">
            Este &quot;Saldo Inicial&quot; não poderá ser editado depois.
          </p>
        ) : null}
      </div>
    </div>
  );
}

export const BufferedAccountFields = memo(BufferedAccountFieldsComponent);
