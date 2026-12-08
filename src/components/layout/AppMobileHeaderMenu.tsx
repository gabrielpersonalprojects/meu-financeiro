import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import type { TabType } from "../../app/types";
import { useActiveTab } from "../../app/navigation/tabNavigationStore";

type AppMobileHeaderMenuProps = {
  onTabChange: (tab: TabType) => void;
  resetSignal: number;
};

const tabs: Array<{ key: TabType; label: string }> = [
  { key: "transacoes", label: "Transações" },
  { key: "cartoes", label: "Cartões" },
  { key: "gastos", label: "Análise" },
  { key: "projecao", label: "Projeção" },
];

export function AppMobileHeaderMenu({
  onTabChange,
  resetSignal,
}: AppMobileHeaderMenuProps) {
  const activeTab = useActiveTab();
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    setIsOpen(false);
  }, [resetSignal]);

  return (
    <div className="absolute right-3 top-1/2 z-[90] flex -translate-y-1/2 items-center md:hidden">
      <button
        type="button"
        onClick={() => setIsOpen((previous) => !previous)}
        className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-violet-200/80 bg-white/90 text-[#40009c] shadow-[0_14px_35px_rgba(15,23,42,0.12)] backdrop-blur-xl transition active:scale-[0.97] dark:border-white/10 dark:bg-white/5 dark:text-white dark:shadow-[0_14px_35px_rgba(0,0,0,0.18)]"
        aria-label={isOpen ? "Fechar menu" : "Abrir menu"}
        aria-expanded={isOpen}
      >
        {isOpen ? (
          <X className="h-5 w-5" strokeWidth={2.2} />
        ) : (
          <Menu className="h-5 w-5" strokeWidth={2.2} />
        )}
      </button>

      {isOpen ? (
        <div className="absolute right-0 top-14 z-[100] w-56 overflow-hidden rounded-3xl border border-white/10 bg-slate-950/95 p-2 shadow-[0_22px_60px_rgba(0,0,0,0.38)] backdrop-blur-2xl">
          {tabs.map((item) => {
            const active = activeTab === item.key;

            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onTabChange(item.key);
                }}
                className={[
                  "flex h-11 w-full items-center justify-between rounded-2xl px-4 text-left text-sm font-bold transition",
                  active
                    ? "bg-violet-600 text-white shadow-[0_14px_34px_rgba(109,40,217,0.28)]"
                    : "text-slate-300 hover:bg-white/8 hover:text-white",
                ].join(" ")}
              >
                <span>{item.label}</span>
                {active ? <span className="h-2 w-2 rounded-full bg-white" /> : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
