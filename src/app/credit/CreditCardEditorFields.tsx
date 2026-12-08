import { memo, useState } from "react";

export type CreditCardEditorDraft = {
  nome: string;
  emissor: string;
  categoria: string;
  validade: string;
  fechamento: string;
  vencimento: string;
  limiteRaw: string;
  perfil: "pf" | "pj";
  designId: string;
};

export type CreditCardDesign = {
  id: string;
  label: string;
  from: string;
  to: string;
};

export const CREDIT_CARD_DESIGNS: CreditCardDesign[] = [
  { id: "roxo", label: "Roxo", from: "#220055", to: "#4600ac" },
  { id: "laranja", label: "Laranja", from: "#ff6a00", to: "#ffb100" },
  { id: "azul", label: "Azul", from: "#001b5a", to: "#0b4cff" },
  { id: "verde", label: "Verde", from: "#004d3d", to: "#00c389" },
  { id: "preto", label: "Preto", from: "#0b0f1a", to: "#2b2f3a" },
  { id: "pink", label: "Pink", from: "#6d00ff", to: "#ff3d9a" },
  { id: "vermelho", label: "Vermelho", from: "#7f0015", to: "#ff2d55" },
  { id: "amarelo", label: "Amarelo", from: "#b45309", to: "#fde047" },
  { id: "cinza", label: "Cinza", from: "#334155", to: "#94a3b8" },
];

export const createEmptyCreditCardEditorDraft = (): CreditCardEditorDraft => ({
  nome: "",
  emissor: "",
  categoria: "",
  validade: "",
  fechamento: "1",
  vencimento: "10",
  limiteRaw: "",
  perfil: "pf",
  designId: CREDIT_CARD_DESIGNS[0].id,
});

const clampMonth = (value: string) => {
  const number = Number(value);
  if (!Number.isFinite(number)) return value;
  if (number <= 0) return "01";
  if (number > 12) return "12";
  return String(number).padStart(2, "0");
};

const clampDayOfMonth = (value: string) => {
  const number = Number(value);
  if (!Number.isFinite(number)) return value;
  if (number <= 0) return "1";
  if (number > 31) return "31";
  return String(number).padStart(2, "0");
};

const maskDay = (value: string) => {
  const digits = value.replace(/\D/g, "").slice(0, 2);
  if (digits.length < 2) return digits;
  return clampDayOfMonth(digits);
};

const maskExpiration = (value: string) => {
  const digits = value.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) {
    return digits.length === 2 ? clampMonth(digits) : digits;
  }
  return `${clampMonth(digits.slice(0, 2))}/${digits.slice(2, 4)}`;
};

const formatLimit = (rawValue: string) => {
  const digits = rawValue.replace(/\D/g, "");
  if (!digits) return "";
  return `R$ ${Number(digits).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

type CreditCardEditorFieldsProps = {
  initialDraft: CreditCardEditorDraft;
  saving: boolean;
  onCancel: () => void;
  onSave: (draft: CreditCardEditorDraft) => void | Promise<void>;
};

function CreditCardEditorFieldsComponent({
  initialDraft,
  saving,
  onCancel,
  onSave,
}: CreditCardEditorFieldsProps) {
  const [draft, setDraft] = useState(initialDraft);
  const [designOpen, setDesignOpen] = useState(false);

  const updateDraft = (patch: Partial<CreditCardEditorDraft>) => {
    setDraft((previous) => ({ ...previous, ...patch }));
  };

  const selectedDesign =
    CREDIT_CARD_DESIGNS.find((design) => design.id === draft.designId) ??
    CREDIT_CARD_DESIGNS[0];

  return (
    <>
      <div className="space-y-2">
        <div>
          <label className="mb-1 block text-[11px] font-bold uppercase text-slate-400 dark:text-slate-500">
            Nome impresso no cartão <span className="text-violet-600 dark:text-violet-400">*</span>
          </label>
          <input
            value={draft.nome}
            onChange={(event) => updateDraft({ nome: event.target.value })}
            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-900 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-bold uppercase text-slate-400 dark:text-slate-500">
            Perfil do cartão
          </label>
          <div className="grid grid-cols-2 gap-2">
            {(["pf", "pj"] as const).map((profile) => (
              <button
                key={profile}
                type="button"
                onClick={() => updateDraft({ perfil: profile })}
                className={`h-9 rounded-lg border text-sm font-semibold transition-none ${
                  draft.perfil === profile
                    ? "border-purple-500 bg-purple-600 text-white shadow-[0_10px_25px_rgba(88,28,135,0.35)]"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                }`}
              >
                {profile.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-2">
          <button
            type="button"
            onClick={() => setDesignOpen((open) => !open)}
            className="flex w-full items-center justify-between rounded-lg border border-slate-200/70 bg-white/60 px-3 py-2 transition-none hover:bg-white/80 dark:border-slate-700/60 dark:bg-slate-900/40 dark:hover:bg-slate-800/40"
          >
            <p className="text-left text-[11px] font-bold uppercase text-slate-400 dark:text-slate-500">
              Escolha o design do cartão
            </p>
            <div className="flex items-center gap-2">
              <div
                className="h-8 w-12 rounded-lg"
                style={{
                  backgroundImage: `linear-gradient(90deg, ${selectedDesign.from}, ${selectedDesign.to})`,
                }}
                title="Preview"
              />
              <span className="text-[11px] font-extrabold text-slate-800 dark:text-slate-100">
                {selectedDesign.label}
              </span>
            </div>
          </button>

          {designOpen ? (
            <div className="mt-2 grid grid-cols-3 gap-2">
              {CREDIT_CARD_DESIGNS.map((design) => {
                const active = draft.designId === design.id;
                return (
                  <button
                    key={design.id}
                    type="button"
                    onClick={() => {
                      updateDraft({ designId: design.id });
                      setDesignOpen(false);
                    }}
                    className={`flex h-10 items-center justify-center rounded-xl ring-1 ring-inset ring-white/15 transition-none hover:ring-white/25 ${
                      active ? "ring-2 ring-white/60" : ""
                    }`}
                    style={{
                      backgroundImage: `linear-gradient(90deg, ${design.from}, ${design.to})`,
                    }}
                    title={design.label}
                  >
                    <span className="text-[11px] font-black text-white">
                      {design.label}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase text-slate-400 dark:text-slate-500">
              Banco emissor <span className="text-violet-600 dark:text-violet-400">*</span>
            </label>
            <input
              value={draft.emissor}
              onChange={(event) => updateDraft({ emissor: event.target.value })}
              placeholder="Ex.: Nubank, Itaú, Inter..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-900 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase text-slate-400 dark:text-slate-500">
              Validade
            </label>
            <input
              value={draft.validade}
              onChange={(event) => updateDraft({ validade: maskExpiration(event.target.value) })}
              placeholder="00/00"
              inputMode="numeric"
              maxLength={5}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-900 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-bold uppercase text-slate-400 dark:text-slate-500">
            Categoria
          </label>
          <input
            value={draft.categoria}
            onChange={(event) => updateDraft({ categoria: event.target.value })}
            placeholder="Ex.: Platinum, Uniclass, Visa..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-900 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase text-slate-400 dark:text-slate-500">
              Dia de fechamento <span className="text-violet-600 dark:text-violet-400">*</span>
            </label>
            <input
              type="text"
              value={draft.fechamento}
              onChange={(event) => updateDraft({ fechamento: maskDay(event.target.value) })}
              onBlur={() =>
                draft.fechamento && updateDraft({ fechamento: maskDay(draft.fechamento) })
              }
              inputMode="numeric"
              maxLength={2}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-900 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase text-slate-400 dark:text-slate-500">
              Dia de vencimento <span className="text-violet-600 dark:text-violet-400">*</span>
            </label>
            <input
              type="text"
              value={draft.vencimento}
              onChange={(event) => updateDraft({ vencimento: maskDay(event.target.value) })}
              onBlur={() =>
                draft.vencimento && updateDraft({ vencimento: maskDay(draft.vencimento) })
              }
              inputMode="numeric"
              maxLength={2}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-900 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-bold uppercase text-slate-400 dark:text-slate-500">
            Limite do cartão
          </label>
          <input
            type="text"
            inputMode="numeric"
            value={formatLimit(draft.limiteRaw)}
            placeholder="R$ 0,00"
            onFocus={(event) => {
              const input = event.currentTarget;
              requestAnimationFrame(() => {
                const length = input.value.length;
                input.setSelectionRange(length, length);
              });
            }}
            onKeyDown={(event) => {
              const key = event.key;
              if (
                event.ctrlKey ||
                event.metaKey ||
                key === "Tab" ||
                key === "ArrowLeft" ||
                key === "ArrowRight"
              ) {
                return;
              }
              if (key === "Backspace") {
                event.preventDefault();
                updateDraft({ limiteRaw: draft.limiteRaw.slice(0, -1) });
                return;
              }
              if (key === "Delete") {
                event.preventDefault();
                updateDraft({ limiteRaw: "" });
                return;
              }
              if (/^\d$/.test(key)) {
                event.preventDefault();
                updateDraft({
                  limiteRaw: `${draft.limiteRaw}${key}`
                    .replace(/\D/g, "")
                    .slice(0, 12),
                });
                return;
              }
              event.preventDefault();
            }}
            onPaste={(event) => {
              event.preventDefault();
              updateDraft({
                limiteRaw: event.clipboardData
                  .getData("text")
                  .replace(/\D/g, "")
                  .slice(0, 12),
              });
            }}
            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-900 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>
      </div>

      <div className="mt-3 flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg bg-slate-200 px-4 py-2 text-sm font-bold text-slate-900 dark:bg-slate-700 dark:text-slate-100"
        >
          Cancelar
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={() => {
            if (!saving) void onSave(draft);
          }}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-bold text-white disabled:cursor-wait disabled:opacity-70"
        >
          {saving ? "Salvando..." : "Salvar"}
        </button>
      </div>
    </>
  );
}

export const CreditCardEditorFields = memo(CreditCardEditorFieldsComponent);
