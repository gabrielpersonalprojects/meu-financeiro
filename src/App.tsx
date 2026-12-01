/* =========================
   PARTE 1/3 — IMPORTS + COMPONENTES (Dropdown / Date / Ícones)
   Cole do topo do arquivo até o final desta parte.
========================= */
import toast, { Toaster } from "react-hot-toast";
import AuthPage from "./components/AuthPage";
import { supabase } from "./lib/supabase";
import { useUI } from "./components/UIProvider";
import { memo, startTransition, useEffect, useMemo, useRef, useState } from "react";
import type { FC, ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { mergeTransfers } from "./app/transactions/logic";
import { createPortal } from "react-dom";
import {
  fetchAccounts,
  mapAccountRowToProfile,
  createAccountAndReturnProfile,
  updateAccountById,
  deleteAccountById,
} from "./services/accounts";
import {
  fetchTransactions,
  insertTransaction,
  mapTransactionRowToApp,
  updateTransactionPago,
  updateTransactionById,
  deleteTransactionById,
  updateTransactionsPagoByTransferId,
} from "./services/transactions";
import {
  fetchCreditCards,
  mapCreditCardRowToApp,
  updateCreditCardById,
  deleteCreditCardById,
  touchCreditCardById,
} from "./services/creditCards";
import {
  fetchInvoicePayments,
  mapInvoicePaymentRowToApp,
  insertInvoicePayment,
  mapInvoicePaymentAppToInsert,
  deleteInvoicePaymentById,
} from "./services/invoicePayments";
import {
  fetchInvoiceInstallments,
  mapInvoiceInstallmentRowToApp,
  insertInvoiceInstallment,
  mapInvoiceInstallmentAppToInsert,
  updateInvoiceInstallmentStatusById,
  deleteInvoiceInstallmentById
} from "./services/invoiceInstallments";

import {
  fetchInvoiceManualStatus,
  mapInvoiceManualStatusRowToApp,
  mapInvoiceManualStatusAppToInsert,
  upsertInvoiceManualStatus,
  deleteInvoiceManualStatusByCycle,
} from "./services/invoiceManualStatus";
import {
  fetchUserCategories,
  insertUserCategory,
  deleteUserCategory,
  UserCategoryNotFoundError,
} from "./services/categories";
import {
  fetchUserTags,
  insertUserTag,
  deleteUserTag,
} from "./services/tags";
import { sortStringsAsc } from "./app/utils/sort";
import { computeSpendingByCategoryData, type SpendingByCategoryDatum } from "./app/transactions/summary";
import { sumDespesasAbs, sumReceitas } from "./app/transactions/totals";
import { getCartoesDisponiveis } from "./app/profiles/selectors";
import { newId } from "./app/utils/ids";
import { AppTopBar } from "./components/AppTopBar";
import { confirm, type ConfirmOpts } from "./services/confirm";
import { getContaBadge, getContaLabel } from "./domain";
import { toastCompact, type ToastKind } from "./services/toast";
import {
  readStatementImportFileAsText,
  validateStatementImportFile,
} from "./services/statementImport";
import { parseStatementImportPreview } from "./services/statementImportParser";
import { buildStatementImportDraft } from "./services/statementImportDraft";
import { buildTransactionsFromStatementImportDraft } from "./services/statementImportTransactions";
import {
  findExistingStatementImportSourceHashes,
  findStatementImportEntriesBySourceHashes,
  insertStatementImportEntries,
  relinkStatementImportEntries,
  clearStatementImportEntryTransactionLink,
} from "./services/statementImportEntries";
import { insertStatementImportBatch } from "./services/statementImportBatches";
import { getHojeLocal } from "./domain/date";
import { AppHeader } from "./components/AppHeader";
import { AppHeaderNav } from "./components/layout/AppHeaderNav";
import { runApplicationViewReset } from "./app/navigation/applicationViewReset";
import { FluxMoneyLogo } from "./components/FluxMoneyLogo";
import NewTransactionCard from "./components/NewTransactionCard";
import BufferedEditTransactionFields from "./components/BufferedEditTransactionFields";
import GastosTab from "./components/tabs/GastosTab";
import ProjecaoTab from "./components/tabs/ProjecaoTab";
import TransacoesTab from "./components/tabs/TransacoesTab";
import { useFilteredTransactions } from "./app/transactions/useFilteredTransactions";
import { useTransactionTotals } from "./app/transactions/useTransactionTotals";
import { getResumoFlags } from "./app/transactions/resumoFlags";
import { limparFiltros } from "./app/transactions/filter";
import { useTransacoesFiltradasMes } from "./app/transactions/useTransacoesFiltradasMes";
import { useStatsMes } from "./app/transactions/useStatsMes";
import { useProjection12Months } from "./app/transactions/useProjection12Months";
import {
  EMPTY_PROJECTION_PREFERENCES,
  clearProjectionPreferences,
  filterTransactionsForProjection,
  normalizeProjectionPreferences,
  sanitizeProjectionPreferences,
  type ProjectionPreferences,
  type ProjectionProfile,
} from "./app/transactions/projectionPreferences";
import {
  REMOTE_PROJECTION_PREFERENCES_ERROR,
  REMOTE_PROJECTION_PREFERENCES_SAVE_ERROR,
  resolveProjectionPreferencesRemoteFirst,
} from "./app/transactions/projectionPreferencesSync";
import {
  fetchProjectionPreferencesRemote,
  upsertProjectionPreferencesRemote,
} from "./services/projectionPreferences";
import {
  togglePagoById,
  applyEditToTransactions,
  getEditTargetIds,
  getTransactionInstallmentNumber,
  getTransactionInstallmentTotal,
  getTransactionRecurrenceId,
  canEditCreditCardTransactionDate,
  getCreditCardDateUpdates,
  isCreditCardInstallmentTransaction,
} from "./app/transactions/useTransactionActions";
import {
  buildSemPrazoAlerts,
  buildSemPrazoRenewalWindow,
  getRecurrenceIdFromTransaction,
  isSemPrazoRecurrenceTransaction,
  type SemPrazoAlertItem,
} from "./app/transactions/semPrazoAlerts";
import CustomDropdown from "./components/CustomDropdown";
import CustomDateInput from "./components/CustomDateInput";
import { useCallback } from "react";
import { CreditDashboard } from "./app/credit/CreditDashboard";
import { renderContaOptionLabel } from "./components/renderContaOptionLabel";
import { CreditCardVisual } from "./app/credit/CreditCardVisual";
import { getCreditTransactionCardRef } from "./app/credit/logic/cardRefs";
import { getInvoiceMonthKeyForTransaction } from "./app/credit/logic/cardCycles";
import {
  buildInvoiceMonthMigrationPlan,
  normalizeInvoiceMonthKey,
} from "./app/credit/logic/invoiceIdentity";
import {
  getCreditCardTransactionsByInvoiceMonth,
  sumCreditTransactionsAbs,
} from "./app/credit/logic/creditTransactions";
import {
  sortCardsByInvoicePriority,
  type CardInvoicePriorityInfo,
} from "./app/credit/logic/cardListOrdering";
import { printCardsResumoPdfReport } from "./app/credit/reports/cardsResumoPdfReport";
import {
  getCardsResumoInvoiceMonth,
  matchesCardsResumoFilters,
  summarizeFilteredCardsResumo,
} from "./app/credit/cardsResumoFiltering";
import { Archive, BookOpen, Headphones, HelpCircle, Home, LogOut, Menu, Moon, Paperclip, Send, Sun, Pencil, PencilLine, Star, Trash2, X, Search, Printer } from "lucide-react";import {
  STORAGE_KEYS,
  PROFILE_KEYS,
  buildProfilePrefix,
  buildProfileStorageKey,
  normalizeFiltroContaValue,
  CATEGORIAS_PADRAO,
} from "./app/constants";

import { asId } from "./utils/asId";
import {
  getPfPjLegAccountIds,
  isPfPjMovementTransaction,
} from "./app/transactions/transactionAccountScope";


// ...


import type {
  Categories,
  PaymentMethods,
  TabType,
  TransactionType,
  SpendingType,
  PaymentMethod,
  Transaction,
  PagamentoFaturaApp,
  ParcelamentoFaturaApp,
  FaturaStatusManualApp,
  Profile,
  StatementImportPreviewState,
} from "./app/types";

import {
  formatarMoeda,
  extrairValorMoeda,
  formatarData,
} from "./utils/formatters";

import {
  PlusIcon,
  TrashIcon,
  EditIcon,
  CalendarIcon,
  SettingsIcon,
} from "./components/LucideIcons";
import SidebarShell, { type SidebarPanelKey } from "./components/layout/SidebarShell";

import {
  assertWhatsappAvailableForUser,
  clearUserWhatsappOnboardingData,
  clearUserWhatsappFromSettings,
  getUserFavoriteAccount,
  getUserHiddenAccounts,
  getUserAccountOrder,
  getUserContactInfo,
  isWhatsappAlreadyLinkedError,
  notifyNimbleUserRegistration,
  type OnboardingWhatsappStatus,
  setUserFavoriteAccount,
  setUserHiddenAccounts,
  setUserAccountOrder,
  setOnboardingWhatsappStatus,
  setUserWhatsapp,
  setUserWhatsappAndOnboardingStatus,
  WHATSAPP_ALREADY_LINKED_MESSAGE,
} from "./services/userAccess";

import {
  getNotificationsWithReadStatus,
  markNotificationAsRead,
} from "./services/notifications";
import StatementImportModal from "./components/import/StatementImportModal";
import StatementImportPreviewModal from "./components/import/StatementImportPreviewModal";
import HelpTutorialContent from "./components/help/HelpTutorialContent";

import { normalizeCreditTransactionCardRefs } from "./app/credit/logic/cardRefs";
import {
  formatWhatsappForDisplay,
  isValidBrazilWhatsapp,
  normalizeWhatsappForStorage,
} from "./utils/whatsapp";

import {
  buildInvoicePayment,
  buildInvoicePaymentTransactionDescription,
} from "./app/credit/logic/invoicePaymentBuilders";

import {
  buildInstallmentInvoiceManualStatusRecord,
  buildPaidInvoiceManualStatusRecord,
} from "./app/credit/logic/invoiceManualStatus";



const SEM_PRAZO_MESES = 12;

type SemPrazoDecision = "pendente" | "cancelada";
type SemPrazoStatus = "ativa" | "encerrada" | "dispensada";

type SemPrazoPayloadMeta = {
  recurrenceKind?: "sem_prazo";
  recurrenceWindowMonths?: number;
  recurrenceOriginDate?: string;
  recurrenceWindowStart?: string;
  recurrenceWindowEnd?: string;
  recurrenceStatus?: SemPrazoStatus;
  recurrenceRenewalDecision?: SemPrazoDecision;
  recurrenceDismissedAt?: string;
  recurrenceCanceledAt?: string;
  recurrenceLastActionAt?: string;
};

const SEM_PRAZO_ALERTA_DIAS = 60;
type AuthScreenMode = "login" | "signup" | "forgot" | "reset";

const pad2 = (value: number) => String(value).padStart(2, "0");

const isIsoDate = (value: unknown): value is string =>
  /^\d{4}-\d{2}-\d{2}$/.test(String(value ?? "").trim());

const startOfDayLocal = (isoDate: string) => {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(year, month - 1, day, 0, 0, 0, 0);
};

const addMonthsToIsoDate = (isoDate: string, monthsToAdd: number) => {
  if (!isIsoDate(isoDate)) return "";

  const [year, month, day] = isoDate.split("-").map(Number);
  const base = new Date(year, month - 1, day, 12, 0, 0, 0);
  base.setMonth(base.getMonth() + monthsToAdd);

  return `${base.getFullYear()}-${pad2(base.getMonth() + 1)}-${pad2(
    base.getDate()
  )}`;
};

const diffDaysFromToday = (targetIsoDate: string) => {
  if (!isIsoDate(targetIsoDate)) return Number.NaN;

  const today = startOfDayLocal(getHojeLocal());
  const target = startOfDayLocal(targetIsoDate);
  const diffMs = target.getTime() - today.getTime();

  return Math.ceil(diffMs / 86400000);
};

const getSemPrazoMetaFromPayload = (payload: any): SemPrazoPayloadMeta => {
  if (!payload || typeof payload !== "object") return {};

  return {
    recurrenceKind:
      payload.recurrenceKind === "sem_prazo" ? "sem_prazo" : undefined,
    recurrenceWindowMonths: Number(payload.recurrenceWindowMonths ?? 0) || undefined,
    recurrenceOriginDate: String(payload.recurrenceOriginDate ?? "").trim() || undefined,
    recurrenceWindowStart: String(payload.recurrenceWindowStart ?? "").trim() || undefined,
    recurrenceWindowEnd: String(payload.recurrenceWindowEnd ?? "").trim() || undefined,
    recurrenceStatus:
      payload.recurrenceStatus === "encerrada" ||
      payload.recurrenceStatus === "dispensada" ||
      payload.recurrenceStatus === "ativa"
        ? payload.recurrenceStatus
        : undefined,
    recurrenceRenewalDecision:
      payload.recurrenceRenewalDecision === "cancelada" ||
      payload.recurrenceRenewalDecision === "pendente"
        ? payload.recurrenceRenewalDecision
        : undefined,
    recurrenceDismissedAt:
      String(payload.recurrenceDismissedAt ?? "").trim() || undefined,
    recurrenceCanceledAt:
      String(payload.recurrenceCanceledAt ?? "").trim() || undefined,
    recurrenceLastActionAt:
      String(payload.recurrenceLastActionAt ?? "").trim() || undefined,
  };
};

const buildSemPrazoMeta = ({
  originDate,
  windowStart,
  windowEnd,
  status = "ativa",
  decision = "pendente",
  dismissedAt = "",
  canceledAt = "",
  lastActionAt = "",
}: {
  originDate: string;
  windowStart: string;
  windowEnd: string;
  status?: SemPrazoStatus;
  decision?: SemPrazoDecision;
  dismissedAt?: string;
  canceledAt?: string;
  lastActionAt?: string;
}): Required<SemPrazoPayloadMeta> => ({
  recurrenceKind: "sem_prazo",
  recurrenceWindowMonths: SEM_PRAZO_MESES,
  recurrenceOriginDate: originDate,
  recurrenceWindowStart: windowStart,
  recurrenceWindowEnd: windowEnd,
  recurrenceStatus: status,
  recurrenceRenewalDecision: decision,
  recurrenceDismissedAt: dismissedAt,
  recurrenceCanceledAt: canceledAt,
  recurrenceLastActionAt: lastActionAt,
});

const mergeSemPrazoPayloadMeta = (
  payload: any,
  overrides: Partial<Required<SemPrazoPayloadMeta>>
) => {
  const current = getSemPrazoMetaFromPayload(payload);

  return {
    ...(payload && typeof payload === "object" ? payload : {}),
    ...current,
    ...overrides,
  };

};

type PreservedTabPanelProps = {
  active: boolean;
  children: ReactNode;
};

type LazyPreservedTabPanelProps = {
  active: boolean;
  render: () => ReactNode;
};

const PreservedTabPanel = memo(
  ({ active, children }: PreservedTabPanelProps) => (
    <div className={active ? "block" : "hidden"} aria-hidden={!active}>
      {children}
    </div>
  ),
  (previous, next) => !previous.active && !next.active
);

PreservedTabPanel.displayName = "PreservedTabPanel";

const LazyPreservedTabPanel = memo(
  ({ active, render }: LazyPreservedTabPanelProps) => {
    const hasOpenedRef = useRef(active);

    if (active) {
      hasOpenedRef.current = true;
    }

    return (
      <div className={active ? "block" : "hidden"} aria-hidden={!active}>
        {hasOpenedRef.current ? render() : null}
      </div>
    );
  },
  (previous, next) => !previous.active && !next.active
);

LazyPreservedTabPanel.displayName = "LazyPreservedTabPanel";

/* =========================
   PARTE 2/3 — APP: STATES + EFFECTS + FUNÇÕES (SEM DUPLICAÇÃO)
   Cole esta parte logo abaixo da PARTE 1/3.
========================= */



  const App: FC = () => {
  const TOP_BAR_HEIGHT = 96;
const authLoadInFlightRef = useRef<string>("");
const authLoadRequestIdRef = useRef(0);
const addTxLockRef = useRef(false);
const invoicePaymentInFlightRef = useRef(false);
const invoiceInstallmentInFlightRef = useRef(false);
const invoicePaymentRemovalInFlightRef = useRef(false);
const togglePagoInFlightRef = useRef<Set<string>>(new Set());
    const [isSubmittingTransaction, setIsSubmittingTransaction] = useState(false);
const [ccTags, setCcTags] = useState<string[]>([]);
const [showModalTag, setShowModalTag] = useState(false);
const [novaTag, setNovaTag] = useState("");
const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
const [isAccountStatementImportOpen, setIsAccountStatementImportOpen] = useState(false);
const [isCreditCardStatementImportOpen, setIsCreditCardStatementImportOpen] = useState(false);
const [statementImportAccountId, setStatementImportAccountId] = useState("");
const [statementImportCreditCardId, setStatementImportCreditCardId] = useState("");
const [statementImportCreditCardLocked, setStatementImportCreditCardLocked] = useState(false);
const [statementImportPreview, setStatementImportPreview] =
  useState<StatementImportPreviewState | null>(null);

  const statementImportInFlightRef = useRef(false);
const [isStatementImporting, setIsStatementImporting] = useState(false);

const handleToggleStatementImportRowSelection = (rowHash: string) => {
  setStatementImportPreview((prev) => {
    if (!prev) return prev;

    return {
      ...prev,
      rows: prev.rows.map((row) =>
        row.rowHash === rowHash
          ? { ...row, selected: !row.selected }
          : row
      ),
    };
  });
};

const handleUpdateStatementImportRowDescription = (
  rowHash: string,
  value: string
) => {
  setStatementImportPreview((prev) => {
    if (!prev) return prev;

    return {
      ...prev,
      rows: prev.rows.map((row) =>
        row.rowHash === rowHash
          ? { ...row, editedDescription: value }
          : row
      ),
    };
  });
};

const handleUpdateStatementImportRowCategory = (
  rowHash: string,
  value: string
) => {
  setStatementImportPreview((prev) => {
    if (!prev) return prev;

    return {
      ...prev,
      rows: prev.rows.map((row) =>
        row.rowHash === rowHash
          ? { ...row, selectedCategory: value }
          : row
      ),
    };
  });
};

const handleUpdateStatementImportRowTag = (
  rowHash: string,
  value: string
) => {
  setStatementImportPreview((prev) => {
    if (!prev) return prev;

    return {
      ...prev,
      rows: prev.rows.map((row) =>
        row.rowHash === rowHash
          ? { ...row, selectedTag: value }
          : row
      ),
    };
  });
};

const handleUpdateStatementImportRowPlanningType = (
  rowHash: string,
  planningType: "normal" | "mensal_sem_prazo" | "mensal_com_prazo" | "parcelado"
) => {
  setStatementImportPreview((prev) => {
    if (!prev) return prev;

    return {
      ...prev,
      rows: prev.rows.map((row) => {
        if (row.rowHash !== rowHash) return row;

        if (planningType === "normal") {
          return {
            ...row,
            planning: {
              type: "normal",
              endDate: null,
              installment: null,
              touched: true,
            },
          };
        }

        if (planningType === "mensal_sem_prazo") {
          return {
            ...row,
            planning: {
              type: "mensal_sem_prazo",
              endDate: null,
              installment: null,
              touched: true,
            },
          };
        }

        if (planningType === "mensal_com_prazo") {
          return {
            ...row,
            planning: {
              type: "mensal_com_prazo",
              endDate: row.planning?.endDate ?? row.normalizedDate ?? null,
              installment: null,
              touched: true,
            },
          };
        }

        return {
          ...row,
          planning: {
            type: "parcelado",
            endDate: null,
            installment: {
              current: row.planning?.installment?.current ?? 1,
              total: row.planning?.installment?.total ?? 2,
            },
            touched: true,
          },
        };
      }),
    };
  });
};

const handleUpdateStatementImportRowPlanningEndDate = (
  rowHash: string,
  endDate: string
) => {
  setStatementImportPreview((prev) => {
    if (!prev) return prev;

    return {
      ...prev,
      rows: prev.rows.map((row) =>
        row.rowHash === rowHash
          ? {
              ...row,
              planning: {
                type: "mensal_com_prazo",
                endDate,
                installment: null,
                touched: true,
              },
            }
          : row
      ),
    };
  });
};

const handleUpdateStatementImportRowInstallmentConfig = (
  rowHash: string,
  current: number,
  total: number
) => {
  setStatementImportPreview((prev) => {
    if (!prev) return prev;

    return {
      ...prev,
      rows: prev.rows.map((row) =>
        row.rowHash === rowHash
          ? {
              ...row,
              planning: {
                type: "parcelado",
                endDate: null,
                installment: {
                  current,
                  total,
                },
                touched: true,
              },
            }
          : row
      ),
    };
  });
};

const handlePrepareStatementImport = async () => {
  if (statementImportInFlightRef.current) {
    return;
  }

  statementImportInFlightRef.current = true;
  setIsStatementImporting(true);

  try {
    if (!statementImportPreview) {
      return;
    }

    if (!session?.user?.id) {
      toastCompact("Sessão inválida para importar extrato.", "error");
      return;
    }

    const draft = await buildStatementImportDraft(
      statementImportPreview,
      session.user.id
    );

    const nextTagsToCreate = Array.from(
  new Set(
    draft
      .map((item) => String(item.tag ?? "").trim())
      .filter(Boolean)
  )
).filter(
  (tag) =>
    !(ccTags ?? []).some(
      (existing) => String(existing).trim().toLowerCase() === tag.toLowerCase()
    )
);

    if (!draft.length) {
      toastCompact("Nenhuma linha selecionada para importar.", "error");
      return;
    }

    if (nextTagsToCreate.length) {
  try {
    await Promise.all(
      nextTagsToCreate.map((tag) =>
        insertUserTag({
          userId: session.user.id,
          nome: tag,
        })
      )
    );

    setCcTags((prev) =>
      Array.from(new Set([...(prev ?? []), ...nextTagsToCreate])).sort((a, b) =>
        a.localeCompare(b, "pt-BR")
      )
    );
  } catch (tagErr) {
    console.error("ERRO AO CRIAR TAGS DA IMPORTACAO:", tagErr);
    toastCompact("Não foi possível salvar as novas tags da importação.", "error");
    return;
  }
}

    const modeSafeInicial =
      statementImportPreview.mode === "account" ? "conta" : "cartao";

    const targetAccountIdInicial =
      modeSafeInicial === "conta" ? statementImportPreview.targetId : null;

    const targetCreditCardIdInicial =
      modeSafeInicial === "cartao" ? statementImportPreview.targetId : null;

    const sourceHashesDraft = draft
      .map((item) => String(item.sourceHash ?? "").trim())
      .filter(Boolean);

    const [existingEntriesDaImportacao, txRowsAtuaisBanco] = await Promise.all([
      findStatementImportEntriesBySourceHashes({
        userId: session.user.id,
        mode: modeSafeInicial,
        targetAccountId: targetAccountIdInicial,
        targetCreditCardId: targetCreditCardIdInicial,
        sourceHashes: sourceHashesDraft,
      }),
      fetchTransactions(session.user.id),
    ]);

    const transacoesAtuaisBanco = (txRowsAtuaisBanco ?? []).map(
      mapTransactionRowToApp
    );

    const transactionIdsValidosDoDestino = new Set(
      (transacoesAtuaisBanco ?? [])
        .filter((tx: any) => {
          const txId = String(tx?.id ?? "").trim();
          if (!txId) return false;

          if (modeSafeInicial === "cartao") {
            const destinoCartao = String(targetCreditCardIdInicial ?? "").trim();

            const txCartaoId = String(
              tx?.cartaoId ??
                tx?.payload?.cartaoId ??
                tx?.qualCartao ??
                tx?.payload?.qualCartao ??
                ""
            ).trim();

            return !!destinoCartao && txCartaoId === destinoCartao;
          }

          const destinoConta = String(targetAccountIdInicial ?? "").trim();

          const txContaId = String(
            tx?.contaId ??
              tx?.profileId ??
              tx?.qualConta ??
              tx?.payload?.contaId ??
              ""
          ).trim();

          return !!destinoConta && txContaId === destinoConta;
        })
        .map((tx: any) => String(tx?.id ?? "").trim())
        .filter(Boolean)
    );

    const sourceHashesRealmenteDuplicados = new Set(
      (existingEntriesDaImportacao ?? [])
        .filter((entry: any) => {
          const linkedTransactionId = String(
            entry?.transaction_id ?? entry?.transactionId ?? ""
          ).trim();

          return (
            !!linkedTransactionId &&
            transactionIdsValidosDoDestino.has(linkedTransactionId)
          );
        })
        .map((entry: any) => String(entry?.source_hash ?? "").trim())
        .filter(Boolean)
    );

    const draftSemDuplicadas = draft.filter(
      (item) =>
        !sourceHashesRealmenteDuplicados.has(
          String(item.sourceHash ?? "").trim()
        )
    );

    const totalDuplicadas = draft.length - draftSemDuplicadas.length;

    const previewRowsByHash = new Map(
      (statementImportPreview.rows ?? []).map((row) => [
        String(row.rowHash ?? "").trim(),
        row,
      ])
    );

    const buildEntryPayloadsFromDraftItem = (item: any) => {
      const row = previewRowsByHash.get(
        String(item.externalRowHash ?? "").trim()
      );

      return {
        rawPayload: {
          lineIndex: Number(row?.lineIndex ?? -1),
          rawDate: row?.rawDate ?? null,
          rawDescription: row?.rawDescription ?? "",
          amount: row?.amount ?? null,
          direction: row?.direction ?? null,
          rowHash: row?.rowHash ?? "",
        },
normalizedPayload: {
  externalRowHash: item.externalRowHash,
  sourceHash: item.sourceHash,
  targetId: item.targetId,
  mode: item.mode,
  transactionType: item.transactionType,
  descricao: item.descricao,
  categoria: item.categoria,
  valor: item.valor,
  data: item.data,
  direction: item.direction,
  planningType: item.planningType,
  planningEndDate: item.planningEndDate ?? null,
  installmentCurrent: item.installmentCurrent ?? null,
  installmentTotal: item.installmentTotal ?? null,
},
        sourceLineIndex: Number(row?.lineIndex ?? -1),
      };
    };

    if (!draftSemDuplicadas.length) {
      toastCompact(
        totalDuplicadas === 1
          ? "Essa linha já foi importada anteriormente."
          : "Todas as linhas selecionadas já foram importadas anteriormente.",
        "error"
      );
      return;
    }

    const selectedCard = (creditCards ?? []).find(
      (card: any) =>
        String(card?.id ?? "").trim() ===
        String(statementImportPreview.targetId ?? "").trim()
    ) as any;

    const selectedCardLabel =
      statementImportPreview.mode === "credit_card"
        ? String(
            selectedCard?.emissor ??
              selectedCard?.bankText ??
              selectedCard?.categoria ??
              "Cartão"
          ).trim()
        : "";

    const transactionsToImportBase = buildTransactionsFromStatementImportDraft({
      draftItems: draftSemDuplicadas,
      selectedCardLabel,
    });

    const targetCreditCardIdForImport =
      statementImportPreview.mode === "credit_card"
        ? String(statementImportPreview.targetId ?? "").trim()
        : "";

    const transactionsToImport =
      statementImportPreview.mode === "credit_card"
        ? transactionsToImportBase.map((tx: any) => ({
            ...tx,
            tipo: "cartao_credito",
            cartaoId: targetCreditCardIdForImport,
            qualCartao: targetCreditCardIdForImport,
            valor: Math.abs(Number(tx?.valor || 0)),
            pago: false,
            payload: {
              ...(tx?.payload && typeof tx.payload === "object" ? tx.payload : {}),
              cartaoId: targetCreditCardIdForImport,
              qualCartao: targetCreditCardIdForImport,
              targetId: targetCreditCardIdForImport,
              mode: "credit_card",
              importSource: "statement_import",
            },
          }))
        : transactionsToImportBase;

    console.log("STATEMENT_IMPORT_DRAFT", {
      mode: statementImportPreview.mode,
      format: statementImportPreview.format,
      fileName: statementImportPreview.fileName,
      targetId: statementImportPreview.targetId,
      totalDraftItems: draft.length,
      items: draft,
    });

    console.log("STATEMENT_IMPORT_TRANSACTIONS", {
      totalTransactions: transactionsToImport.length,
      transactions: transactionsToImport,
    });

    const createdTransactions = await persistTransactionsBatch(
      transactionsToImport as any
    );

    const batch = await insertStatementImportBatch({
      userId: session.user.id,
      mode: statementImportPreview.mode === "account" ? "conta" : "cartao",
      fileType: statementImportPreview.format,
      fileName: statementImportPreview.fileName,
      targetAccountId:
        statementImportPreview.mode === "account"
          ? statementImportPreview.targetId
          : null,
      targetCreditCardId:
        statementImportPreview.mode === "credit_card"
          ? statementImportPreview.targetId
          : null,
      totalRows: statementImportPreview.summary.total,
      selectedRows: draft.length,
      validRows: statementImportPreview.summary.valid,
      importedRows: createdTransactions.length,
      skippedRows: totalDuplicadas + statementImportPreview.summary.invalid,
      duplicateRows: totalDuplicadas,
      invalidRows: statementImportPreview.summary.invalid,
      status:
        createdTransactions.length === draft.length ? "completed" : "partial",
      metadata: {
        previewMode: statementImportPreview.mode,
        targetLabel: statementImportPreview.targetLabel,
      },
    });

    const modeSafe =
      statementImportPreview.mode === "account" ? "conta" : "cartao";

const createdTransactionsByRowHash = new Map<string, any[]>();

for (const tx of createdTransactions as any[]) {
  const rowHash = String((tx as any)?.payload?.externalRowHash ?? "").trim();
  if (!rowHash) continue;

  const current = createdTransactionsByRowHash.get(rowHash) ?? [];
  current.push(tx);
  createdTransactionsByRowHash.set(rowHash, current);
}

const preparedImportedEntries = draftSemDuplicadas.map((item) => {
  const txsFromRow =
    createdTransactionsByRowHash.get(
      String(item.externalRowHash ?? "").trim()
    ) ?? [];

  const firstTransactionId =
    String((txsFromRow[0] as any)?.id ?? "").trim() || null;

  return {
    sourceHash: item.sourceHash,
    occurredOn: item.data,
    description: item.descricao,
    amountCents: Math.round(Math.abs(Number(item.valor || 0)) * 100),
    direction: item.direction,
    category: item.categoria,
    transactionId: firstTransactionId,
    ...buildEntryPayloadsFromDraftItem(item),
  };
});

    const existingEntries = await findStatementImportEntriesBySourceHashes({
      userId: session.user.id,
      mode: modeSafe,
      targetAccountId:
        modeSafe === "conta" ? statementImportPreview.targetId : null,
      targetCreditCardId:
        modeSafe === "cartao" ? statementImportPreview.targetId : null,
      sourceHashes: preparedImportedEntries.map((item) => item.sourceHash),
    });

    const existingHashes = new Set(
      existingEntries
        .map((row: any) => String(row?.source_hash ?? "").trim())
        .filter(Boolean)
    );

    const entriesToRelink = preparedImportedEntries.filter((item) =>
      existingHashes.has(item.sourceHash)
    );

    const entriesToInsert = preparedImportedEntries.filter(
      (item) => !existingHashes.has(item.sourceHash)
    );

    if (entriesToRelink.length) {
      await relinkStatementImportEntries({
        userId: session.user.id,
        mode: modeSafe,
        targetAccountId:
          modeSafe === "conta" ? statementImportPreview.targetId : null,
        targetCreditCardId:
          modeSafe === "cartao" ? statementImportPreview.targetId : null,
        entries: entriesToRelink,
      });
    }

    if (entriesToInsert.length) {
      await insertStatementImportEntries({
        batchId: String((batch as any)?.id ?? "").trim(),
        userId: session.user.id,
        mode: modeSafe,
        targetAccountId:
          modeSafe === "conta" ? statementImportPreview.targetId : null,
        targetCreditCardId:
          modeSafe === "cartao" ? statementImportPreview.targetId : null,
        entries: entriesToInsert.map((item) => ({
          sourceHash: item.sourceHash,
          occurredOn: item.occurredOn,
          description: item.description,
          amountCents: item.amountCents,
          direction: item.direction,
          category: item.category,
          transactionId: item.transactionId,
          wasImported: true,
          wasDuplicate: false,
          wasInvalid: false,
          invalidReason: null,
          rawPayload: item.rawPayload,
          normalizedPayload: item.normalizedPayload,
          sourceLineIndex: item.sourceLineIndex,
        })),
      });
    }

const txRowsDepoisDaImportacao = await fetchTransactions(session.user.id);

const transacoesDepoisDaImportacao = (txRowsDepoisDaImportacao ?? []).map(
  (row: any) => normalizeCreditTransactionCardRefs(mapTransactionRowToApp(row))
);

const createdIdsPersistidos = new Set(
  (transacoesDepoisDaImportacao ?? [])
    .map((tx: any) => String(tx?.id ?? "").trim())
    .filter(Boolean)
);

const createdIdsEsperados = (createdTransactions as any[])
  .map((tx: any) => String(tx?.id ?? "").trim())
  .filter(Boolean);

const todasCriadasVoltaramDoBanco = createdIdsEsperados.every((id: string) =>
  createdIdsPersistidos.has(id)
);

if (!todasCriadasVoltaramDoBanco) {
  console.error("IMPORTACAO_NAO_VOLTOU_DO_BANCO", {
    createdIdsEsperados,
    idsPersistidos: Array.from(createdIdsPersistidos),
    createdTransactions,
    txRowsDepoisDaImportacao,
  });

  toastCompact(
    "A importação foi criada localmente, mas não voltou do banco. Verifique a persistência antes de continuar.",
    "error"
  );
}

setTransacoes(transacoesDepoisDaImportacao as any);

if (statementImportPreview.mode === "credit_card") {
  const cartaoImportadoId = String(statementImportPreview.targetId ?? "").trim();

  const dataMaisRecenteImportada = [...(createdTransactions as any[])]
    .map((tx: any) => String(tx?.data ?? "").trim())
    .filter(Boolean)
    .sort((a, b) => b.localeCompare(a))[0];

  if (cartaoImportadoId && dataMaisRecenteImportada) {
    const mesDestinoCartao = getCardCycleMonthFromDate(
      dataMaisRecenteImportada,
      Number(selectedCard?.diaFechamento ?? 1),
      Number(selectedCard?.diaVencimento ?? 1)
    );

    setSelectedCreditCardId(cartaoImportadoId);
    setFormQualCartao(cartaoImportadoId);
    setCreditJumpMonth(mesDestinoCartao);
    setModoCentro("credito");
    setActiveTab("cartoes");
    setIsCcExpanded(true);
  }
} else if (statementImportPreview.mode === "account") {
  const contaImportadaId = String(statementImportPreview.targetId ?? "").trim();

  if (contaImportadaId) {
    setActiveTab("transacoes");
    setFiltroConta(contaImportadaId);
    setTransacoesCardsPerfilView("geral");
  }
}

setStatementImportPreview(null);

    toastCompact(
      totalDuplicadas > 0
        ? `${createdTransactions.length} lançamentos importados. ${totalDuplicadas} duplicadas foram ignoradas.`
        : `${createdTransactions.length} lançamentos importados com sucesso.`,
      "success"
    );
  } catch (err: any) {
    console.error("ERRO AO IMPORTAR LANCAMENTOS DO EXTRATO:", err);

    const errorText = String(
      err?.message ?? err?.details ?? err?.hint ?? ""
    ).toLowerCase();

    if (
      err?.code === "23505" ||
      errorText.includes("duplicate") ||
      errorText.includes("unique")
    ) {
      toastCompact(
        "Essas transações já foram importadas anteriormente para este destino.",
        "error"
      );
      return;
    }

    toastCompact(
      "Não foi possível concluir a importação do extrato.",
      "error"
    );
  } finally {
    statementImportInFlightRef.current = false;
    setIsStatementImporting(false);
  }
};

const semPrazoRenewInFlightRef = useRef<Set<string>>(new Set());
const semPrazoCancelInFlightRef = useRef<Set<string>>(new Set());
const semPrazoDismissInFlightRef = useRef<Set<string>>(new Set());

const [activeTab, setActiveTab] = useState<TabType>("transacoes");
const [isMobileHeaderMenuOpen, setIsMobileHeaderMenuOpen] = useState(false);
const [transacoesResetPageSignal, setTransacoesResetPageSignal] = useState(0);
const [applicationViewResetSignal, setApplicationViewResetSignal] = useState(0);

const handleSetAccountOrder = async (nextIds: string[]) => {
  const userId = String(session?.user?.id ?? "").trim();

  const safeIds = Array.isArray(nextIds)
    ? nextIds.map((id) => String(id ?? "").trim()).filter(Boolean)
    : [];

  setAccountOrderIds(safeIds);

  if (!userId) {
    toastCompact("Sessão inválida para salvar a ordem das contas.", "error");
    return;
  }

  try {
    await setUserAccountOrder(userId, safeIds);
  } catch (err) {
    console.error("ERRO AO SALVAR ORDEM DAS CONTAS:", err);
    toastCompact("Não foi possível salvar a ordem das contas.", "error");
  }
};

const resetApplicationView = () => {
  const favoriteId = String(favoriteAccountId ?? "").trim();
  const currentMonth = getHojeLocal().substring(0, 7);

  runApplicationViewReset({
    closeOverlays: () => {
      setIsMobileHeaderMenuOpen(false);
      setApplicationViewResetSignal((prev) => prev + 1);
      setConfirmState(null);
      setHelpMenuOpen(false);
      setHelpModalMode(null);
      setSettingsOpen(false);
      setSettingsAccessOpen(false);
      setSettingsPasswordOpen(false);
      setSettingsWhatsappOpen(false);
      setShowProfileMenu(false);
      setAccountPickerOpen(null);
      setShowModalMetodo(false);
      setShowModalCategoria(false);
      setModalCategoriaTargetTipo(null);
      setShowModalTag(false);
      setIsInvoiceModalOpen(false);
      setIsAccountStatementImportOpen(false);
      setIsCreditCardStatementImportOpen(false);
      setStatementImportPreview(null);
      setIsAddAccountOpen(false);
      setEditingProfileId(null);
      setIsAddCardModalOpen(false);
      setCcDesignOpen(false);
      setIsEditNameModalOpen(false);
      setEditingTransaction(null);
      setDeletingTransaction(null);
      setResetAppOpen(false);
      setCheckoutSuccessVisible(false);
      setBillingReturnVisible(false);
      setSelectedNotificationId(null);
    },
    resetTransactionsView: () => {
      setFiltroMesTransacoes(currentMonth);
      setFiltroLancamento("despesa");
      setFiltroCategoria("");
      setFiltroMetodo("");
      setFiltroTipoGasto("");
      const favoriteExists = favoriteId && (profiles ?? []).some(
        (profile: any) => String(profile?.id ?? "").trim() === favoriteId
      );
      setFiltroConta(favoriteExists ? favoriteId : "todas");
      setTransacoesCardsPerfilView("geral");
      setResumoPerfilView("geral");
      setTransacoesResetPageSignal((prev) => prev + 1);
    },
    resetCardsView: () => {
      setIsCcExpanded(false);
      setSelectedCreditCardId("");
      setCreditCardsPage(1);
      setIsCardsResumoOpen(false);
      setCreditJumpMonth("");
      setFormQualCartao("");
      setCardsResumoMes(currentMonth);
      setCardsResumoCartao("todos");
      setCardsResumoCategoria("todas");
      setCardsResumoTag("todas");
      setCardsResumoBusca("");
    },
    resetAnalysisView: () => {
      setFiltroMesAnalise(currentMonth);
      setAnalisePerfilView("geral");
      setAnaliseFonteView("geral");
    },
    resetProjectionView: () => {
      setProjectionMode("acumulado");
      setProjecaoPerfilView("geral");
    },
    navigateHome: () => {
      scrollPorAbaRef.current = {
        transacoes: 0,
        cartoes: 0,
        gastos: 0,
        projecao: 0,
      };
      setActiveTab("transacoes");
      window.scrollTo({ top: 0, behavior: "auto" });
    },
  });
};

const handleHeaderTabChange = (tab: TabType) => {
  setIsMobileHeaderMenuOpen(false);

  if (activeTab === "gastos" && tab !== "gastos") {
    setFiltroMesAnalise(getHojeLocal().substring(0, 7));
  }

  if (tab === "cartoes" && activeTab === "cartoes" && isCcExpanded) {
    setIsCcExpanded(false);
    setSelectedCreditCardId("");
    return;
  }

  if (activeTab === "cartoes" && tab !== "cartoes") {
    setIsCcExpanded(false);
    setSelectedCreditCardId("");
    setCreditCardsPage(1);
  }

  setActiveTab(tab);
};

const scrollPorAbaRef = useRef<Record<string, number>>({
  transacoes: 0,
  cartoes: 0,
  gastos: 0,
  projecao: 0,
});

const removeCCTag = async (tag: string) => {
  const target = String(tag ?? "").trim();
  if (!target) return;

  const userId = String(session?.user?.id ?? "").trim();
  if (!userId) {
    toastCompact("Sessão inválida para remover tag.", "error");
    return;
  }

  const confirmou = await new Promise<boolean>((resolve) => {
    abrirConfirmacao({
      title: "Remover tag",
      message: `Tem certeza que deseja excluir a tag "${target}"? Essa ação não apaga lançamentos já criados, mas remove a tag da sua lista.`,
      confirmText: "Remover",
      cancelText: "Cancelar",
      onConfirm: () => {
        resolve(true);
        fecharConfirmacao();
      },
      onCancel: () => {
        resolve(false);
        fecharConfirmacao();
      },
    });
  });

  if (!confirmou) {
    return;
  }

  try {
    await deleteUserTag({
      userId,
      nome: target,
    });

    setCcTags((prev) =>
      prev.filter((t) => t.trim().toLowerCase() !== target.toLowerCase())
    );

    if ((formTagCC || "").trim().toLowerCase() === target.toLowerCase()) {
      setFormTagCC("");
    }

    setStatementImportPreview((prev) => {
      if (!prev) return prev;

      return {
        ...prev,
        rows: prev.rows.map((row) =>
          String(row.selectedTag ?? "").trim().toLowerCase() ===
          target.toLowerCase()
            ? { ...row, selectedTag: "" }
            : row
        ),
      };
    });

    toastCompact("Tag removida.", "success");
  } catch (err) {
    console.error("ERRO AO REMOVER TAG:", err);
    toastCompact("Erro ao remover tag do banco.", "error");
  }
};

const adicionarTag = async () => {
  const nome = String(novaTag ?? "").trim();

  if (!nome) {
    toastCompact("Digite o nome da tag.", "error");
    return;
  }

  const userId = String(session?.user?.id ?? "").trim();

  if (!userId) {
    toastCompact("Sessão inválida para criar tag.", "error");
    return;
  }

  const jaExiste = (ccTags ?? []).some(
    (tag) => String(tag ?? "").trim().toLowerCase() === nome.toLowerCase()
  );

  if (jaExiste) {
    toastCompact("Essa tag já existe.", "info");
    setNovaTag("");
    setShowModalTag(false);
    return;
  }

  try {
    await insertUserTag({
      userId,
      nome,
    });

    setCcTags((prev) =>
      Array.from(new Set([...(prev ?? []), nome])).sort((a, b) =>
        a.localeCompare(b, "pt-BR")
      )
    );

    setFormTagCC(nome);

    setNovaTag("");
    setShowModalTag(false);

    toastCompact("Tag criada.", "success");
  } catch (err) {
    console.error("ERRO AO CRIAR TAG:", err);
    toastCompact("Erro ao criar tag.", "error");
  }
};

type ConfirmState = {
  title: string;
  message: string;
  confirmText: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel?: () => void; // 👈 adiciona isso
};

const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);

function abrirConfirmacao(opts: ConfirmState) {
  setConfirmState({
    ...opts,
    cancelText: opts.cancelText ?? "Cancelar",
  });
}

function fecharConfirmacao() {
  setConfirmState(null);
}

function confirmToast(opts: ConfirmState) {
  abrirConfirmacao(opts);
}

  // daqui pra baixo segue seu código normal:
  // const [transacoes, setTransacoes] = useState(...)
  // const activeProfile = ...
  // ...
const [creditCardsLoaded, setCreditCardsLoaded] = useState(false);
const [accountsLoaded, setAccountsLoaded] = useState(false);


 const [transacoes, setTransacoes] = useState<Transaction[]>([]);
const dashboardPerformanceCacheRef = useRef<{
  bankSummary?: {
    transactions: Transaction[];
    profiles: Profile[];
    profileView: "geral" | "PF" | "PJ";
    today: string;
    result: any;
  };
  cardSummary?: {
    transactions: Transaction[];
    profiles: Profile[];
    creditCards: any[];
    installments: ParcelamentoFaturaApp[];
    payments: PagamentoFaturaApp[];
    manualStatuses: FaturaStatusManualApp[];
    profileView: "geral" | "PF" | "PJ";
    today: string;
    result: any;
  };
}>({});
const descriptionSuggestions = useMemo(() => {
  const seen = new Set<string>();

  return [...(transacoes ?? [])]
    .sort((a: any, b: any) => {
      const dateCompare = String(b?.data ?? "").localeCompare(String(a?.data ?? ""));
      if (dateCompare !== 0) return dateCompare;
      return String(b?.createdAt ?? b?.created_at ?? "").localeCompare(
        String(a?.createdAt ?? a?.created_at ?? "")
      );
    })
    .map((transaction: any) =>
      String(transaction?.descricao ?? "")
        .replace(/\s*\(\s*\d+\s*\/\s*\d+\s*\)\s*$/g, "")
        .trim()
    )
    .filter((description) => {
      if (!description) return false;
      const key = description
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLocaleLowerCase("pt-BR");
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 500);
}, [transacoes]);
const [parcelamentosFatura, setParcelamentosFatura] = useState<ParcelamentoFaturaApp[]>([]);

const [faturasStatusManual, setFaturasStatusManual] = useState<FaturaStatusManualApp[]>([]);
  
  const [projectionMode, setProjectionMode] = useState<"acumulado" | "mensal">("acumulado");
  const [projectionPreferencesByProfile, setProjectionPreferencesByProfile] = useState<Record<ProjectionProfile, ProjectionPreferences>>({
    pf: { ...EMPTY_PROJECTION_PREFERENCES },
    pj: { ...EMPTY_PROJECTION_PREFERENCES },
  });
  const [projectionPreferencesLoadingByProfile, setProjectionPreferencesLoadingByProfile] =
    useState<Record<ProjectionProfile, boolean>>({
      pf: false,
      pj: false,
    });
  const [projectionPreferencesErrorByProfile, setProjectionPreferencesErrorByProfile] =
    useState<Record<ProjectionProfile, string | null>>({
      pf: null,
      pj: null,
    });
  const projectionPreferencesLoadRequestRef = useRef<Record<ProjectionProfile, number>>({
    pf: 0,
    pj: 0,
  });

  const ui = useUI();
 
const [pagamentosFatura, setPagamentosFatura] = useState<PagamentoFaturaApp[]>([]);

  // --- Auth Session ---
  const [session, setSession] = useState<Session | null>(null);
const [sessionLoading, setSessionLoading] = useState(true);

const [authScreenMode, setAuthScreenMode] = useState<AuthScreenMode>("login");

type AppNotification = {
  id: string;
  type: "info" | "update" | "feature" | "warning";
  title: string;
  preview: string;
  message: string;
  date: string;
  read: boolean;
};

const [notifications, setNotifications] = useState<AppNotification[]>([]);
const [selectedNotificationId, setSelectedNotificationId] = useState<string | null>(null);

type HelpModalMode = "tutorial" | "support" | null;

const [helpMenuOpen, setHelpMenuOpen] = useState(false);
const [helpModalMode, setHelpModalMode] = useState<HelpModalMode>(null);
const helpMenuRef = useRef<HTMLDivElement | null>(null);

useEffect(() => {
  if (!helpMenuOpen) return;

  const handleClickOutsideHelpMenu = (event: MouseEvent) => {
    const target = event.target as Node | null;

    if (!target) return;

    if (helpMenuRef.current?.contains(target)) {
      return;
    }

    setHelpMenuOpen(false);
  };

  document.addEventListener("mousedown", handleClickOutsideHelpMenu);

  return () => {
    document.removeEventListener("mousedown", handleClickOutsideHelpMenu);
  };
}, [helpMenuOpen]);

const [userWhatsapp, setUserWhatsappState] = useState("");
const [settingsWhatsapp, setSettingsWhatsapp] = useState("");
const [settingsWhatsappSaving, setSettingsWhatsappSaving] = useState(false);
const [onboardingWhatsappStatus, setOnboardingWhatsappStatusState] =
  useState<OnboardingWhatsappStatus | null>(null);
const [onboardingWhatsapp, setOnboardingWhatsapp] = useState("");
const [onboardingWhatsappSaving, setOnboardingWhatsappSaving] = useState(false);

const [settingsNewEmail, setSettingsNewEmail] = useState("");
const [settingsEmailSaving, setSettingsEmailSaving] = useState(false);

const [settingsAccessOpen, setSettingsAccessOpen] = useState(false);
const [settingsPasswordOpen, setSettingsPasswordOpen] = useState(false);
const [settingsWhatsappOpen, setSettingsWhatsappOpen] = useState(false);

const [settingsCurrentPassword, setSettingsCurrentPassword] = useState("");
const [settingsNewPassword, setSettingsNewPassword] = useState("");
const [settingsConfirmPassword, setSettingsConfirmPassword] = useState("");
const [settingsPasswordSaving, setSettingsPasswordSaving] = useState(false);

const [supportForm, setSupportForm] = useState({
  nome: "",
  email: "",
  whatsapp: "",
  mensagem: "",
  arquivo: null as File | null,
});

const [supportSending, setSupportSending] = useState(false);

const fileToBase64 = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      const result = String(reader.result ?? "");
      resolve(result);
    };

    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

const handleSaveSettingsWhatsapp = async () => {
  if (settingsWhatsappSaving) return;

  const userId = String(session?.user?.id ?? "").trim();
  const whatsappRaw = String(settingsWhatsapp ?? "").trim();
  const hasCurrentWhatsapp = String(userWhatsapp ?? "").trim().length > 0;
  const whatsapp = normalizeWhatsappForStorage(whatsappRaw);

  if (!userId) {
    toastCompact("Sessão inválida para salvar WhatsApp.", "error");
    return;
  }

  if (!whatsappRaw) {
    if (!hasCurrentWhatsapp) {
      toastCompact("Não há WhatsApp vinculado para remover.", "info");
      return;
    }

    const confirmed = await confirm({
      title: "Remover WhatsApp",
      message:
        "Tem certeza que deseja remover o WhatsApp vinculado a esta conta? Você poderá cadastrar outro número depois.",
      confirmText: "Remover",
      cancelText: "Cancelar",
      tone: "danger",
    });

    if (!confirmed) {
      setSettingsWhatsapp(formatWhatsappForDisplay(userWhatsapp));
      return;
    }

    setSettingsWhatsappSaving(true);

    try {
      await clearUserWhatsappFromSettings(userId);

      setUserWhatsappState("");
      setSettingsWhatsapp("");
      setSupportForm((prev) => ({
        ...prev,
        whatsapp: "",
      }));

      toastCompact("WhatsApp removido com sucesso.", "success");
    } catch (err) {
      console.error("ERRO AO REMOVER WHATSAPP DO USUARIO:", err);
      toastCompact("Não foi possível remover o WhatsApp.", "error");
      setSettingsWhatsapp(formatWhatsappForDisplay(userWhatsapp));
    } finally {
      setSettingsWhatsappSaving(false);
    }

    return;
  }

  if (!isValidBrazilWhatsapp(whatsappRaw)) {
    toastCompact("Informe um WhatsApp válido com DDD.", "error");
    return;
  }

  setSettingsWhatsappSaving(true);

  try {
    await assertWhatsappAvailableForUser(userId, whatsapp);
    await setUserWhatsapp(userId, whatsapp);

    void notifyNimbleUserRegistration(String(session?.access_token ?? "")).catch(
      (error) => {
        console.error("ERRO AO NOTIFICAR CADASTRO PARA NIMBLE:", error);
      }
    );

    setUserWhatsappState(whatsapp);
    setSettingsWhatsapp(formatWhatsappForDisplay(whatsapp));
    setSupportForm((prev) => ({
      ...prev,
      whatsapp: formatWhatsappForDisplay(whatsapp),
    }));

    toastCompact("WhatsApp atualizado com sucesso.", "success");
  } catch (err) {
    console.error("ERRO AO SALVAR WHATSAPP DO USUARIO:", err);
    if (isWhatsappAlreadyLinkedError(err)) {
      toastCompact(WHATSAPP_ALREADY_LINKED_MESSAGE, "error");
    } else {
      toastCompact("Não foi possível salvar o WhatsApp.", "error");
    }
  } finally {
    setSettingsWhatsappSaving(false);
  }
};

const handleSaveOnboardingWhatsapp = async () => {
  if (onboardingWhatsappSaving) return;

  const userId = String(session?.user?.id ?? "").trim();
  const rawWhatsapp = String(onboardingWhatsapp ?? "").trim();

  if (!userId) {
    toastCompact("Sessão inválida para concluir onboarding.", "error");
    return;
  }

  if (!isValidBrazilWhatsapp(rawWhatsapp)) {
    toastCompact("Informe um WhatsApp válido com DDD.", "error");
    return;
  }

  const whatsapp = normalizeWhatsappForStorage(rawWhatsapp);

  setOnboardingWhatsappSaving(true);

  try {
    await assertWhatsappAvailableForUser(userId, whatsapp);
    await setUserWhatsappAndOnboardingStatus(userId, whatsapp, "done");

    void notifyNimbleUserRegistration(String(session?.access_token ?? "")).catch(
      (error) => {
        console.error("ERRO AO NOTIFICAR CADASTRO PARA NIMBLE:", error);
      }
    );

    setOnboardingWhatsappStatusState("done");
    setUserWhatsappState(whatsapp);
    setOnboardingWhatsapp(formatWhatsappForDisplay(whatsapp));
    setSettingsWhatsapp(formatWhatsappForDisplay(whatsapp));
    setSupportForm((prev) => ({
      ...prev,
      whatsapp: formatWhatsappForDisplay(whatsapp),
    }));

    toastCompact("Onboarding concluído com sucesso.", "success");
    setOnboardingView("panel");
  } catch (err) {
    console.error("ERRO AO SALVAR WHATSAPP NO ONBOARDING:", err);
    if (isWhatsappAlreadyLinkedError(err)) {
      toastCompact(WHATSAPP_ALREADY_LINKED_MESSAGE, "error");
    } else {
      toastCompact("Não foi possível salvar o WhatsApp. Tente novamente.", "error");
    }
  } finally {
    setOnboardingWhatsappSaving(false);
  }
};

const handleSkipOnboardingWhatsapp = async () => {
  if (onboardingWhatsappSaving) return;

  const userId = String(session?.user?.id ?? "").trim();

  if (!userId) {
    toastCompact("Sessão inválida para concluir onboarding.", "error");
    return;
  }

  setOnboardingWhatsappSaving(true);

  try {
    await setOnboardingWhatsappStatus(userId, "skipped");
    setOnboardingWhatsappStatusState("skipped");
    toastCompact("Onboarding concluído com sucesso.", "success");
    setOnboardingView("panel");
  } catch (err) {
    console.error("ERRO AO PULAR ETAPA DE WHATSAPP:", err);
    toastCompact("Não foi possível concluir agora. Tente novamente.", "error");
  } finally {
    setOnboardingWhatsappSaving(false);
  }
};

const handleRequestEmailChange = async () => {
  if (settingsEmailSaving) return;

  const currentEmail = String(session?.user?.email ?? "").trim().toLowerCase();
  const nextEmail = String(settingsNewEmail ?? "").trim().toLowerCase();

  if (!session?.user?.id) {
    toastCompact("Sessão inválida para alterar e-mail.", "error");
    return;
  }

  if (!nextEmail) {
    toastCompact("Informe o novo e-mail de acesso.", "error");
    return;
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmail)) {
    toastCompact("Informe um e-mail válido.", "error");
    return;
  }

  if (nextEmail === currentEmail) {
    toastCompact("O novo e-mail precisa ser diferente do atual.", "error");
    return;
  }

  const confirmou = await new Promise<boolean>((resolve) => {
    abrirConfirmacao({
      title: "Alterar e-mail de acesso",
      message:
        "Vamos enviar uma confirmação para o novo e-mail. Por segurança, você será desconectado e deverá entrar novamente após confirmar a troca.",
      confirmText: "Enviar confirmação",
      cancelText: "Cancelar",
      onConfirm: () => {
        resolve(true);
        fecharConfirmacao();
      },
      onCancel: () => {
        resolve(false);
        fecharConfirmacao();
      },
    });
  });

  if (!confirmou) return;

  setSettingsEmailSaving(true);

  try {
    const { error } = await supabase.auth.updateUser({
      email: nextEmail,
    });

    if (error) throw error;

    toastCompact(
      "Confirmação enviada. Entre novamente após validar o novo e-mail.",
      "success"
    );

    setSettingsNewEmail("");

   await supabase.auth.signOut({ scope: "local" });
  } catch (err) {
    console.error("ERRO AO SOLICITAR TROCA DE EMAIL:", err);
    toastCompact("Não foi possível solicitar a troca de e-mail.", "error");
  } finally {
    setSettingsEmailSaving(false);
  }
};

const handleRequestPasswordChange = async () => {
  if (settingsPasswordSaving) return;

  const email = String(session?.user?.email ?? "").trim().toLowerCase();
  const currentPassword = String(settingsCurrentPassword ?? "");
  const newPassword = String(settingsNewPassword ?? "");
  const confirmPassword = String(settingsConfirmPassword ?? "");

  if (!session?.user?.id || !email) {
    toastCompact("Sessão inválida para alterar senha.", "error");
    return;
  }

  if (!currentPassword) {
    toastCompact("Informe sua senha atual.", "error");
    return;
  }

  setSettingsPasswordSaving(true);

  try {
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password: currentPassword,
    });

    if (signInError) {
      toastCompact("Senha atual incorreta.", "error");
      return;
    }

    if (newPassword.length < 8) {
      toastCompact("A nova senha precisa ter pelo menos 8 caracteres.", "error");
      return;
    }

    if (newPassword !== confirmPassword) {
      toastCompact("As senhas não conferem.", "error");
      return;
    }

    if (currentPassword === newPassword) {
      toastCompact("A nova senha precisa ser diferente da senha atual.", "error");
      return;
    }

    const confirmou = await new Promise<boolean>((resolve) => {
      abrirConfirmacao({
        title: "Alterar senha de acesso",
        message:
          "Sua senha atual foi validada. Agora vamos alterar sua senha de acesso. Por segurança, você será desconectado e deverá entrar novamente com a nova senha.",
        confirmText: "Alterar senha",
        cancelText: "Cancelar",
        onConfirm: () => {
          resolve(true);
          fecharConfirmacao();
        },
        onCancel: () => {
          resolve(false);
          fecharConfirmacao();
        },
      });
    });

    if (!confirmou) return;

    const { error: updateError } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (updateError) throw updateError;

    toastCompact("Senha alterada com sucesso. Entre novamente.", "success");

    setSettingsCurrentPassword("");
    setSettingsNewPassword("");
    setSettingsConfirmPassword("");

    await supabase.auth.signOut({ scope: "local" });
  } catch (err) {
    console.error("ERRO AO ALTERAR SENHA:", err);
    toastCompact("Não foi possível alterar a senha.", "error");
  } finally {
    setSettingsPasswordSaving(false);
  }
};

const handleSubmitSupportTicket = async () => {
  if (supportSending) return;

  const nome = supportForm.nome.trim();
  const email = supportForm.email.trim();
  const whatsapp = supportForm.whatsapp.trim();
  const mensagem = supportForm.mensagem.trim();
  const arquivo = supportForm.arquivo;

  if (!nome) {
    toastCompact("Informe seu nome para enviar o suporte.", "error");
    return;
  }

  if (!email) {
    toastCompact("Informe seu email para enviar o suporte.", "error");
    return;
  }

  if (!mensagem || mensagem.length < 10) {
    toastCompact("Descreva sua dúvida ou problema com mais detalhes.", "error");
    return;
  }

if (arquivo && arquivo.size > 3 * 1024 * 1024) {
  toastCompact("O anexo deve ter no máximo 3MB.", "error");
  return;
}

  setSupportSending(true);

  try {
    const attachment = arquivo
      ? {
          name: arquivo.name,
          type: arquivo.type,
          size: arquivo.size,
          content: await fileToBase64(arquivo),
        }
      : null;

    const response = await fetch("/api/support-ticket", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        nome,
        email,
        whatsapp,
        mensagem,
        attachment,
        userId: session?.user?.id ?? null,
        userEmail: session?.user?.email ?? null,
        pageUrl: window.location.href,
        userAgent: navigator.userAgent,
        createdAt: new Date().toISOString(),
      }),
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      throw new Error(data?.error || "Erro ao enviar solicitação.");
    }

    toastCompact(
      "Solicitação enviada. Nosso prazo de resposta é de até 48h.",
      "success"
    );

setSupportForm({
  nome: "",
  email: String(session?.user?.email ?? "").trim(),
  whatsapp: formatWhatsappForDisplay(userWhatsapp),
  mensagem: "",
  arquivo: null,
});

    setHelpModalMode(null);
  } catch (err) {
    console.error("ERRO AO ENVIAR SUPORTE:", err);
    toastCompact("Não foi possível enviar sua solicitação agora.", "error");
  } finally {
    setSupportSending(false);
  }
};

const loadNotifications = useCallback(async () => {
  const userId = String(session?.user?.id ?? "").trim();

  if (!userId) {
    setNotifications([]);
    setSelectedNotificationId(null);
    return;
  }

  try {
    const data = await getNotificationsWithReadStatus(userId);

    setNotifications(
      data.map((item) => ({
        id: item.id,
        type: item.type,
        title: item.title,
        preview: item.preview,
        message: item.message,
        date: item.createdAt,
        read: item.isRead,
      }))
    );
  } catch (err) {
    console.error("ERRO AO CARREGAR NOTIFICACOES:", err);
  }
}, [session?.user?.id]);

useEffect(() => {
  void loadNotifications();
}, [loadNotifications]);

const notificationsSorted = useMemo(() => {
  return [...notifications].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );
}, [notifications]);

const unreadNotificationsCount = useMemo(() => {
  return notifications.filter((item) => !item.read).length;
}, [notifications]);

const selectedNotification = useMemo(() => {
  return notifications.find((item) => item.id === selectedNotificationId) ?? null;
}, [notifications, selectedNotificationId]);

const handleOpenNotification = async (notificationId: string) => {
  const userId = String(session?.user?.id ?? "").trim();
  if (!userId) return;

  setSelectedNotificationId(notificationId);

  const alvo = notifications.find((item) => item.id === notificationId);
  if (!alvo || alvo.read) return;

  try {
    await markNotificationAsRead(userId, notificationId);

    setNotifications((prev) =>
      prev.map((item) =>
        item.id === notificationId ? { ...item, read: true } : item
      )
    );
  } catch (err) {
    console.error("ERRO AO MARCAR NOTIFICACAO COMO LIDA:", err);
  }
};

const handleBackToNotifications = () => {
  setSelectedNotificationId(null);
};

const formatNotificationDate = (value: string) => {
  try {
    return new Date(value).toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  } catch {
    return value;
  }
};

const getNotificationTypeLabel = (type: AppNotification["type"]) => {
  switch (type) {
    case "update":
      return "Novidade";
    case "feature":
      return "Recurso";
    case "warning":
      return "Aviso";
    case "info":
    default:
      return "Informação";
  }
};

const getNotificationTypeClasses = (type: AppNotification["type"]) => {
  switch (type) {
    case "update":
      return "bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300";
    case "feature":
      return "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300";
    case "warning":
      return "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300";
    case "info":
    default:
      return "bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-300";
  }
};

const [accessRole, setAccessRole] = useState<"admin" | "user" | null>(null);
const [subscriptionStatus, setSubscriptionStatus] = useState<string | null>(null);
const [subscriptionPeriodEnd, setSubscriptionPeriodEnd] = useState<string | null>(null);
const [cancelAtPeriodEnd, setCancelAtPeriodEnd] = useState(false);
const [accessLoading, setAccessLoading] = useState(true);
const accessBootstrapDoneRef = useRef(false);

const [checkoutSuccessVisible, setCheckoutSuccessVisible] = useState(false);
const [checkoutSyncing, setCheckoutSyncing] = useState(false);
const checkoutHandledRef = useRef(false);
const [billingReturnVisible, setBillingReturnVisible] = useState(false);
const billingHandledRef = useRef(false);
const [acceptedSubscriptionTerms, setAcceptedSubscriptionTerms] =
  useState(false);

const CHECKOUT_GUARD_STORAGE_KEY = "fluxmoney_expected_checkout_user_id";
const POST_CHECKOUT_LOGIN_MESSAGE_KEY = "fluxmoney_post_checkout_login_message";

const carregarDadosUsuario = async (userId: string) => {
  const cleanUserId = String(userId ?? "").trim();
  if (!cleanUserId) return;

  if (authLoadInFlightRef.current === cleanUserId) return;

  authLoadInFlightRef.current = cleanUserId;
  const requestId = ++authLoadRequestIdRef.current;

  try {
const [
  creditCardRows,
  rows,
  txRows,
  invoicePaymentRows,
  invoiceInstallmentsRows,
  invoiceManualStatusRows,
  categoryRows,
  tagRows,
  favoriteId,
  hiddenIds,
  savedAccountOrderIds,
  userContactInfo,
  importBatchRows,
  accountImportBatchRows,
] = await Promise.all([
  fetchCreditCards(cleanUserId),
  fetchAccounts(cleanUserId),
  fetchTransactions(cleanUserId),
  fetchInvoicePayments(cleanUserId),
  fetchInvoiceInstallments(cleanUserId),
  fetchInvoiceManualStatus(cleanUserId),
  fetchUserCategories(cleanUserId),
  fetchUserTags(cleanUserId),
getUserFavoriteAccount(cleanUserId),
getUserHiddenAccounts(cleanUserId),
getUserAccountOrder(cleanUserId),
getUserContactInfo(cleanUserId),

(async () => {
  const { data, error } = await supabase
    .from("statement_import_batches")
    .select("target_credit_card_id")
    .eq("user_id", cleanUserId)
    .eq("mode", "cartao")
    .not("target_credit_card_id", "is", null);

  if (error) throw error;
  return data ?? [];
})(),
(async () => {
  const { data, error } = await supabase
    .from("statement_import_batches")
    .select("target_account_id")
    .eq("user_id", cleanUserId)
    .eq("mode", "conta")
    .not("target_account_id", "is", null);

  if (error) throw error;
  return data ?? [];
})(),

]);

    if (requestId !== authLoadRequestIdRef.current) {
      return;
    }

setCreditCards(
  creditCardRows.map((row: any) => {
    const mapped = mapCreditCardRowToApp(row) as any;

    return {
      ...mapped,
      is_active:
        typeof mapped?.is_active === "boolean"
          ? mapped.is_active
          : typeof row?.is_active === "boolean"
          ? row.is_active
          : true,
      perfil:
        String(
          mapped?.perfil ??
            row?.perfil ??
            row?.brand ??
            "pf"
        ).toLowerCase() === "pj"
          ? "pj"
          : "pf",
    };
  }) as any
);
    setCreditCardsLoaded(true);

    setCardsWithImportHistory(
  new Set(
    (importBatchRows ?? [])
      .map((row: any) => String(row?.target_credit_card_id ?? "").trim())
      .filter(Boolean)
  )
);

setAccountsWithImportHistory(
  new Set(
    (accountImportBatchRows ?? [])
      .map((row: any) => String(row?.target_account_id ?? "").trim())
      .filter(Boolean)
  )
);

const profilesFromDb = rows.map(mapAccountRowToProfile);

const profileIdsValidos = new Set(
  (profilesFromDb ?? [])
    .map((p: any) => String(p?.id ?? "").trim())
    .filter(Boolean)
);

const favoriteIdSafe = String(favoriteId ?? "").trim();

const favoriteIdValido =
  favoriteIdSafe && profileIdsValidos.has(favoriteIdSafe)
    ? favoriteIdSafe
    : null;

const hiddenIdsSafe = Array.isArray(hiddenIds)
  ? hiddenIds
      .map((id: any) => String(id ?? "").trim())
      .filter((id: string) => !!id && profileIdsValidos.has(id))
  : [];
const accountOrderIdsSafe = Array.isArray(savedAccountOrderIds)
  ? savedAccountOrderIds
      .map((id: any) => String(id ?? "").trim())
      .filter((id: string) => !!id && profileIdsValidos.has(id))
  : [];

setProfiles((profilesFromDb ?? []) as any);
setFavoriteAccountId(favoriteIdValido);
setHiddenAccountIds(hiddenIdsSafe);
setAccountOrderIds(accountOrderIdsSafe);
setAccountsLoaded(true);

const appTransactionsFromDb = txRows.map((row: any) =>
  normalizeCreditTransactionCardRefs(mapTransactionRowToApp(row))
);

setTransacoes(appTransactionsFromDb as any);

    setPagamentosFatura(
      (invoicePaymentRows ?? []).map(mapInvoicePaymentRowToApp) as any
    );
    setParcelamentosFatura(
      (invoiceInstallmentsRows ?? []).map(mapInvoiceInstallmentRowToApp) as any
    );
    setFaturasStatusManual(
      (invoiceManualStatusRows ?? []).map(mapInvoiceManualStatusRowToApp) as any
    );

    const nextCategorias = {
      receita: Array.from(
        new Set([
          ...((CATEGORIAS_PADRAO?.receita ?? []).filter(Boolean)),
          ...(categoryRows ?? [])
            .filter((item) => item.tipo === "receita")
            .map((item) => String(item.nome ?? "").trim())
            .filter(Boolean),
        ])
      ).sort((a, b) => a.localeCompare(b, "pt-BR")),
      despesa: Array.from(
        new Set([
          ...((CATEGORIAS_PADRAO?.despesa ?? []).filter(Boolean)),
          ...(categoryRows ?? [])
            .filter((item) => item.tipo === "despesa")
            .map((item) => String(item.nome ?? "").trim())
            .filter(Boolean),
        ])
      ).sort((a, b) => a.localeCompare(b, "pt-BR")),
    };

    setCategorias(nextCategorias as any);

    setCcTags(
      Array.from(
        new Set(
          (tagRows ?? [])
            .map((item) => String(item.nome ?? "").trim())
            .filter(Boolean)
        )
      ).sort((a, b) => a.localeCompare(b, "pt-BR"))
    );

    const whatsappFromDb = String(userContactInfo?.whatsappNumber ?? "").trim();
    const whatsappMasked = formatWhatsappForDisplay(whatsappFromDb);

setUserWhatsappState(whatsappFromDb);
setSettingsWhatsapp(whatsappMasked);
setOnboardingWhatsapp(whatsappMasked);
setOnboardingWhatsappStatusState(userContactInfo?.onboardingWhatsappStatus ?? null);
setSupportForm((prev) => ({
  ...prev,
  whatsapp: whatsappMasked,
}));

if (whatsappFromDb && userContactInfo?.nimbleWelcomeStatus === "failed") {
  void notifyNimbleUserRegistration(String(session?.access_token ?? "")).catch(
    (error) => {
      console.error("ERRO AO REPROCESSAR NOTIFICACAO PARA NIMBLE:", error);
    }
  );
}

  } catch (err) {
    console.error("ERRO AO CARREGAR DADOS DO USUARIO:", err);
    setAccountsLoaded(true);
    setCreditCardsLoaded(true);
  } finally {
    if (authLoadInFlightRef.current === cleanUserId) {
      authLoadInFlightRef.current = "";
    }
  }
};

const touchCardAndRefreshInState = async (cardId: string) => {
  const userId = String(session?.user?.id ?? "").trim();
  const id = String(cardId ?? "").trim();

  if (!userId || !id) return;

  try {
    const touchedRow = await touchCreditCardById(id, userId);
    const mappedTouched = mapCreditCardRowToApp(touchedRow as any) as any;

    setCreditCards((prev: any[]) =>
      (Array.isArray(prev) ? prev : []).map((card: any) =>
        String(card?.id ?? "") === id
          ? {
              ...card,
              ...mappedTouched,
              is_active:
                typeof card?.is_active === "boolean"
                  ? card.is_active
                  : typeof (touchedRow as any)?.is_active === "boolean"
                  ? (touchedRow as any).is_active
                  : true,
            }
          : card
      )
    );
  } catch (err) {
    console.error("ERRO AO ATUALIZAR ORDEM DO CARTAO:", err);
  }
};

const clearCardImportHistory = async (cardId: string, userId: string) => {
  const safeCardId = String(cardId ?? "").trim();
  const safeUserId = String(userId ?? "").trim();

  if (!safeCardId || !safeUserId) return;

  const { data: batchRows, error: batchFetchError } = await supabase
    .from("statement_import_batches")
    .select("id")
    .eq("user_id", safeUserId)
    .eq("mode", "cartao")
    .eq("target_credit_card_id", safeCardId);

  if (batchFetchError) throw batchFetchError;

  const batchIds = (batchRows ?? [])
    .map((row: any) => String(row?.id ?? "").trim())
    .filter(Boolean);

  if (batchIds.length > 0) {
    const { error: entriesByBatchError } = await supabase
      .from("statement_import_entries")
      .delete()
      .in("batch_id", batchIds);

    if (entriesByBatchError) throw entriesByBatchError;
  }

  const { error: entriesByCardError } = await supabase
    .from("statement_import_entries")
    .delete()
    .eq("user_id", safeUserId)
    .eq("mode", "cartao")
    .eq("target_credit_card_id", safeCardId);

  if (entriesByCardError) throw entriesByCardError;

  if (batchIds.length > 0) {
    const { error: batchDeleteError } = await supabase
      .from("statement_import_batches")
      .delete()
      .in("id", batchIds);

    if (batchDeleteError) throw batchDeleteError;
  }
};

const clearAccountImportHistory = async (accountId: string, userId: string) => {
  const safeAccountId = String(accountId ?? "").trim();
  const safeUserId = String(userId ?? "").trim();

  if (!safeAccountId || !safeUserId) return;

  const { data: batchRows, error: batchFetchError } = await supabase
    .from("statement_import_batches")
    .select("id")
    .eq("user_id", safeUserId)
    .eq("mode", "conta")
    .eq("target_account_id", safeAccountId);

  if (batchFetchError) throw batchFetchError;

  const batchIds = (batchRows ?? [])
    .map((row: any) => String(row?.id ?? "").trim())
    .filter(Boolean);

  if (batchIds.length > 0) {
    const { error: entriesByBatchError } = await supabase
      .from("statement_import_entries")
      .delete()
      .in("batch_id", batchIds);

    if (entriesByBatchError) throw entriesByBatchError;
  }

  const { error: entriesByAccountError } = await supabase
    .from("statement_import_entries")
    .delete()
    .eq("user_id", safeUserId)
    .eq("mode", "conta")
    .eq("target_account_id", safeAccountId);

  if (entriesByAccountError) throw entriesByAccountError;

  if (batchIds.length > 0) {
    const { error: batchDeleteError } = await supabase
      .from("statement_import_batches")
      .delete()
      .in("id", batchIds);

    if (batchDeleteError) throw batchDeleteError;
  }
};

const isRecoveryUrl = () => {
  const pathname = String(window.location.pathname || "").trim().toLowerCase();
  const hash = String(window.location.hash || "").toLowerCase();

  return pathname === "/reset-senha" || hash.includes("type=recovery");
};

const limparUrlAuth = () => {
  window.history.replaceState({}, document.title, "/");
};

useEffect(() => {
  let isAlive = true;

const limparEstadoUsuario = () => {
  authLoadInFlightRef.current = "";
  authLoadRequestIdRef.current += 1;

setProfiles([]);
setFavoriteAccountId(null);
setHiddenAccountIds([]);
setAccountOrderIds([]);
setTransacoes([]);
setCreditCards([]);
setPagamentosFatura([]);
setParcelamentosFatura([]);
setFaturasStatusManual([]);
setCategorias(CATEGORIAS_PADRAO);
setCcTags([]);
setUserWhatsappState("");
setSettingsWhatsapp("");
setOnboardingWhatsapp("");
setOnboardingWhatsappStatusState(null);
setSettingsNewEmail("");
setSettingsAccessOpen(false);
setSettingsPasswordOpen(false);
setSettingsWhatsappOpen(false);
setSettingsCurrentPassword("");
setSettingsNewPassword("");
setSettingsConfirmPassword("");
setSupportForm((prev) => ({
  ...prev,
  whatsapp: "",
}));
setAccountsLoaded(false);
setCreditCardsLoaded(false);
setCardsWithImportHistory(new Set());
setAccountsWithImportHistory(new Set());
};

const aplicarSessao = async (
  sess: Session | null,
  options?: { recovery?: boolean }
) => {
    if (!isAlive) return;

    setSession(sess);
    setSessionLoading(false);

const isRecovery = options?.recovery === true;

if (isRecovery) {
  setAuthScreenMode("reset");
  setAccessLoading(false);
  accessBootstrapDoneRef.current = true;
  return;
}

setAuthScreenMode("login");

    const userId = String(sess?.user?.id ?? "").trim();
    if (!userId) {
      limparEstadoUsuario();
      return;
    }

    if (authLoadInFlightRef.current === userId) {
      return;
    }

    await carregarDadosUsuario(userId);
  };

void supabase.auth.getSession().then(({ data }) => {
  const recovery = isRecoveryUrl();
  return aplicarSessao(data.session, { recovery });
});

const { data } = supabase.auth.onAuthStateChange((event, sess) => {
  const recovery = event === "PASSWORD_RECOVERY" || isRecoveryUrl();

  void aplicarSessao(sess, { recovery }).catch((err) => {
      console.error("Erro ao aplicar sessão:", err);
      authLoadInFlightRef.current = "";
      setSessionLoading(false);
    });
  });

  return () => {
    isAlive = false;
    data.subscription.unsubscribe();
  };
}, []);
  
const handleRegistrarPagamentoFatura = async (payload: {
  cartaoId: string;
  cartaoNome: string;
  cicloKey: string;
  dataPagamento: string;
  valor: number;
  contaId: string;
  contaLabel: string;
  criadoEm?: number;
}) => {
  if (invoicePaymentInFlightRef.current) {
    return;
  }

  const valor = Number(payload.valor) || 0;

  if (valor <= 0) {
    toastCompact("Valor de pagamento inválido.", "error");
    return;
  }

  if (!session?.user?.id) {
    toastCompact("Sessão inválida para registrar pagamento de fatura.", "error");
    return;
  }

  invoicePaymentInFlightRef.current = true;

  const cartaoRef = creditCards.find(
    (c: any) => String(c.id) === String(payload.cartaoId)
  );

  const nextTxId = Date.now();

  const novaTransacao: Transaction = {
    id: nextTxId,
    tipo: "despesa",
descricao: buildInvoicePaymentTransactionDescription({
  emissor: (cartaoRef as any)?.emissor,
  categoria: (cartaoRef as any)?.categoria,
}),
    valor: -Math.abs(Number(payload.valor || 0)),
    data: payload.dataPagamento,
    categoria: "Cartão de Crédito",
    tipoGasto: "",
    metodoPagamento: undefined,
    qualConta: payload.contaId,
    qualCartao: "",
    pago: true,
    contaId: payload.contaId,
    profileId: payload.contaId,
  };

try {
const createdTransactions = await persistTransactionsBatch([novaTransacao] as any);
const txApp = createdTransactions?.[0] as any;
const txIdSalva = String((txApp as any)?.id ?? "").trim();

  try {
    // 2) salva o registro de pagamento da fatura no Supabase
const novoPagamento: PagamentoFaturaApp = buildInvoicePayment({
  id: globalThis.crypto.randomUUID(),
  cartaoId: payload.cartaoId,
  cicloKey: payload.cicloKey,
  dataPagamento: payload.dataPagamento,
  valor,
  contaId: payload.contaId,
  contaLabel: payload.contaLabel,
  transacaoId: txIdSalva || String(nextTxId),
  snapshotCreatedAtMs: Date.now(),
}) as PagamentoFaturaApp;

    const invoicePayload = mapInvoicePaymentAppToInsert(
      novoPagamento,
      session.user.id
    );

    const savedRow = await insertInvoicePayment(invoicePayload);
    const savedPagamento = mapInvoicePaymentRowToApp(savedRow as any);

    const statusManualPagoApp = buildPaidInvoiceManualStatusRecord({
  id:
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `fsm_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
  cartaoId: String(payload.cartaoId),
  cicloKey: String(payload.cicloKey),
  criadoEm: Date.now(),
});

const savedManualStatusRow = await upsertInvoiceManualStatus(
  mapInvoiceManualStatusAppToInsert(statusManualPagoApp as any, session.user.id)
);

const savedManualStatus = mapInvoiceManualStatusRowToApp(
  savedManualStatusRow as any
);

    setTransacoes((prev) => [txApp as any, ...prev]);

    setPagamentosFatura((prev) => {
      const base = Array.isArray(prev) ? prev : [];
      return [...base, savedPagamento as any];
    });

    setFaturasStatusManual((prev) => {
  const base = Array.isArray(prev) ? prev : [];

  const semAtual = base.filter(
    (item: any) =>
      !(
        String(item?.cartaoId ?? "") === String(payload.cartaoId) &&
        String(item?.cicloKey ?? "") === String(payload.cicloKey)
      )
  );

  return [...semAtual, savedManualStatus as any];
});

    await touchCardAndRefreshInState(payload.cartaoId);

  } catch (invoiceErr) {
    if (txIdSalva && isUuid(txIdSalva)) {
      try {
        await deleteTransactionById(txIdSalva, session.user.id);
      } catch (rollbackErr) {
        console.error(
          "ERRO NO ROLLBACK DA TRANSACAO APOS FALHA NO PAGAMENTO DE FATURA:",
          rollbackErr
        );
      }
    }

    throw invoiceErr;
  }
} catch (err) {
  console.error("ERRO AO REGISTRAR PAGAMENTO DE FATURA:", err);
  toastCompact("Erro ao registrar pagamento da fatura.", "error");
} finally {
  invoicePaymentInFlightRef.current = false;
}
};

const handleRegistrarParcelamentoFatura = async ({
  cartaoId,
  cicloKey,
  dataAcordo,
  valorOriginal,
  valorEntrada,
  saldoParcelado,
  quantidadeParcelas,
  valorParcela,
}: {
  cartaoId: string;
  cicloKey: string;
  dataAcordo: string;
  valorOriginal: number;
  valorEntrada: number;
  saldoParcelado: number;
  quantidadeParcelas: number;
  valorParcela: number;
}) => {
  if (invoiceInstallmentInFlightRef.current) {
    return;
  }

  invoiceInstallmentInFlightRef.current = true;

  try {
    if (!session?.user?.id) {
      toastCompact("Sessão inválida para registrar parcelamento.", "error");
      return;
    }

    const qtd = Number(quantidadeParcelas);
    const valorParc = Number(valorParcela);
    const valorOrig = Number(valorOriginal);
    const valorEntr = Number(valorEntrada);
    const saldoParc = Number(saldoParcelado);

    if (!cartaoId || !cicloKey || !dataAcordo) return;
    if (!Number.isFinite(qtd) || qtd <= 0) return;
    if (!Number.isFinite(valorParc) || valorParc <= 0) return;
    if (!Number.isFinite(valorOrig) || valorOrig <= 0) return;

    const cartao = creditCards.find(
      (c: any) => String(c.id) === String(cartaoId)
    );

    const nomeCartao =
      String(
        (cartao as any)?.bankText ?? (cartao as any)?.categoria ?? "Cartão"
      ).trim() || "Cartão";

    const parcelamentoId =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `pf_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

    const valorTotalFinal = Number((qtd * valorParc).toFixed(2));
    const jurosTotal = Number((valorTotalFinal - saldoParc).toFixed(2));
    const criadoEm = Date.now();

    const acordo: ParcelamentoFaturaApp = {
      id: parcelamentoId,
      cartaoId: String(cartaoId),
      cicloKeyOrigem: String(cicloKey),
      dataAcordo,
      valorOriginal: valorOrig,
      valorEntrada: valorEntr,
      saldoParcelado: saldoParc,
      quantidadeParcelas: qtd,
      valorParcela: valorParc,
      valorTotalFinal,
      jurosTotal,
      criadoEm,
      status: "ativo",
    };

const installmentPayload = mapInvoiceInstallmentAppToInsert(
  acordo,
  session.user.id
);

const savedInstallmentRow = await insertInvoiceInstallment(
  installmentPayload
);

const savedInstallment = mapInvoiceInstallmentRowToApp(
  savedInstallmentRow as any
);

const savedInstallmentId = String((savedInstallment as any)?.id ?? "").trim();

const baseDate = new Date(`${dataAcordo}T12:00:00`);

const novasParcelasBase: Transaction[] = Array.from(
  { length: qtd },
  (_, idx) => {
    const parcelaNumero = idx + 1;
    const dataParcela = new Date(baseDate);
    dataParcela.setMonth(dataParcela.getMonth() + idx);

    const yyyy = dataParcela.getFullYear();
    const mm = String(dataParcela.getMonth() + 1).padStart(2, "0");
    const dd = String(dataParcela.getDate()).padStart(2, "0");
    const data = `${yyyy}-${mm}-${dd}`;

    const txId =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `tx_pf_${Date.now()}_${idx}_${Math.random()
            .toString(36)
            .slice(2, 9)}`;

    return {
      id: txId,
      tipo: "cartao_credito",
      descricao: `Parcelamento de fatura ${parcelaNumero}/${qtd}`,
      valor: valorParc,
      data,
      categoria: "Parcelamento de fatura",
      qualCartao: nomeCartao,
      cartaoId: String(cartaoId),
      tipoGasto: "parcelado",
      pago: false,
      createdAt: Date.now() + idx,
      criadoEm: Date.now() + idx,
      parcelaAtual: parcelaNumero,
      totalParcelas: qtd,
      origemLancamento: "parcelamento_fatura",
      parcelamentoFaturaId: parcelamentoId,
      faturaOrigemCicloKey: String(cicloKey),
    } as any;
  }
);

let savedTransactions: any[] = [];

try {
  savedTransactions = await persistTransactionsBatch(novasParcelasBase as any);

const statusManualApp = buildInstallmentInvoiceManualStatusRecord({
  id:
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `fsm_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
  cartaoId: String(cartaoId),
  cicloKey: String(cicloKey),
  parcelamentoFaturaId: parcelamentoId,
  criadoEm,
});

  const savedManualStatusRow = await upsertInvoiceManualStatus(
    mapInvoiceManualStatusAppToInsert(statusManualApp as any, session.user.id)
  );

  const savedManualStatus = mapInvoiceManualStatusRowToApp(
    savedManualStatusRow as any
  );

  setParcelamentosFatura((prev) => {
    const base = Array.isArray(prev) ? prev : [];
    const semAtual = base.filter(
      (item: any) => String(item?.id ?? "") !== String(savedInstallment.id)
    );
    return [...semAtual, savedInstallment as any];
  });

  setTransacoes((prev) => {
    const base = Array.isArray(prev) ? prev : [];
    return [...base, ...(savedTransactions as any)];
  });

  setFaturasStatusManual((prev) => {
    const base = Array.isArray(prev) ? prev : [];
    const semAtual = base.filter(
      (item: any) =>
        !(
          String(item?.cartaoId ?? "") === String(cartaoId) &&
          String(item?.cicloKey ?? "") === String(cicloKey)
        )
    );
    return [...semAtual, savedManualStatus as any];
  });

  await touchCardAndRefreshInState(cartaoId);

} catch (innerErr) {
  const txIdsCriadas = (savedTransactions ?? [])
    .map((tx: any) => String((tx as any)?.id ?? "").trim())
    .filter((id: string) => !!id && isUuid(id));

  if (txIdsCriadas.length > 0) {
    for (const txId of txIdsCriadas) {
      try {
        await deleteTransactionById(txId, session.user.id);
      } catch (rollbackTxErr) {
        console.error(
          "ERRO NO ROLLBACK DAS PARCELAS DO PARCELAMENTO:",
          rollbackTxErr
        );
      }
    }
  }

  if (savedInstallmentId && isUuid(savedInstallmentId)) {
    try {
      await deleteInvoiceInstallmentById(savedInstallmentId, session.user.id);
    } catch (rollbackInstallmentErr) {
      console.error(
        "ERRO NO ROLLBACK DO ACORDO DE PARCELAMENTO:",
        rollbackInstallmentErr
      );
    }
  }

  throw innerErr;
}
} catch (err) {
  console.error("ERRO AO REGISTRAR PARCELAMENTO:", err);
  toastCompact("Erro ao registrar parcelamento da fatura.", "error");
} finally {
  invoiceInstallmentInFlightRef.current = false;
}
};

const handleDispensarRecorrenciaEncerrada = async (recorrenciaId: string) => {
  const recurrenceIdSafe = String(recorrenciaId ?? "").trim();
  const userId = String(session?.user?.id ?? "").trim();

  if (!recurrenceIdSafe || !userId) {
    toastCompact("Não foi possível dispensar o aviso.", "error");
    return;
  }

  if (semPrazoDismissInFlightRef.current.has(recurrenceIdSafe)) {
    return;
  }

  semPrazoDismissInFlightRef.current.add(recurrenceIdSafe);

  try {
    const relacionadas = (transacoes ?? []).filter((tx: any) => {
      const recurrenceIdTx = getRecurrenceIdFromTransaction(tx);

      return (
        recurrenceIdTx === recurrenceIdSafe &&
        isSemPrazoRecurrenceTransaction(tx)
      );
    });

    if (!relacionadas.length) {
      toastCompact("Recorrência não encontrada.", "error");
      return;
    }

    const dismissedAt = new Date().toISOString();

    await Promise.all(
      relacionadas.map(async (tx: any) => {
        const txId = String((tx as any)?.id ?? "").trim();
        if (!txId) return;

        const payloadAtual = (tx as any)?.payload ?? {};

        const payloadAtualizado = mergeSemPrazoPayloadMeta(payloadAtual, {
          recurrenceStatus: "dispensada",
          recurrenceDismissedAt: dismissedAt,
          recurrenceLastActionAt: dismissedAt,
        });

        await updateTransactionById(txId, userId, {
          payload: payloadAtualizado,
        } as any);
      })
    );

    setTransacoes((prev) =>
      (prev ?? []).map((tx: any) => {
        const payload = (tx as any)?.payload ?? tx ?? {};
        const recurrenceIdTx = getRecurrenceIdFromTransaction(tx);

        if (
          recurrenceIdTx !== recurrenceIdSafe ||
          !isSemPrazoRecurrenceTransaction(tx)
        ) {
          return tx;
        }

        return {
          ...tx,
          payload: mergeSemPrazoPayloadMeta(payload, {
            recurrenceStatus: "dispensada",
            recurrenceDismissedAt: dismissedAt,
            recurrenceLastActionAt: dismissedAt,
          }),
        };
      })
    );

    toastCompact("Aviso removido.", "success");
  } catch (err) {
    console.error("ERRO AO DISPENSAR RECORRENCIA ENCERRADA:", err);
    toastCompact("Erro ao remover aviso.", "error");
  } finally {
    semPrazoDismissInFlightRef.current.delete(recurrenceIdSafe);
  }
};

const handleCancelarRenovacaoSemPrazo = async (recorrenciaId: string) => {
  const recurrenceIdSafe = String(recorrenciaId ?? "").trim();
  const userId = String(session?.user?.id ?? "").trim();

  if (!recurrenceIdSafe || !userId) {
    toastCompact("Não foi possível cancelar a renovação.", "error");
    return;
  }

  if (semPrazoCancelInFlightRef.current.has(recurrenceIdSafe)) {
    return;
  }

  semPrazoCancelInFlightRef.current.add(recurrenceIdSafe);

  try {
    const relacionadas = (transacoes ?? []).filter((tx: any) => {
      const recurrenceIdTx = getRecurrenceIdFromTransaction(tx);

      return (
        recurrenceIdTx === recurrenceIdSafe &&
        isSemPrazoRecurrenceTransaction(tx)
      );
    });

    if (!relacionadas.length) {
      toastCompact("Recorrência não encontrada.", "error");
      return;
    }

    const canceledAt = new Date().toISOString();

    await Promise.all(
      relacionadas.map(async (tx: any) => {
        const txId = String((tx as any)?.id ?? "").trim();
        if (!txId) return;

        const payloadAtual = (tx as any)?.payload ?? {};

        const payloadAtualizado = mergeSemPrazoPayloadMeta(payloadAtual, {
          recurrenceStatus: "ativa",
          recurrenceRenewalDecision: "cancelada",
          recurrenceCanceledAt: canceledAt,
          recurrenceLastActionAt: canceledAt,
        });

        await updateTransactionById(txId, userId, {
          payload: payloadAtualizado,
        } as any);
      })
    );

    setTransacoes((prev) =>
      (prev ?? []).map((tx: any) => {
        const payload = (tx as any)?.payload ?? tx ?? {};
        const recurrenceIdTx = getRecurrenceIdFromTransaction(tx);

        if (
          recurrenceIdTx !== recurrenceIdSafe ||
          !isSemPrazoRecurrenceTransaction(tx)
        ) {
          return tx;
        }

        return {
          ...tx,
          payload: mergeSemPrazoPayloadMeta(payload, {
            recurrenceStatus: "ativa",
            recurrenceRenewalDecision: "cancelada",
            recurrenceCanceledAt: canceledAt,
            recurrenceLastActionAt: canceledAt,
          }),
        };
      })
    );

    toastCompact("Renovação cancelada.", "success");
  } catch (err) {
    console.error("ERRO AO CANCELAR RENOVACAO SEM PRAZO:", err);
    toastCompact("Erro ao cancelar renovação.", "error");
  } finally {
    semPrazoCancelInFlightRef.current.delete(recurrenceIdSafe);
  }
};

const handleRenovarRecorrenciaSemPrazo = async (recorrenciaId: string) => {
  const recurrenceIdSafe = String(recorrenciaId ?? "").trim();
  const userId = String(session?.user?.id ?? "").trim();

  if (!recurrenceIdSafe || !userId) {
    toastCompact("Não foi possível renovar a recorrência.", "error");
    return;
  }

  if (semPrazoRenewInFlightRef.current.has(recurrenceIdSafe)) {
    return;
  }

  semPrazoRenewInFlightRef.current.add(recurrenceIdSafe);

  try {
    const relacionadas = (transacoes ?? []).filter((tx: any) => {
      const recurrenceIdTx = getRecurrenceIdFromTransaction(tx);

      return (
        recurrenceIdTx === recurrenceIdSafe &&
        isSemPrazoRecurrenceTransaction(tx)
      );
    });

    if (!relacionadas.length) {
      toastCompact("Recorrência não encontrada.", "error");
      return;
    }

    const ordenadas = [...relacionadas].sort((a: any, b: any) =>
      String((a as any)?.data ?? "").localeCompare(
        String((b as any)?.data ?? "")
      )
    );

    const ultima = ordenadas[ordenadas.length - 1];
    if (!ultima) {
      toastCompact("Não foi possível localizar a última ocorrência.", "error");
      return;
    }

    const ultimaData = String((ultima as any)?.data ?? "").trim();
    if (!isIsoDate(ultimaData)) {
      toastCompact("Data final da recorrência inválida.", "error");
      return;
    }

    const payloadUltima = (ultima as any)?.payload ?? {};
    const metaUltima = getSemPrazoMetaFromPayload(payloadUltima);

    const novasTransacoes: any[] = [];

    const renewalWindow = buildSemPrazoRenewalWindow({
      relatedTransactions: relacionadas,
      months: SEM_PRAZO_MESES,
    });

    const novoWindowStart = renewalWindow.windowStart;
    const novoWindowEnd = renewalWindow.windowEnd;

    if (!isIsoDate(novoWindowStart) || !isIsoDate(novoWindowEnd)) {
      toastCompact("Não foi possível calcular a nova janela.", "error");
      return;
    }

    const renewedAt = new Date().toISOString();

    renewalWindow.datesToCreate.forEach((novaData: string, index: number) => {
      const i = index + 1;

      novasTransacoes.push({
        ...ultima,
        id: newId(),
        data: novaData,
        pago: false,
        createdAt: Date.now() + i,
        criadoEm: Date.now() + i,
        recorrenciaId: recurrenceIdSafe,
        cartaoId:
          String(
            (ultima as any)?.cartaoId ??
              (ultima as any)?.payload?.cartaoId ??
              ""
          ).trim() || undefined,
        ...(String((ultima as any)?.tipo ?? "") === "cartao_credito"
          ? {
              faturaMes: getFaturaMesByCartaoId(
                novaData,
                String(
                  (ultima as any)?.cartaoId ??
                    (ultima as any)?.payload?.cartaoId ??
                    ""
                )
              ),
            }
          : {}),
        recurrenceKind: "sem_prazo",
        recurrenceWindowMonths: SEM_PRAZO_MESES,
        recurrenceOriginDate:
          metaUltima.recurrenceOriginDate ||
          String((ultima as any)?.data ?? "").trim(),
        recurrenceWindowStart: novoWindowStart,
        recurrenceWindowEnd: novoWindowEnd,
        recurrenceStatus: "ativa",
        recurrenceRenewalDecision: "pendente",
        recurrenceDismissedAt: "",
        recurrenceCanceledAt: "",
        recurrenceLastActionAt: renewedAt,
        payload: mergeSemPrazoPayloadMeta((ultima as any)?.payload ?? {}, {
          recurrenceKind: "sem_prazo",
          recurrenceWindowMonths: SEM_PRAZO_MESES,
          recurrenceOriginDate:
            metaUltima.recurrenceOriginDate ||
            String((ultima as any)?.data ?? "").trim(),
          recurrenceWindowStart: novoWindowStart,
          recurrenceWindowEnd: novoWindowEnd,
          recurrenceStatus: "ativa",
          recurrenceRenewalDecision: "pendente",
          recurrenceDismissedAt: "",
          recurrenceCanceledAt: "",
          recurrenceLastActionAt: renewedAt,
        }),
      });
    });

    if (!novasTransacoes.length) {
      toastCompact("Essa recorrência já foi renovada.", "info");
      return;
    }

const criadas = await persistTransactionsBatch(novasTransacoes);

try {
  await Promise.all(
    relacionadas.map(async (tx: any) => {
      const txId = String((tx as any)?.id ?? "").trim();
      if (!txId) return;

      const payloadAtual = (tx as any)?.payload ?? {};

      const payloadAtualizado = mergeSemPrazoPayloadMeta(payloadAtual, {
        recurrenceStatus: "ativa",
        recurrenceRenewalDecision: "pendente",
        recurrenceDismissedAt: "",
        recurrenceCanceledAt: "",
        recurrenceLastActionAt: renewedAt,
      });

      await updateTransactionById(txId, userId, {
        payload: payloadAtualizado,
      } as any);
    })
  );
} catch (updateRelacionadasErr) {
  const createdIds = (criadas ?? [])
    .map((tx: any) => String((tx as any)?.id ?? "").trim())
    .filter((id: string) => !!id && isUuid(id));

  if (createdIds.length > 0) {
    for (const txId of createdIds) {
      try {
        await deleteTransactionById(txId, userId);
      } catch (rollbackCriadasErr) {
        console.error(
          "ERRO NO ROLLBACK DAS NOVAS OCORRENCIAS DA RECORRENCIA:",
          rollbackCriadasErr
        );
      }
    }
  }

  throw updateRelacionadasErr;
}

    setTransacoes((prev) => {
      const atualizadas = (prev ?? []).map((tx: any) => {
        const payload = (tx as any)?.payload ?? tx ?? {};
        const recurrenceIdTx = getRecurrenceIdFromTransaction(tx);

        if (
          recurrenceIdTx !== recurrenceIdSafe ||
          !isSemPrazoRecurrenceTransaction(tx)
        ) {
          return tx;
        }

        return {
          ...tx,
          payload: mergeSemPrazoPayloadMeta(payload, {
            recurrenceStatus: "ativa",
            recurrenceRenewalDecision: "pendente",
            recurrenceDismissedAt: "",
            recurrenceCanceledAt: "",
            recurrenceLastActionAt: renewedAt,
          }),
        };
      });

      return [...atualizadas, ...(criadas as any[])];
    });

    toastCompact("Recorrência renovada por mais 12 meses.", "success");
  } catch (err) {
    console.error("ERRO AO RENOVAR RECORRENCIA SEM PRAZO:", err);
    toastCompact("Erro ao renovar recorrência.", "error");
  } finally {
    semPrazoRenewInFlightRef.current.delete(recurrenceIdSafe);
  }
};

const isUuid = (value: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    String(value || "").trim()
  );
const handleRemoverPagamentoFatura = async (pagamentoId: string) => {
  if (invoicePaymentRemovalInFlightRef.current) {
    return;
  }

  const alvo = (pagamentosFatura ?? []).find(
    (p: any) => String(p?.id ?? "") === String(pagamentoId)
  );

  if (!alvo) return;

  const userId = session?.user?.id;
  if (!userId) {
    toastCompact("Sessão inválida para remover pagamento.", "error");
    return;
  }

  invoicePaymentRemovalInFlightRef.current = true;

  try {
    await deleteInvoicePaymentById(String(alvo.id), userId);

    if (alvo.transacaoId && isUuid(String(alvo.transacaoId))) {
      await deleteTransactionById(String(alvo.transacaoId), userId);
    }

    const alvoCartaoId = String((alvo as any)?.cartaoId ?? "").trim();
    const alvoCicloKey = String((alvo as any)?.cicloKey ?? "").trim();
    const statusManualPagoDoCiclo = (faturasStatusManual ?? []).some(
      (item: any) =>
        String(item?.cartaoId ?? "").trim() === alvoCartaoId &&
        String(item?.cicloKey ?? "").trim() === alvoCicloKey &&
        String(item?.statusManual ?? "").trim().toLowerCase() === "paga"
    );

    if (alvoCartaoId && alvoCicloKey && statusManualPagoDoCiclo) {
      await deleteInvoiceManualStatusByCycle(alvoCartaoId, alvoCicloKey, userId);
    }

setPagamentosFatura((prev) =>
  (prev ?? []).filter((p: any) => String(p?.id ?? "") !== String(pagamentoId))
);

if (alvoCartaoId && alvoCicloKey && statusManualPagoDoCiclo) {
  setFaturasStatusManual((prev: any[]) =>
    (Array.isArray(prev) ? prev : []).filter(
      (item: any) =>
        !(
          String(item?.cartaoId ?? "").trim() === alvoCartaoId &&
          String(item?.cicloKey ?? "").trim() === alvoCicloKey &&
          String(item?.statusManual ?? "").trim().toLowerCase() === "paga"
        )
    )
  );
}

if (alvo.transacaoId) {
  setTransacoes((prev) =>
    (prev ?? []).filter(
      (t: any) => String(t?.id ?? "") !== String(alvo.transacaoId)
    )
  );
}

if (alvoCartaoId || alvo.cartaoId) {
  await touchCardAndRefreshInState(alvoCartaoId || alvo.cartaoId);
}

toastCompact("Pagamento removido.", "success");

  } catch (err) {
    console.error("ERRO AO REMOVER PAGAMENTO DE FATURA:", err);
    toastCompact("Erro ao remover pagamento da fatura.", "error");
  } finally {
    invoicePaymentRemovalInFlightRef.current = false;
  }
};

const handleCancelarParcelamentoFatura = async ({
  cartaoId,
  cicloKey,
  parcelamentoFaturaId,
}: {
  cartaoId: string;
  cicloKey: string;
  parcelamentoFaturaId: string;
}) => {
  if (invoiceInstallmentInFlightRef.current) {
    return;
  }

  invoiceInstallmentInFlightRef.current = true;

  const parcelamentoId = String(parcelamentoFaturaId ?? "").trim();
  const cartaoIdSafe = String(cartaoId ?? "").trim();
  const cicloKeySafe = String(cicloKey ?? "").trim();

  if (!parcelamentoId) {
    invoiceInstallmentInFlightRef.current = false;
    return;
  }

  try {
    const userId = session?.user?.id;
if (!userId) return;

await updateInvoiceInstallmentStatusById(parcelamentoId, userId, "cancelado");

    const acordo = (parcelamentosFatura ?? []).find(
      (p: any) => String(p?.id ?? "").trim() === parcelamentoId
    );

const transacoesRelacionadas = (transacoes ?? []).filter((t: any) => {
  const txParcelamentoId = String(
    (t as any)?.parcelamentoFaturaId ??
      (t as any)?.payload?.parcelamentoFaturaId ??
      ""
  ).trim();

  const origemLancamentoTx = String(
    (t as any)?.origemLancamento ??
      (t as any)?.payload?.origemLancamento ??
      ""
  ).trim();

  const descricaoTx = String((t as any)?.descricao ?? "").trim().toLowerCase();
  const categoriaTx = String(
    typeof (t as any)?.categoria === "string"
      ? (t as any)?.categoria
      : (t as any)?.categoria?.nome ??
        (t as any)?.categoria?.label ??
        (t as any)?.categoria?.value ??
        ""
  )
    .trim()
    .toLowerCase();

  const cartaoTxId = String(
    (t as any)?.cartaoId ??
      (t as any)?.payload?.cartaoId ??
      (t as any)?.qualCartao ??
      (t as any)?.payload?.qualCartao ??
      ""
  ).trim();

  const cicloTx = String(
    (t as any)?.faturaOrigemCicloKey ??
      (t as any)?.payload?.faturaOrigemCicloKey ??
      ""
  ).trim();

  const batePorId = txParcelamentoId === parcelamentoId;

  const batePorAssinaturaDeParcela =
    origemLancamentoTx === "parcelamento_fatura" ||
    descricaoTx.startsWith("parcelamento de fatura") ||
    categoriaTx === "parcelamento de fatura";

  const batePorMesmoCartaoECiclo =
    (!cartaoIdSafe || cartaoTxId === cartaoIdSafe) &&
    (!cicloKeySafe || cicloTx === cicloKeySafe);

  return batePorId || (batePorAssinaturaDeParcela && batePorMesmoCartaoECiclo);
});

    const cartaoIdFinal = String(
      cartaoIdSafe ||
        (acordo as any)?.cartaoId ||
        (transacoesRelacionadas[0] as any)?.cartaoId ||
        (transacoesRelacionadas[0] as any)?.payload?.cartaoId ||
        ""
    ).trim();

    const cicloKeyFinal = String(
      cicloKeySafe ||
        (acordo as any)?.cicloKeyOrigem ||
        (transacoesRelacionadas[0] as any)?.faturaOrigemCicloKey ||
        (transacoesRelacionadas[0] as any)?.payload?.faturaOrigemCicloKey ||
        ""
    ).trim();

    if (cartaoIdFinal && cicloKeyFinal) {
      const userId = session?.user?.id;
if (!userId) return;

await deleteInvoiceManualStatusByCycle(cartaoIdFinal, cicloKeyFinal, userId);
    }

    const transacoesUuid = transacoesRelacionadas.filter((t: any) =>
      isUuid(String((t as any)?.id ?? "").trim())
    );

    if (transacoesUuid.length > 0) {
await Promise.all(
  transacoesUuid.map((t: any) => {
    const userId = session?.user?.id;
    if (!userId) return Promise.resolve();

    return deleteTransactionById(String((t as any).id), userId);
  })
);
    }

    setParcelamentosFatura((prev: any[]) =>
      (Array.isArray(prev) ? prev : []).filter(
        (item: any) => String(item?.id ?? "").trim() !== parcelamentoId
      )
    );

    setFaturasStatusManual((prev: any[]) =>
      (Array.isArray(prev) ? prev : []).filter((item: any) => {
        const itemParcelamentoId = String(
          item?.parcelamentoFaturaId ?? ""
        ).trim();

        const itemCartaoId = String(item?.cartaoId ?? "").trim();
        const itemCicloKey = String(item?.cicloKey ?? "").trim();

        if (itemParcelamentoId && itemParcelamentoId === parcelamentoId) {
          return false;
        }

        return !(
          cartaoIdFinal &&
          cicloKeyFinal &&
          itemCartaoId === cartaoIdFinal &&
          itemCicloKey === cicloKeyFinal
        );
      })
    );

    setTransacoes((prev: any[]) =>
  (Array.isArray(prev) ? prev : []).filter((t: any) => {
    const txParcelamentoId = String(
      (t as any)?.parcelamentoFaturaId ??
        (t as any)?.payload?.parcelamentoFaturaId ??
        ""
    ).trim();

    const origemLancamentoTx = String(
      (t as any)?.origemLancamento ??
        (t as any)?.payload?.origemLancamento ??
        ""
    ).trim();

    const descricaoTx = String((t as any)?.descricao ?? "").trim().toLowerCase();
    const categoriaTx = String(
      typeof (t as any)?.categoria === "string"
        ? (t as any)?.categoria
        : (t as any)?.categoria?.nome ??
          (t as any)?.categoria?.label ??
          (t as any)?.categoria?.value ??
          ""
    )
      .trim()
      .toLowerCase();

    const cartaoTxId = String(
      (t as any)?.cartaoId ??
        (t as any)?.payload?.cartaoId ??
        (t as any)?.qualCartao ??
        (t as any)?.payload?.qualCartao ??
        ""
    ).trim();

    const cicloTx = String(
      (t as any)?.faturaOrigemCicloKey ??
        (t as any)?.payload?.faturaOrigemCicloKey ??
        ""
    ).trim();

    const batePorId = txParcelamentoId === parcelamentoId;

    const batePorAssinaturaDeParcela =
      origemLancamentoTx === "parcelamento_fatura" ||
      descricaoTx.startsWith("parcelamento de fatura") ||
      categoriaTx === "parcelamento de fatura";

    const batePorMesmoCartaoECiclo =
      (!cartaoIdFinal || cartaoTxId === cartaoIdFinal) &&
      (!cicloKeyFinal || cicloTx === cicloKeyFinal);

    return !(batePorId || (batePorAssinaturaDeParcela && batePorMesmoCartaoECiclo));
  })
);

if (cartaoIdFinal) {
  await touchCardAndRefreshInState(cartaoIdFinal);
}

    toastCompact("Parcelamento cancelado.", "success");
} catch (err) {
  console.error("ERRO AO CANCELAR PARCELAMENTO DE FATURA:", err);
  toastCompact("Erro ao cancelar parcelamento da fatura.", "error");
} finally {
  invoiceInstallmentInFlightRef.current = false;
}
};

  // --- Perfis ---

const [profiles, setProfiles] = useState<Profile[]>([]);
const [favoriteAccountId, setFavoriteAccountId] = useState<string | null>(null);

const [hiddenAccountIds, setHiddenAccountIds] = useState<string[]>([]);

const [accountOrderIds, setAccountOrderIds] = useState<string[]>([]);


const LABEL_TODAS_CONTAS = "Todas as Contas";

const bancosOptions = useMemo(() => {
  return [LABEL_TODAS_CONTAS, ...profiles.map((p) => p.name)];
}, [profiles]);


const cartoesDisponiveis = useMemo(() => {
  return getCartoesDisponiveis(profiles);
}, [profiles]);



// ===== Modal "Adicionar Conta" =====
const TIPOS_CONTA = [
  "Conta Corrente",
  "Conta Poupança",
  "Conta Salário",
  "Conta Pagamento",
  "Conta Digital",
  "Conta Investimento",
  "Conta Conjunta",
];

const [isAddAccountOpen, setIsAddAccountOpen] = useState(false);
const [accTab, setAccTab] = useState<"novo" | "gerenciar">("novo");
const [isSavingAccount, setIsSavingAccount] = useState(false);

const [accPerfilConta, setAccPerfilConta] = useState<"PF" | "PJ">("PF");
const [accTipoConta, setAccTipoConta] = useState<string>(TIPOS_CONTA[0]);

const [accBanco, setAccBanco] = useState("");
const [accNumeroConta, setAccNumeroConta] = useState("");
const [accNumeroAgencia, setAccNumeroAgencia] = useState("");

const [accPossuiCC, setAccPossuiCC] = useState<boolean>(false);
const [accLimiteCC, setAccLimiteCC] = useState("");
const [accFechamentoCC, setAccFechamentoCC] = useState<number>(1);
const [accVencimentoCC, setAccVencimentoCC] = useState<number>(10);
const [accSaldoInicial, setAccSaldoInicial] = useState("");
const [modoCentro, setModoCentro] = useState<"normal" | "credito">("normal");
const hojeStr = getHojeLocal();

const [displayName, setDisplayName] = useState("");
const [confirmedDisplayName, setConfirmedDisplayName] = useState("");
const [isEditingDisplayName, setIsEditingDisplayName] = useState(true);

const openEditNameModal = () => {
  const nomeAtual = String(
    confirmedDisplayName ||
      displayName ||
      session?.user?.user_metadata?.display_name ||
      ""
  ).trim();

  setEditDisplayNameInput(nomeAtual);
  setIsEditNameModalOpen(true);
};

const [isEditNameModalOpen, setIsEditNameModalOpen] = useState(false);
const [editDisplayNameInput, setEditDisplayNameInput] = useState("");
const [isSavingDisplayName, setIsSavingDisplayName] = useState(false);

const handleSaveEditedDisplayName = async () => {
  const nome = String(editDisplayNameInput ?? "").trim();

  if (!nome) {
    toastCompact("Digite um nome válido.", "info");
    return;
  }

  try {
    setIsSavingDisplayName(true);

    const { error } = await supabase.auth.updateUser({
      data: { display_name: nome },
    });

    if (error) {
      toastCompact("Erro ao salvar nome.", "error");
      return;
    }

    setDisplayName(nome);
    setConfirmedDisplayName(nome);
    setIsEditingDisplayName(false);
    setIsEditNameModalOpen(false);
  } catch (err) {
    console.error("ERRO AO EDITAR NOME:", err);
    toastCompact("Erro ao salvar nome.", "error");
  } finally {
    setIsSavingDisplayName(false);
  }
};

useEffect(() => {
  const nomeDoUsuario = String(
    session?.user?.user_metadata?.display_name ?? ""
  ).trim();

  if (!nomeDoUsuario) {
    setDisplayName("");
    setConfirmedDisplayName("");
    setIsEditingDisplayName(true);

    try {
      localStorage.removeItem(STORAGE_KEYS.DISPLAY_NAME);
    } catch {}

    return;
  }

  setDisplayName(nomeDoUsuario);
  setConfirmedDisplayName(nomeDoUsuario);
  setIsEditingDisplayName(false);

  try {
    localStorage.setItem(STORAGE_KEYS.DISPLAY_NAME, nomeDoUsuario);
  } catch {}
}, [session]);

const greetingName = String(
  confirmedDisplayName ||
    displayName ||
    session?.user?.user_metadata?.display_name ||
    ""
).trim();

const resetAddAccountForm = () => {
  setAccPerfilConta("PF");
  setAccTipoConta(TIPOS_CONTA[0]);
  setAccBanco("");
  setAccNumeroConta("");
  setAccNumeroAgencia("");
  setAccPossuiCC(false);
  setAccLimiteCC("");
  setAccFechamentoCC(1);
  setAccVencimentoCC(10);
  setAccSaldoInicial("");
};

const openAddAccountModal = () => {
  if (profiles.length >= 15) {
    toastCompact("Você atingiu o limite de 15 contas cadastradas.", "info");
    return;
  }

  setEditingProfileId(null);
  resetAddAccountForm();
  setAccTab("novo");
  setIsAddAccountOpen(false);

  requestAnimationFrame(() => {
    setIsAddAccountOpen(true);
    setShowProfileMenu(false); // fecha o menu de contas
  });
};

const openManageAccountsModal = () => {
  setEditingProfileId(null);
  resetAddAccountForm();
  setAccTab("gerenciar");
  setIsAddAccountOpen(true);
  setShowProfileMenu(false);
};

  const formatBRLFromAnyInput = (raw: string) => {
  const digits = String(raw || "").replace(/\D/g, ""); // só números
  const cents = Number(digits || "0");
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
};

const handleOpenEditAccount = (id: string) => {
  openEditAccountModal(id);
};

const handleToggleFavoriteAccount = async (accountId: string) => {
  const userId = String(session?.user?.id ?? "").trim();
  const contaId = String(accountId ?? "").trim();

  if (!userId || !contaId) {
    toastCompact("Sessão inválida para favoritar conta.", "error");
    return;
  }

  const nextFavoriteId =
    String(favoriteAccountId ?? "").trim() === contaId ? null : contaId;

try {
  await setUserFavoriteAccount(userId, nextFavoriteId);
  setFavoriteAccountId(nextFavoriteId);

  if (nextFavoriteId) {
    setFiltroConta(nextFavoriteId);
    toastCompact("Conta favoritada.", "success");
  } else {
    setFiltroConta("todas");
    toastCompact("Conta desfavoritada.", "success");
  }

} catch (err) {
    console.error("ERRO AO FAVORITAR CONTA:", err);
    toastCompact("Erro ao salvar conta favorita.", "error");
  }
};

const handleConfirmAddAccount = async () => {
  if (isSavingAccount) return;
 const banco = accBanco.trim();
  const numeroConta = accNumeroConta.trim();
  const numeroAgencia = accNumeroAgencia.trim();
if (!editingProfileId && profiles.length >= 10) {
  toastCompact("Você atingiu o limite de 10 contas cadastradas.", "info");
  return;
}
  const initialBalanceCents =
  Number(String(accSaldoInicial || "").replace(/\D/g, "")) || 0;

// obrigatório só o banco
if (!banco) {
  toastCompact("Preencha o Banco.", "info");
  return;
}


  // não pode duplicar nome de conta (mas ao editar ignora a própria)
  const existe = profiles.some((p) => {
  if (p.id === editingProfileId) return false;

  const mesmoBanco = (p.banco || p.name || "").trim().toLowerCase() === banco.trim().toLowerCase();

  const mesmoPerfilPF_PJ =
    String(p.tipoConta || "").trim().toUpperCase() === String(accTipoConta || "").trim().toUpperCase();

  const mesmoTipoConta =
    String(p.perfilConta || "").trim().toUpperCase() === String(accPerfilConta || "").trim().toUpperCase();

  // Se número/agência existirem, usa como “desempate”
  const mesmoNumero = String(p.numeroConta || "").trim() === String(numeroConta || "").trim();
  const mesmaAg = String(p.numeroAgencia || "").trim() === String(numeroAgencia || "").trim();

  // duplicado só se banco + PF/PJ + tipoConta baterem,
  // e (se o usuário preencheu numero/agencia) também baterem
  const userInformouNumeroOuAg = !!(numeroConta || numeroAgencia);

  if (!mesmoBanco || !mesmoPerfilPF_PJ || !mesmoTipoConta) return false;

  if (!userInformouNumeroOuAg) return true; // sem numero/ag, não deixa duplicar exatamente esse “combo”
  return mesmoNumero && mesmaAg;
});

if (existe) {
  toastCompact("Já existe uma conta igual (banco/perfil/tipo).", "info");
  return;
}
  
  // ====== EDITANDO ======
if (editingProfileId) {
  const userId = session?.user?.id;
  if (!userId) {
    toastCompact("Sessão inválida para editar conta.", "error");
    return;
  }

  setIsSavingAccount(true);

  try {
    const updatedRow = await updateAccountById(editingProfileId, userId, {
      banco: accBanco.trim() || "Conta",
      name: accBanco.trim() || "Conta",
      numero_conta: accNumeroConta.trim(),
      numero_agencia: accNumeroAgencia.trim(),
      perfil_conta: accPerfilConta,
      tipo_conta: accTipoConta,
      initial_balance_cents: initialBalanceCents,
    });

    const updated = mapAccountRowToProfile(updatedRow) as Profile;

    setProfiles((prev) =>
      prev.map((p) => (p.id === editingProfileId ? updated : p))
    );
    setActiveProfileId(editingProfileId);
    setIsAddAccountOpen(false);
    setEditingProfileId(null);
    toastCompact("Conta atualizada.", "success");
  } catch (err) {
    console.error("ERRO AO ATUALIZAR CONTA NO SUPABASE:", err);
    toastCompact("Erro ao atualizar conta no banco.", "error");
  } finally {
    setIsSavingAccount(false);
  }

  return;
}

 // ===== NOVO CADASTRO =====
if (!session?.user?.id) {
  toastCompact("Sessão inválida para salvar conta.", "error");
  return;
}

setIsSavingAccount(true);
try {
  const isOnboardingPrimeiraConta =
    !editingProfileId &&
    (profiles ?? []).length === 0 &&
    String(confirmedDisplayName ?? "").trim().length > 0;

  if (isOnboardingPrimeiraConta) {
    try {
      await setOnboardingWhatsappStatus(session.user.id, "pending");
      setOnboardingWhatsappStatusState("pending");
    } catch (pendingErr) {
      console.error("ERRO AO PREPARAR ETAPA DE WHATSAPP:", pendingErr);
      toastCompact(
        "Não foi possível preparar a etapa de WhatsApp. Tente novamente.",
        "error"
      );
      return;
    }
  }

  const novo = await createAccountAndReturnProfile({
    user_id: session.user.id,
    banco,
    name: banco,
    numero_conta: numeroConta,
    numero_agencia: numeroAgencia,
    perfil_conta: accPerfilConta,
    tipo_conta: accTipoConta,
    initial_balance_cents: initialBalanceCents,
  });

  setProfiles((prev) => [...prev, novo as any]);
  setIsAddAccountOpen(false);
  if (isOnboardingPrimeiraConta) {
    setOnboardingView("panel");
  }
  toastCompact("Conta adicionada.", "success");
} catch (err) {
  console.error("ERRO AO CRIAR CONTA NO SUPABASE:", err);
  toastCompact("Erro ao salvar conta no banco.", "error");
} finally {
  setIsSavingAccount(false);
}
};

const handleDeleteAccount = async (idOrName: string) => {
  if (!idOrName) return;

  if ((profiles || []).length <= 1) {
    toastCompact(
      "Você precisa ter pelo menos 1 conta cadastrada. Crie outra conta antes de excluir esta.",
      "error"
    );
    return;
  }

  const conta = profiles.find(
    (p) => p.id === idOrName || p.name === idOrName || p.banco === idOrName
  );
  if (!conta) return;

  const contaId = String(conta.id ?? "").trim();
  if (!contaId) return;

  const temTransacoesRelacionadas = (transacoes ?? []).some((t: any) => {
    const idsRelacionados = [
      t?.profileId,
      t?.contaId,
      t?.contaOrigemId,
      t?.contaDestinoId,
      t?.transferFromId,
      t?.transferToId,
      t?.qualConta,
      t?.conta?.id,
      t?.profile?.id,
    ]
      .map((v) => String(v ?? "").trim())
      .filter(Boolean);

    return idsRelacionados.includes(contaId);
  });

  const temPagamentosRelacionados = (pagamentosFatura ?? []).some((p: any) => {
    const idsRelacionados = [p?.contaId, p?.contaPagamentoId, p?.profileId]
      .map((v) => String(v ?? "").trim())
      .filter(Boolean);

    return idsRelacionados.includes(contaId);
  });

  const temStatusRelacionados = (faturasStatusManual ?? []).some((item: any) => {
    const idsRelacionados = [item?.contaId, item?.contaPagamentoId, item?.profileId]
      .map((v) => String(v ?? "").trim())
      .filter(Boolean);

    return idsRelacionados.includes(contaId);
  });

  const temParcelamentosRelacionados = (parcelamentosFatura ?? []).some((item: any) => {
    const idsRelacionados = [item?.contaId, item?.contaPagamentoId, item?.profileId]
      .map((v) => String(v ?? "").trim())
      .filter(Boolean);

    return idsRelacionados.includes(contaId);
  });

  if (
    temTransacoesRelacionadas ||
    temPagamentosRelacionados ||
    temStatusRelacionados ||
    temParcelamentosRelacionados
  ) {
    toastCompact(
      "Esta conta possui vínculos financeiros e não pode ser excluída. Remova os vínculos relacionados primeiro.",
      "error"
    );
    return;
  }

try {
  const userId = session?.user?.id;
  if (!userId) return;

  if (String(favoriteAccountId ?? "").trim() === contaId) {
    await setUserFavoriteAccount(userId, null);
    setFavoriteAccountId(null);
  }

  await deleteAccountById(contaId, userId);
} catch (err: any) {
  console.error("ERRO AO EXCLUIR CONTA NO SUPABASE:", err);

  const errorText = String(
    err?.message ?? err?.details ?? err?.hint ?? ""
  ).toLowerCase();

  const isImportHistoryFk =
    err?.code === "23503" &&
    (
      errorText.includes("statement_import_batches") ||
      errorText.includes("statement_import_entries") ||
      errorText.includes("target_account_id")
    );

  if (isImportHistoryFk) {
    try {
      const userId = String(session?.user?.id ?? "").trim();
      if (!userId) {
        toastCompact("Sessão inválida para excluir conta.", "error");
        return;
      }

      await clearAccountImportHistory(contaId, userId);
      await deleteAccountById(contaId, userId);
    } catch (cleanupErr) {
      console.error(
        "ERRO AO LIMPAR HISTÓRICO DE IMPORTAÇÃO DA CONTA:",
        cleanupErr
      );
      toastCompact(
        "Não foi possível limpar o histórico de importação desta conta para concluir a exclusão.",
        "error"
      );
      return;
    }
  } else {
    toastCompact("Erro ao excluir conta no banco.", "error");
    return;
  }
}

setAccountsWithImportHistory((prev) => {
  const next = new Set(prev);
  next.delete(contaId);
  return next;
});

  setProfiles((prev) => {
    const next = prev.filter((p) => String(p?.id ?? "").trim() !== contaId);

    if (String(activeProfileId ?? "").trim() === contaId) {
      setActiveProfileId(next[0]?.id ?? "");
    }

    return next;
  });

  if (String(filtroConta ?? "").trim() === contaId) {
    setFiltroConta("todas");
  }

  if (editingTransaction) {
    const idsEditing = [
      (editingTransaction as any)?.profileId,
      (editingTransaction as any)?.contaId,
      (editingTransaction as any)?.contaOrigemId,
      (editingTransaction as any)?.contaDestinoId,
      (editingTransaction as any)?.transferFromId,
      (editingTransaction as any)?.transferToId,
      (editingTransaction as any)?.qualConta,
      (editingTransaction as any)?.conta?.id,
      (editingTransaction as any)?.profile?.id,
    ]
      .map((v) => String(v ?? "").trim())
      .filter(Boolean);

    if (idsEditing.includes(contaId)) {
      setEditingTransaction(null);
    }
  }

  toastCompact("Conta excluída.", "success");
};

const confirmDeleteAccount = (id: string) => {
  const conta = profiles.find((p) => p.id === id);
  const nome = conta?.banco || conta?.name || "esta conta";

  setConfirmState({
    title: "Excluir conta?",
    message:
      `Deseja excluir ${nome}? ` +
      `Se houver transações ou vínculos financeiros relacionados, a exclusão será bloqueada.`,
    confirmText: "Excluir",
    cancelText: "Cancelar",
    onConfirm: () => handleDeleteAccount(id),
    onCancel: () => {},
  });
};

const openEditAccountModal = (profileId: string) => {
  const conta = profiles.find((p) => p.id === profileId);
  if (!conta) return;

  setEditingProfileId(profileId);

  setAccPerfilConta(conta.perfilConta ?? "PF");
  setAccTipoConta(conta.tipoConta ?? TIPOS_CONTA[0]);

  setAccBanco(conta.banco ?? conta.name ?? "");
  setAccNumeroConta(conta.numeroConta ?? "");
  setAccNumeroAgencia(conta.numeroAgencia ?? "");

  setAccSaldoInicial(formatBRLFromAnyInput(String(conta.initialBalanceCents ?? 0)));

  // conta não possui mais vínculo cadastral com cartão
  setAccPossuiCC(false);
  setAccLimiteCC("");
  setAccFechamentoCC(1);
  setAccVencimentoCC(10);

  setAccTab("novo");
  setIsAddAccountOpen(true);
  setShowProfileMenu(false);
};

const [editingProfileId, setEditingProfileId] = useState<string | null>(null);


  // --- Dados ---

  const [categorias, setCategorias] = useState<Categories>(CATEGORIAS_PADRAO);
  const [metodosPagamento, setMetodosPagamento] = useState<PaymentMethods>({ credito: [], debito: [] });
  const transactions = transacoes;
  const setTransactions = setTransacoes;

  const [settingsOpen, setSettingsOpen] = useState(false);

  const [isClearing, setIsClearing] = useState(false);
  const isClearingRef = useRef(false);
  const isDataLoadedRef = useRef(false);
  const [accountPickerOpen, setAccountPickerOpen] = useState<"origem" | "destino" | null>(null);

  // --- Tema ---
const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.THEME);
    if (saved === "dark") return true;
    if (saved === "light") return false;
    return false; // default claro
  } catch {
    return false;
  }
});

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add("dark");
      localStorage.setItem(STORAGE_KEYS.THEME, "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem(STORAGE_KEYS.THEME, "light");
    }
  }, [isDarkMode]);

  // --- Modais ---
  const [showModalMetodo, setShowModalMetodo] = useState(false);
  const [showModalCategoria, setShowModalCategoria] = useState(false);
  const [modalCategoriaTargetTipo, setModalCategoriaTargetTipo] = useState<"despesa" | "receita" | null>(null);

const [showProfileMenu, setShowProfileMenu] = useState(false);

  const [compact, setCompact] = useState(true);

  // --- Edit/Delete ---
  const [deletingTransaction, setDeletingTransaction] = useState<Transaction | null>(null);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [isSavingEditingTransaction, setIsSavingEditingTransaction] = useState(false);
  const editValueInputRef = useRef("");
  const editDescInputRef = useRef("");
  const [applyToAllRelated, setApplyToAllRelated] = useState(false);

  const [editDataInput, setEditDataInput] = useState<string>("");
  const [editCategoriaInput, setEditCategoriaInput] = useState<string>("");
  const [editCategoriaSaidaInput, setEditCategoriaSaidaInput] = useState("");
  const [editCategoriaEntradaInput, setEditCategoriaEntradaInput] = useState("");
  const [editTagInput, setEditTagInput] = useState("");
  // --- Inputs Modais ---
  const [inputNovaCat, setInputNovaCat] = useState("");
  const [inputNovoCartao, setInputNovoCartao] = useState("");

  // --- Filtros ---
  const [filtroMesTransacoes, setFiltroMesTransacoes] = useState(getHojeLocal().substring(0, 7));
  const [filtroMesAnalise, setFiltroMesAnalise] = useState(getHojeLocal().substring(0, 7));
const [analisePerfilView, setAnalisePerfilView] = useState<"geral" | "pf" | "pj">("pf");
  const [analiseFonteView, setAnaliseFonteView] = useState<"geral" | "cartoes">("geral");
  const [projecaoPerfilView, setProjecaoPerfilView] = useState<"geral" | "pf" | "pj">("geral");
const [filtroLancamento, setFiltroLancamento] = useState<
  "despesa" | "receita" | "todos" | "transferencia"
>("despesa");
  const [filtroCategoria, setFiltroCategoria] = useState("");
  const [filtroMetodo, setFiltroMetodo] = useState("");
  const [filtroTipoGasto, setFiltroTipoGasto] = useState("");
const [filtroConta, setFiltroConta] = useState<string>("todas");

useEffect(() => {
  if (!accountsLoaded) return;

  const filtroAtual = normalizeFiltroContaValue(filtroConta);
  const favoriteId = String(favoriteAccountId ?? "").trim();

  const contaAtualExiste =
    filtroAtual === "todas"
      ? true
      : (profiles ?? []).some(
          (p: any) => String(p?.id ?? "").trim() === filtroAtual
        );

  if (!contaAtualExiste) {
    if (favoriteId) {
      const favoritaExiste = (profiles ?? []).some(
        (p: any) => String(p?.id ?? "").trim() === favoriteId
      );

      if (favoritaExiste) {
        setFiltroConta(favoriteId);
      } else {
        setFavoriteAccountId(null);
        setFiltroConta("todas");
      }
    } else {
      setFiltroConta("todas");
    }

    filtroContaBootstrapRef.current = true;
    return;
  }

  if (filtroContaBootstrapRef.current) {
    return;
  }

  filtroContaBootstrapRef.current = true;

  if (filtroAtual !== "todas") {
    return;
  }

  if (!favoriteId) {
    setFiltroConta("todas");
    return;
  }

  const favoritaExiste = (profiles ?? []).some(
    (p: any) => String(p?.id ?? "").trim() === favoriteId
  );

  if (favoritaExiste) {
    setFiltroConta(favoriteId);
  } else {
    setFavoriteAccountId(null);
    setFiltroConta("todas");
  }
}, [favoriteAccountId, profiles, accountsLoaded, filtroConta]);

const handleToggleHiddenAccount = async (accountId: string) => {
  const userId = String(session?.user?.id ?? "").trim();
  const id = String(accountId ?? "").trim();

  if (!userId || !id) return;

  const favoriteId = String(favoriteAccountId ?? "").trim();
  if (favoriteId) return;

  const nextHiddenIds = hiddenAccountIds.includes(id)
    ? hiddenAccountIds.filter((item) => String(item ?? "").trim() !== id)
    : [...hiddenAccountIds, id];

  try {
    await setUserHiddenAccounts(userId, nextHiddenIds);
    setHiddenAccountIds(nextHiddenIds);
  } catch (err) {
    console.error("ERRO AO ATUALIZAR CONTAS OCULTAS:", err);
    toastCompact("Não foi possível atualizar as contas ocultas.", "error");
  }
};

const shouldShowAccountEyes =
  normalizeFiltroContaValue(filtroConta) === "todas" &&
  !String(favoriteAccountId ?? "").trim();

const hiddenAccountIdsSet = useMemo(
  () =>
    new Set(
      (hiddenAccountIds ?? [])
        .map((id) => String(id ?? "").trim())
        .filter(Boolean)
    ),
  [hiddenAccountIds]
);

const [transacoesCardsPerfilView, setTransacoesCardsPerfilView] = useState<"geral" | "PF" | "PJ">("geral");
const [resumoPerfilView, setResumoPerfilView] = useState<"geral" | "PF" | "PJ">("geral");
const resumoPerfilRef = useRef<HTMLDivElement | null>(null);
const filtroContaBootstrapRef = useRef(false);

useEffect(() => {
  const isGeralConta =
    !filtroConta || String(filtroConta).trim().toLowerCase() === "todas";

  if (!isGeralConta && transacoesCardsPerfilView !== "geral") {
    setTransacoesCardsPerfilView("geral");
  }
}, [filtroConta, transacoesCardsPerfilView]);

useEffect(() => {
  const handleClickOutsideResumo = (event: MouseEvent) => {
    if (resumoPerfilView === "geral") return;

    const target = event.target as Node | null;
    if (!target) return;

    if (resumoPerfilRef.current && !resumoPerfilRef.current.contains(target)) {
      setResumoPerfilView("geral");
    }
  };

  document.addEventListener("mousedown", handleClickOutsideResumo);

  return () => {
    document.removeEventListener("mousedown", handleClickOutsideResumo);
  };
}, [resumoPerfilView]);

  // --- Form ---
  const [formTipo, setFormTipo] = useState<TransactionType>("despesa");
  const [formDesc, setFormDesc] = useState("");
  const [formValor, setFormValor] = useState("");
  const [formData, setFormData] = useState(getHojeLocal());
  const [formCat, setFormCat] = useState("");
  const [formCatTransferenciaOrigem, setFormCatTransferenciaOrigem] = useState("");
  const [formCatTransferenciaDestino, setFormCatTransferenciaDestino] = useState("");
  const [formTagCC, setFormTagCC] = useState("");
  const [formTipoGasto, setFormTipoGasto] = useState<SpendingType | "">("");
  const [formMetodo, setFormMetodo] = useState<PaymentMethod | "">("");
  const [formQualCartao, setFormQualCartao] = useState("");
  const [formParcelas, setFormParcelas] = useState(2);
  const [formPago, setFormPago] = useState(false);
  const [formContaOrigem, setFormContaOrigem] = useState("");
  const [formContaDestino, setFormContaDestino] = useState("");
  const [formBancoId, setFormBancoId] = useState<string>("");

const [creditCards, setCreditCards] = useState<CreditCard[]>([]);

const getImportProfileBadge = (value: any) => {
  const perfil = String(value ?? "").trim().toLowerCase();
  return perfil === "pj" ? "PJ" : "PF";
};

const statementImportAccountOptions = useMemo(
  () =>
    (profiles ?? []).map((profile: any) => {
      const nomeConta = String(profile?.name ?? profile?.banco ?? "Conta").trim();
      const perfilConta = getImportProfileBadge(
        profile?.perfilConta ?? profile?.perfil ?? profile?.profileType ?? profile?.tipo ?? "pf"
      );

      return {
        value: String(profile?.id ?? "").trim(),
        label: `${nomeConta} • ${perfilConta}`,
      };
    }),
  [profiles]
);

const statementImportCreditCardOptions = useMemo(
  () =>
    (creditCards ?? [])
      .filter((card: any) => card?.is_active !== false)
      .map((card: any) => {
        const nomeCartao = String(
          card?.emissor ??
            card?.bankText ??
            card?.categoria ??
            card?.brand ??
            "Cartão"
        ).trim();

        const perfilCartao = getImportProfileBadge(
          card?.perfil ?? card?.brand ?? card?.profileType ?? "pf"
        );

        return {
          value: String(card?.id ?? "").trim(),
          label: `${nomeCartao} • ${perfilCartao}`,
        };
      }),
  [creditCards]
);

const activeCreditCards = useMemo(
  () => (creditCards ?? []).filter((c: any) => c?.is_active !== false),
  [creditCards]
);

const inactiveCreditCards = useMemo(
  () => (creditCards ?? []).filter((c: any) => c?.is_active === false),
  [creditCards]
);

const activeCreditCardsCount = activeCreditCards.length;


const getFaturaMesByCartaoId = (dataIso: string, cartaoId: string) => {
  const cartao = (creditCards ?? []).find(
    (c: any) => String(c?.id ?? "").trim() === String(cartaoId ?? "").trim()
  );

  return getCardCycleMonthFromDate(
    dataIso,
    Number((cartao as any)?.diaFechamento ?? 1),
    Number((cartao as any)?.diaVencimento ?? 1)
  );
};

const buildInsertTransactionPayload = (userId: string, tx: any) => ({
  user_id: userId,
  tipo: tx.tipo,
  valor: Number(tx.valor ?? 0),
  data: String(tx.data ?? ""),
  descricao: String(tx.descricao ?? ""),
  categoria:
    typeof tx.categoria === "string"
      ? tx.categoria
      : String(
          tx.categoria?.nome ??
            tx.categoria?.label ??
            tx.categoria?.value ??
            ""
        ),
  tag: String(tx.tag ?? ""),
  pago: !!tx.pago,

  conta_id: tx.contaId ? String(tx.contaId) : null,
  conta_origem_id: tx.contaOrigemId ? String(tx.contaOrigemId) : null,
  conta_destino_id: tx.contaDestinoId ? String(tx.contaDestinoId) : null,
  cartao_id:
    tx.tipo === "cartao_credito"
      ? String(tx.cartaoId ?? tx.payload?.cartaoId ?? "").trim() || null
      : null,

  transfer_from_id: String(tx.transferFromId ?? ""),
  transfer_to_id: String(tx.transferToId ?? ""),
  qual_conta: String(tx.qualConta ?? tx.qualCartao ?? tx.contaId ?? ""),
  criado_em: Number(tx.criadoEm ?? tx.createdAt ?? Date.now()),

payload: {
  ...(tx?.payload && typeof tx.payload === "object" ? tx.payload : {}),

  metodoPagamento: tx.metodoPagamento ?? tx?.payload?.metodoPagamento ?? "",
  tipoGasto: tx.tipoGasto ?? tx?.payload?.tipoGasto ?? "",
  recorrenciaId: tx.recorrenciaId ?? tx?.payload?.recorrenciaId ?? "",
  isRecorrente: !!(tx.isRecorrente ?? tx?.payload?.isRecorrente),

  recurrenceKind: tx.recurrenceKind ?? tx?.payload?.recurrenceKind ?? "",
  recurrenceWindowMonths:
    tx.recurrenceWindowMonths ?? tx?.payload?.recurrenceWindowMonths ?? null,
  recurrenceOriginDate:
    tx.recurrenceOriginDate ?? tx?.payload?.recurrenceOriginDate ?? "",
  recurrenceWindowStart:
    tx.recurrenceWindowStart ?? tx?.payload?.recurrenceWindowStart ?? "",
  recurrenceWindowEnd:
    tx.recurrenceWindowEnd ?? tx?.payload?.recurrenceWindowEnd ?? "",
  recurrenceStatus:
    tx.recurrenceStatus ?? tx?.payload?.recurrenceStatus ?? "",
  recurrenceRenewalDecision:
    tx.recurrenceRenewalDecision ??
    tx?.payload?.recurrenceRenewalDecision ??
    "",
  recurrenceDismissedAt:
    tx.recurrenceDismissedAt ?? tx?.payload?.recurrenceDismissedAt ?? "",
  recurrenceCanceledAt:
    tx.recurrenceCanceledAt ?? tx?.payload?.recurrenceCanceledAt ?? "",
  recurrenceLastActionAt:
    tx.recurrenceLastActionAt ?? tx?.payload?.recurrenceLastActionAt ?? "",

  contraParte: tx.contraParte ?? tx?.payload?.contraParte ?? "",
  transferId: tx.transferId ?? tx?.payload?.transferId ?? "",
  observacoes: tx.observacoes ?? tx?.payload?.observacoes ?? "",
  parcelaAtual: tx.parcelaAtual ?? tx?.payload?.parcelaAtual ?? null,
  totalParcelas: tx.totalParcelas ?? tx?.payload?.totalParcelas ?? null,

  cartaoId: String(tx.cartaoId ?? tx?.payload?.cartaoId ?? "").trim(),
  qualCartao: String(tx.qualCartao ?? tx?.payload?.qualCartao ?? "").trim(),
  targetId: String(tx?.payload?.targetId ?? tx.cartaoId ?? tx.qualCartao ?? "").trim(),

  origemLancamento:
    tx.origemLancamento ?? tx?.payload?.origemLancamento ?? "",
  parcelamentoFaturaId:
    tx.parcelamentoFaturaId ?? tx?.payload?.parcelamentoFaturaId ?? "",
  faturaOrigemCicloKey:
    tx.faturaOrigemCicloKey ?? tx?.payload?.faturaOrigemCicloKey ?? "",

  faturaMes:
    tx.tipo === "cartao_credito"
      ? normalizeInvoiceMonthKey(tx.faturaMes ?? tx?.payload?.faturaMes) ||
        getFaturaMesByCartaoId(
          String(tx.data ?? ""),
          String(tx.cartaoId ?? tx?.payload?.cartaoId ?? "")
        )
      : normalizeInvoiceMonthKey(tx.faturaMes ?? tx?.payload?.faturaMes),

  externalRowHash: String(tx?.payload?.externalRowHash ?? "").trim(),
  planningType: tx?.payload?.planningType ?? "",
  planningEndDate: tx?.payload?.planningEndDate ?? null,
  installmentCurrent: tx?.payload?.installmentCurrent ?? null,
  installmentTotal: tx?.payload?.installmentTotal ?? null,
  importSource: tx?.payload?.importSource ?? "",
  mode: tx?.payload?.mode ?? "",
},
});

const persistTransactionsBatch = async (items: any[]) => {
  const userId = String(session?.user?.id ?? "").trim();
  if (!userId) {
    throw new Error("Sessão inválida para salvar transações.");
  }

  const safeItems = Array.isArray(items) ? items.filter(Boolean) : [];

if (!safeItems.length) {
  return [];
}

  const createdRows: any[] = [];

  try {
    for (const tx of safeItems) {
      const row = await insertTransaction(
        buildInsertTransactionPayload(userId, tx)
      );
      createdRows.push(row);
    }

const mappedRows = createdRows.map((row: any) =>
 normalizeCreditTransactionCardRefs(mapTransactionRowToApp(row))
);

const cardIdsToTouch = Array.from(
  new Set(
    mappedRows
      .map((tx: any) =>
        String(
          tx?.tipo === "cartao_credito"
            ? tx?.cartaoId ??
              tx?.qualCartao ??
              tx?.payload?.cartaoId ??
              tx?.payload?.qualCartao ??
              ""
            : ""
        ).trim()
      )
      .filter(Boolean)
  )
);

for (const cardId of cardIdsToTouch) {
  await touchCardAndRefreshInState(cardId);
}

return mappedRows;

  } catch (err) {
    const createdIds = createdRows
      .map((row: any) => String(row?.id ?? "").trim())
      .filter((id: string) => !!id && isUuid(id));

    for (const id of createdIds) {
      try {
        await deleteTransactionById(id, userId);
      } catch (rollbackErr) {
        console.error(
          "ERRO NO ROLLBACK DO BATCH DE TRANSACOES:",
          rollbackErr
        );
      }
    }

    throw err;
  }
};

const [selectedCreditCardId, setSelectedCreditCardId] = useState<string>("");
const [saldoRestanteAtual, setSaldoRestanteAtual] = useState<number>(0);
const [isCcExpanded, setIsCcExpanded] = useState(false);
const [creditJumpMonth, setCreditJumpMonth] = useState<string>(getHojeLocal().slice(0, 7));

const [isCardsResumoOpen, setIsCardsResumoOpen] = useState(false);
const [cardsResumoMes, setCardsResumoMes] = useState<string>(getHojeLocal().slice(0, 7));
const [cardsResumoCartao, setCardsResumoCartao] = useState<string>("todos");
const [cardsResumoCategoria, setCardsResumoCategoria] = useState<string>("todas");
const [cardsResumoTag, setCardsResumoTag] = useState<string>("todas");
const [cardsResumoBusca, setCardsResumoBusca] = useState<string>("");

const categoriaResumoCartoesLabel = (cat: any) => {
  if (!cat) return "";
  if (typeof cat === "string") return String(cat).trim();
  return String(cat?.nome ?? cat?.label ?? cat?.value ?? "").trim();
};

const normalizeResumoSearchText = (value: any) =>
  String(value ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();

const allCreditCardTransactions = useMemo(() => {
  return (transacoes ?? []).filter((t: any) => {
    const tipo = String(t?.tipo ?? "").trim().toLowerCase();
    if (tipo !== "cartao_credito") return false;

    const cartaoId = getCreditTransactionCardRef(t);

    if (!cartaoId) return false;

    return (creditCards ?? []).some((c: any) => {
      const sameCard = String(c?.id ?? "").trim() === cartaoId;
      const isActive = c?.is_active !== false;

      return sameCard && isActive;
    });
  });
}, [transacoes, creditCards]);

const cardsResumoCartoesOptions = useMemo(() => {
  return [
    { value: "todos", label: "Todos os cartões" },
    ...(activeCreditCards ?? []).map((card: any) => {
      const instituicao = String(
        card?.emissor ??
          card?.bankText ??
          card?.issuer ??
          "Cartão"
      ).trim();

      const perfil =
        String(card?.perfil ?? "").trim().toLowerCase() === "pj" ? "PJ" : "PF";

      return {
        value: String(card?.id ?? "").trim(),
        label: `${instituicao}\u00A0·\u00A0${perfil}`,
      };
    }),
  ];
}, [activeCreditCards]);

const cardsResumoCategorias = useMemo(() => {
  return Array.from(
    new Set(
      allCreditCardTransactions
        .map((t: any) => categoriaResumoCartoesLabel(t?.categoria))
        .filter(Boolean)
    )
  ).sort((a, b) => a.localeCompare(b, "pt-BR"));
}, [allCreditCardTransactions]);

const cardsResumoTags = useMemo(() => {
  return Array.from(
    new Set(
      allCreditCardTransactions
        .map((t: any) => String(t?.tag ?? "").trim())
        .filter(Boolean)
    )
  ).sort((a, b) => a.localeCompare(b, "pt-BR"));
}, [allCreditCardTransactions]);

const cardsResumoFiltradas = useMemo(() => {
  const termo = normalizeResumoSearchText(cardsResumoBusca);

  return allCreditCardTransactions.filter((t: any) => {
  const dataTransacao = String(t?.data ?? "").trim();

const cartaoId = String(
  getCreditTransactionCardRef(t)
).trim();

const card = (creditCards ?? []).find(
  (c: any) => String(c?.id ?? "").trim() === cartaoId
);

const cardAny = card as any;

const mesVencimentoFatura = getCardsResumoInvoiceMonth({
  transactionDate: dataTransacao,
  transaction: t,
  card: cardAny,
});
    const categoria = categoriaResumoCartoesLabel(t?.categoria);
    const tag = String(t?.tag ?? "").trim();

const cartaoNome = String(
  cardAny?.emissor ??
    cardAny?.name ??
    cardAny?.bankText ??
    cardAny?.categoria ??
    "Cartão"
).trim();

const cartaoCategoria = String(cardAny?.categoria ?? "").trim();
const cartaoPerfil = String(cardAny?.perfil ?? cardAny?.brand ?? "").trim();

    const okBusca =
      !termo ||
      normalizeResumoSearchText(
        [
          t?.descricao,
          categoria,
          tag,
          t?.data,
          formatarData(t?.data),
          formatarMoeda(Math.abs(Number(t?.valor ?? 0))),
          cartaoNome,
          cartaoCategoria,
          cartaoPerfil,
        ].join(" ")
      ).includes(termo);

    return matchesCardsResumoFilters(
      {
        month: mesVencimentoFatura,
        cardId: cartaoId,
        category: categoria,
        tag,
        searchMatches: okBusca,
      },
      {
        month: String(cardsResumoMes ?? "").trim(),
        cardId: cardsResumoCartao,
        category: cardsResumoCategoria,
        tag: cardsResumoTag,
      }
    );
  });
}, [
  allCreditCardTransactions,
  cardsResumoMes,
  cardsResumoCartao,
  cardsResumoCategoria,
  cardsResumoTag,
  cardsResumoBusca,
  creditCards,
]);

const cardsResumoAgrupado = useMemo(() => {
  const getTxCardIdResumo = (tx: any) =>
    String(getCreditTransactionCardRef(tx)).trim();

  const filteredSummary = summarizeFilteredCardsResumo(
    cardsResumoFiltradas,
    getTxCardIdResumo,
    (tx: any) => Number(tx?.valor ?? 0)
  );

  return Array.from(filteredSummary.groups, ([cartaoId, filteredGroup]) => {
    const card = (creditCards ?? []).find(
      (c: any) => String(c?.id ?? "").trim() === cartaoId
    );

    const cartaoNome = String(
      card?.emissor ?? card?.name ?? "Cartão"
    ).trim();

    const cartaoCategoria = String(card?.categoria ?? "").trim();
    const perfil =
      String(card?.perfil ?? "").trim().toLowerCase() === "pj" ? "pj" : "pf";

    return {
      cartaoId,
      cartaoNome,
      cartaoCategoria,
      perfil,
      total: filteredGroup.total,
      itens: [...filteredGroup.items],
    };
  }).sort((a, b) => b.total - a.total);
}, [cardsResumoFiltradas, creditCards]);

const cardsResumoTotalGeral = useMemo(() => {
  return summarizeFilteredCardsResumo(
    cardsResumoFiltradas,
    (tx: any) => String(getCreditTransactionCardRef(tx)).trim(),
    (tx: any) => Number(tx?.valor ?? 0)
  ).total;
}, [cardsResumoFiltradas]);

const handlePrintCardsResumo = () => {
  printCardsResumoPdfReport({
    cardsResumoAgrupado,
    cardsResumoFiltradas,
    cardsResumoTotalGeral,
    cardsResumoMes,
    cardsResumoCartao,
    cardsResumoCategoria,
    cardsResumoTag,
    cardsResumoBusca,
    cardsResumoCartoesOptions,
    formatarMoeda,
    formatarData,
    categoriaResumoCartoesLabel,
    toastCompact,
  });
};

useEffect(() => {
  if (modoCentro !== "credito") {
    setIsCcExpanded(false);
  }
}, [modoCentro]);

const normalizePaymentCycleKeyToYm = (
  raw: any,
  referenceDate?: any
): string => {
  const value = String(raw ?? "").trim();
  if (!value) return "";

  if (/^\d{4}-\d{2}$/.test(value)) return value;

  if (value.includes("__")) {
    const parts = value.split("__");
    const endIso = String(parts[2] ?? "").trim();

    if (/^\d{4}-\d{2}-\d{2}$/.test(endIso)) {
      const endDate = new Date(`${endIso}T12:00:00`);
      if (Number.isNaN(endDate.getTime())) return value;

      let refIso = "";

      if (typeof referenceDate === "string") {
        const s = String(referenceDate).trim();
        if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
          refIso = s;
        } else if (/^\d{4}-\d{2}$/.test(s)) {
          refIso = `${s}-01`;
        }
      } else if (
        typeof referenceDate === "number" &&
        Number.isFinite(referenceDate)
      ) {
        const d = new Date(referenceDate);
        if (!Number.isNaN(d.getTime())) {
          refIso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        }
      } else if (
        referenceDate instanceof Date &&
        !Number.isNaN(referenceDate.getTime())
      ) {
        refIso = `${referenceDate.getFullYear()}-${String(referenceDate.getMonth() + 1).padStart(2, "0")}-${String(referenceDate.getDate()).padStart(2, "0")}`;
      }

      if (!refIso) {
        return `${endDate.getFullYear()}-${String(endDate.getMonth() + 1).padStart(2, "0")}`;
      }

      const refDate = new Date(`${refIso}T12:00:00`);
      if (Number.isNaN(refDate.getTime())) {
        return `${endDate.getFullYear()}-${String(endDate.getMonth() + 1).padStart(2, "0")}`;
      }

      const endMonthIndex = endDate.getFullYear() * 12 + endDate.getMonth();
      const refMonthIndex = refDate.getFullYear() * 12 + refDate.getMonth();

      if (refMonthIndex > endMonthIndex) {
        endDate.setMonth(endDate.getMonth() + 1);
      }

      return `${endDate.getFullYear()}-${String(endDate.getMonth() + 1).padStart(2, "0")}`;
    }
  }

  return value;
};

const CREDIT_CARDS_PER_PAGE = 11;
const [creditCardsPage, setCreditCardsPage] = useState(1);

const orderedCreditCards = useMemo(() => {
  const hoje = getHojeLocal();

  const hojeDate = new Date(`${hoje}T12:00:00`);
  hojeDate.setHours(0, 0, 0, 0);

  const getCardId = (card: any) => String(card?.id ?? "").trim();

  const getTxCardId = (tx: any) => getCreditTransactionCardRef(tx);

  const getCardPriorityInfo = (card: any): CardInvoicePriorityInfo => {
    const cardId = getCardId(card);

    if (!cardId) {
      return {
        rank: 2,
        dueTime: Number.MAX_SAFE_INTEGER,
        saldo: 0,
      };
    }

    const diaFechamentoNum = Math.max(
      1,
      Math.min(31, Number(card?.diaFechamento ?? 1))
    );

    const diaVencimentoNum = Math.max(
      1,
      Math.min(31, Number(card?.diaVencimento ?? 10))
    );

    const cicloBase = String(
      getCardCycleMonthFromDate(
        hoje,
        diaFechamentoNum,
        diaVencimentoNum
      )
    ).trim();

    const totaisPorCiclo = new Map<
      string,
      {
        total: number;
        pago: number;
      }
    >();

    (transacoes ?? []).forEach((tx: any) => {
      const tipo = String(tx?.tipo ?? "").trim().toLowerCase();
      if (tipo !== "cartao_credito") return;

      const txCardId = getTxCardId(tx);
      if (txCardId !== cardId) return;

      const data = String(tx?.data ?? "").trim();
      if (!data) return;

      const ciclo = String(
        getInvoiceMonthKeyForTransaction({
          iso: data,
          diaFechamento: diaFechamentoNum,
          diaVencimento: diaVencimentoNum,
        })
      ).trim();

      if (!/^\d{4}-\d{2}$/.test(ciclo)) return;

      const atual = totaisPorCiclo.get(ciclo) ?? {
        total: 0,
        pago: 0,
      };

      atual.total += Math.abs(Number(tx?.valor || 0));
      totaisPorCiclo.set(ciclo, atual);
    });

(pagamentosFatura ?? []).forEach((p: any) => {
  const pagamentoCardId = String(p?.cartaoId ?? "").trim();
  if (pagamentoCardId !== cardId) return;

  const cycleParts = String(p?.cicloKey ?? "").trim().split("__");
  const cycleEndIso = String(cycleParts[2] ?? "").trim();
  const ciclo = /^\d{4}-\d{2}-\d{2}$/.test(cycleEndIso)
    ? getCardCycleMonthFromDate(
        cycleEndIso,
        diaFechamentoNum,
        diaVencimentoNum
      )
    : normalizePaymentCycleKeyToYm(
        p?.cicloKey,
        p?.dataPagamento ?? p?.criadoEm ?? ""
      );

  if (!ciclo) return;

  const atual = totaisPorCiclo.get(ciclo) ?? {
    total: 0,
    pago: 0,
  };

  atual.pago += Math.abs(Number(p?.valor || 0));
  totaisPorCiclo.set(ciclo, atual);
});

const statusManualPorCiclo = new Map<string, string>();

(faturasStatusManual ?? []).forEach((item: any) => {
  const itemCardId = String(item?.cartaoId ?? "").trim();
  if (itemCardId !== cardId) return;

  const status = String(
    item?.statusManual ??
      item?.status ??
      item?.tipo ??
      item?.payload?.statusManual ??
      ""
  )
    .trim()
    .toLowerCase();

  if (!status) return;

  const cicloRaw = String(
    item?.cicloKey ??
      item?.ciclo ??
      item?.mesAno ??
      item?.payload?.cicloKey ??
      ""
  ).trim();

  if (cicloRaw.includes("__")) {
    const parts = cicloRaw.split("__");
    const cycleEndIso = String(parts[2] ?? "").trim();

    if (/^\d{4}-\d{2}-\d{2}$/.test(cycleEndIso)) {
      const cicloPorDataFim = getCardCycleMonthFromDate(
        cycleEndIso,
        diaFechamentoNum,
        diaVencimentoNum
      );

      if (cicloPorDataFim) {
        statusManualPorCiclo.set(cicloPorDataFim, status);
      }
    }
  } else {
    const cicloNormalizado = normalizePaymentCycleKeyToYm(cicloRaw);
    if (cicloNormalizado) statusManualPorCiclo.set(cicloNormalizado, status);
  }
});

    const ciclosPendentes = Array.from(totaisPorCiclo.entries())
      .map(([ciclo, info]) => {
        if (!/^\d{4}-\d{2}$/.test(String(ciclo))) return null;
        if ((info?.total ?? 0) <= 0) return null;

        const statusManualDoCiclo = String(
          statusManualPorCiclo.get(ciclo) ?? ""
        ).toLowerCase();

        if (
          statusManualDoCiclo === "parcelada" ||
          statusManualDoCiclo === "parcelado"
        ) {
          return null;
        }

const saldo = Number(
  Math.max(0, Number(info.total || 0) - Number(info.pago || 0)).toFixed(2)
);

        if (saldo <= 0) return null;

        // Importante:
        // Maior que o ciclo base = fatura futura/em aberto.
        // Igual ao ciclo base ainda pode estar fechada aguardando pagamento.
        if (String(ciclo) > String(cicloBase)) return null;

        const cycleDates = getCardInvoiceCycleDatesFromMonth(
          String(ciclo),
          diaFechamentoNum,
          diaVencimentoNum
        );

        if (!cycleDates) return null;

        if (cycleDates.cycleEnd.getTime() >= hojeDate.getTime()) return null;

        return {
          ciclo: String(ciclo),
          saldo,
          vencimento: cycleDates.dueDate,
        };
      })
      .filter(Boolean) as Array<{
        ciclo: string;
        saldo: number;
        vencimento: Date;
      }>;

    const atrasadas = ciclosPendentes.filter((item) => {
      const vencimentoTime =
        item?.vencimento instanceof Date
          ? item.vencimento.getTime()
          : Number.NaN;

      return (
        Number.isFinite(vencimentoTime) &&
        vencimentoTime < hojeDate.getTime()
      );
    });

    if (atrasadas.length > 0) {
      const vencimentoMaisAntigo = Math.min(
        ...atrasadas.map((item) => item.vencimento.getTime())
      );

      const saldoTotal = atrasadas.reduce(
        (acc, item) => acc + Math.max(0, Number(item?.saldo || 0)),
        0
      );

      return {
        rank: 0,
        dueTime: vencimentoMaisAntigo,
        saldo: saldoTotal,
      };
    }

    const fechadasAguardandoPagamento = ciclosPendentes.filter((item) => {
      const vencimentoTime =
        item?.vencimento instanceof Date
          ? item.vencimento.getTime()
          : Number.NaN;

      return (
        Number.isFinite(vencimentoTime) &&
        vencimentoTime >= hojeDate.getTime()
      );
    });

    if (fechadasAguardandoPagamento.length > 0) {
      const vencimentoMaisProximo = Math.min(
        ...fechadasAguardandoPagamento.map((item) =>
          item.vencimento.getTime()
        )
      );

      const saldoTotal = fechadasAguardandoPagamento.reduce(
        (acc, item) => acc + Math.max(0, Number(item?.saldo || 0)),
        0
      );

      return {
        rank: 1,
        dueTime: vencimentoMaisProximo,
        saldo: saldoTotal,
      };
    }

    return {
      rank: 2,
      dueTime: Number.MAX_SAFE_INTEGER,
      saldo: 0,
    };
  };

  return sortCardsByInvoicePriority(
    creditCards ?? [],
    getCardPriorityInfo
  );
}, [
  creditCards,
  transacoes,
  pagamentosFatura,
  faturasStatusManual,
  parcelamentosFatura,
]);

const totalCreditCardsPages = Math.max(
  1,
  Math.ceil(orderedCreditCards.length / CREDIT_CARDS_PER_PAGE)
);

const paginatedCreditCards = orderedCreditCards.slice(
  (creditCardsPage - 1) * CREDIT_CARDS_PER_PAGE,
  creditCardsPage * CREDIT_CARDS_PER_PAGE
);

useEffect(() => {
  setCreditCardsPage((prev) => {
    if (prev < 1) return 1;
    if (prev > totalCreditCardsPages) return totalCreditCardsPages;
    return prev;
  });
}, [totalCreditCardsPages]);

const getCardCycleMonthOnOpen = (card: any) => {
  return getCardCycleMonthFromDate(
    getHojeLocal(),
    Number(card?.diaFechamento ?? 1),
    Number(card?.diaVencimento ?? 1)
  );
};

const toggleCcExpanded = () => setIsCcExpanded((v) => !v);

const toggleCcDetails = (id: string) => {
  const card = (creditCards ?? []).find((c: any) => c.id === id);

  if (!card || (card as any)?.is_active === false) return;

  setCreditJumpMonth(getCardCycleMonthOnOpen(card as any));

  setIsCcExpanded((open) => {
    const same = selectedCreditCardId === id;
    return same ? !open : true;
  });

  setSelectedCreditCardId(id);
};

//useEffect(() => {
// if (!isCcExpanded || !selectedCreditCardId) return;

//  const card = creditCards.find((c) => String(c.id) === String(selectedCreditCardId));
//  if (!card) return;

//  const cicloCorreto = getCardCycleMonthOnOpen(card);

//  setCreditJumpMonth((prev) => (prev === cicloCorreto ? prev : cicloCorreto));
// }, [isCcExpanded, selectedCreditCardId, creditCards]);

const closeCcDetails = () => setIsCcExpanded(false);

const selectedCard =
  activeCreditCards.find((c) => c.id === selectedCreditCardId) ?? null;

const [isAddCardModalOpen, setIsAddCardModalOpen] = useState(false);
useEffect(() => {
  if (!isAddCardModalOpen) return;

  const originalBodyOverflow = document.body.style.overflow;
  const originalHtmlOverflow = document.documentElement.style.overflow;

  document.body.style.overflow = "hidden";
  document.documentElement.style.overflow = "hidden";

  return () => {
    document.body.style.overflow = originalBodyOverflow;
    document.documentElement.style.overflow = originalHtmlOverflow;
  };
}, [isAddCardModalOpen]);

const [ccNome, setCcNome] = useState("");
const nomePreenchido = String(confirmedDisplayName ?? "").trim().length > 0;
const temContas = Array.isArray(profiles) && profiles.length > 0;
const contasCarregando = !accountsLoaded;
const onboardingWhatsappPendente =
  onboardingWhatsappStatus === "pending" && temContas;

const onboardingStep = contasCarregando
  ? "loading"
  : onboardingWhatsappPendente
  ? "whatsapp"
  : !temContas
  ? !nomePreenchido
    ? "nome"
    : "conta"
  : "ok";

const appBloqueado = !contasCarregando && (!temContas || onboardingWhatsappPendente);

type OnboardingView = "panel" | "nome" | "conta" | "whatsapp";

const [onboardingView, setOnboardingView] = useState<OnboardingView>("panel");

const onboardingNomeDone = nomePreenchido;
const onboardingContaDone = temContas;
const onboardingWhatsappDone =
  onboardingWhatsappStatus === "done" || onboardingWhatsappStatus === "skipped";

const onboardingNextRequiredStage: Exclude<OnboardingView, "panel"> | null =
  onboardingStep === "nome"
    ? "nome"
    : onboardingStep === "conta"
    ? "conta"
    : onboardingStep === "whatsapp"
    ? "whatsapp"
    : null;

const canOpenContaStage = onboardingNomeDone;
const canOpenWhatsappStage = onboardingNomeDone && onboardingContaDone;

const handleSaveOnboardingName = async () => {
  const nome = String(displayName ?? "").trim();

  if (!nome) {
    toastCompact("Digite seu nome para continuar.", "info");
    return;
  }

  const { error } = await supabase.auth.updateUser({
    data: { display_name: nome },
  });

  if (error) {
    toastCompact("Erro ao salvar nome.", "error");
    return;
  }

  setConfirmedDisplayName(nome);
  setIsEditingDisplayName(false);
  setOnboardingView("panel");
};

const [ccEmissor, setCcEmissor] = useState("");
const [ccCategoria, setCcCategoria] = useState("");
const [ccValidade, setCcValidade] = useState("");
const [ccFechamento, setCcFechamento] = useState("1");
const [ccVencimento, setCcVencimento] = useState("10");
const [ccLimite, setCcLimite] = useState("");
const [ccLimiteRaw, setCcLimiteRaw] = useState("");
const [isEditingLimite, setIsEditingLimite] = useState(false);
const [ccPerfil, setCcPerfil] = useState<"pf" | "pj">("pf");
const [isSavingCreditCard, setIsSavingCreditCard] = useState(false);

type CreditCard = {
  id: string;
  name: string;
  emissor: string;
  validade?: string;
  diaFechamento: number;
  diaVencimento: number;
  limite: number;
  limiteDisponivel?: number;
  contaVinculadaId?: string | null;
  gradientFrom?: string;
  gradientTo?: string;


  // novo:
  categoria?: string;
  perfil: "pf" | "pj";
};

// helper id seguro
const makeId = () =>
  (globalThis.crypto?.randomUUID?.() ?? `${Date.now()}_${Math.random().toString(16).slice(2)}`)

useEffect(() => {
  const firstActiveCardId = String(activeCreditCards[0]?.id ?? "").trim();
  const currentSelectedCardId = String(selectedCreditCardId ?? "").trim();

  if (!firstActiveCardId) {
    if (currentSelectedCardId) {
      setSelectedCreditCardId("");
    }
    return;
  }

  const selectedStillExists = activeCreditCards.some(
    (c: any) => String(c?.id ?? "").trim() === currentSelectedCardId
  );

  if (!currentSelectedCardId || !selectedStillExists) {
    setSelectedCreditCardId(firstActiveCardId);
  }
}, [activeCreditCards, selectedCreditCardId]);

useEffect(() => {
  const currentValue = String(formQualCartao ?? "").trim();

  if (formTipo === "cartao_credito") {
    const firstActiveCardId = String(activeCreditCards[0]?.id ?? "").trim();

    if (!firstActiveCardId) {
      if (currentValue) setFormQualCartao("");
      return;
    }

    const currentCardStillExists = activeCreditCards.some(
      (c: any) => String(c?.id ?? "").trim() === currentValue
    );

    if (!currentValue || !currentCardStillExists) {
      setFormQualCartao(firstActiveCardId);
    }

    return;
  }

  if (formTipo === "receita" || formTipo === "despesa") {
    const firstProfileId = String(profiles[0]?.id ?? "").trim();

    if (!firstProfileId) {
      if (currentValue) setFormQualCartao("");
      return;
    }

    const currentProfileStillExists = profiles.some(
      (p: any) => String(p?.id ?? "").trim() === currentValue
    );

    if (!currentValue || !currentProfileStillExists) {
      setFormQualCartao(firstProfileId);
    }

    return;
  }
}, [formTipo, formQualCartao, activeCreditCards, profiles]);

const formatBRLFromIntegers = (digits: string) => {
  const only = (digits || "").replace(/\D/g, "");
  if (!only) return "";
  const n = Number(only); // 10000 => dez mil reais
  return `R$ ${n.toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};


// ===== Cartão de Crédito (Modal) =====

type CardDesign = { id: string; label: string; from: string; to: string };

const CC_DESIGNS: CardDesign[] = [
  { id: "roxo", label: "Roxo", from: "#220055", to: "#4600ac" }, // seu padrão FluxMoney
  { id: "laranja", label: "Laranja", from: "#ff6a00", to: "#ffb100" }, // estilo itaú vibe
  { id: "azul", label: "Azul", from: "#001b5a", to: "#0b4cff" },
  { id: "verde", label: "Verde", from: "#004d3d", to: "#00c389" },
  { id: "preto", label: "Preto", from: "#0b0f1a", to: "#2b2f3a" },
  { id: "pink", label: "Pink", from: "#6d00ff", to: "#ff3d9a" },
  { id: "vermelho", label: "Vermelho", from: "#7f0015", to: "#ff2d55" },
  { id: "amarelo", label: "Amarelo", from: "#b45309", to: "#fde047" },
  { id: "cinza", label: "Cinza", from: "#334155", to: "#94a3b8" },
];

const [ccDesignId, setCcDesignId] = useState<string>(CC_DESIGNS[0].id);
const [ccDesignOpen, setCcDesignOpen] = useState(false);


const resetAddCardModal = () => {
  setCcNome("");
  setCcEmissor("");
  setCcCategoria("");
  setCcValidade("");
  setCcFechamento("1");
  setCcVencimento("10");
  setCcLimite("");
  setCcLimiteRaw("");
  setIsEditingLimite(false);
  setCcPerfil("pf");
  setCcDesignId(CC_DESIGNS[0].id);
  };

const openAddCardModal = () => {
if (activeCreditCardsCount >= 15) {
  toastCompact("Você atingiu o limite de 15 cartões ativos cadastrados.", "info");
  return;
}

  resetAddCardModal();
  setIsAddCardModalOpen(true);
};

const closeAddCardModal = () => {
  setIsAddCardModalOpen(false);
  resetAddCardModal();
  setSelectedCreditCardId("");
};

const clampMonth = (mm: string) => {
  const n = Number(mm);
  if (!Number.isFinite(n)) return mm;
  if (n <= 0) return "01";
  if (n > 12) return "12";
  return String(n).padStart(2, "0");
};

const clampDayOfMonth = (dd: string) => {
  const n = Number(dd);
  if (!Number.isFinite(n)) return dd;
  if (n <= 0) return "1";
  if (n > 31) return "31";
  return String(n).padStart(2, "0");
};

const maskDiaMes = (value: string) => {
  const digits = value.replace(/\D/g, "").slice(0, 2);

  // digitando...
  if (digits.length === 0) return "";
  if (digits.length === 1) return digits;

  // com 2 dígitos: clampa 01..31 e já padroniza "02", "10", etc.
  return clampDayOfMonth(digits);
};


const formatMoedaBRReais = (value: string) => {
  const raw = String(value ?? "").trim();
  if (!raw) return "";

  // mantém só dígitos e vírgula
  const hasComma = raw.includes(",");
  const onlyDigits = (s: string) => s.replace(/\D/g, "");

  if (hasComma) {
    const [left, right = ""] = raw.split(",");
    const intDigits = onlyDigits(left);
    const decDigits = onlyDigits(right).slice(0, 2);

    const intNum = intDigits ? Number(intDigits) : 0;
    const intFmt = String(intNum).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    const decFmt = decDigits.padEnd(2, "0");

    return `${intFmt},${decFmt}`;
  }

  // sem vírgula: interpreta como REAIS inteiros
  const intDigits = onlyDigits(raw);
  const intNum = intDigits ? Number(intDigits) : 0;
  const intFmt = String(intNum).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${intFmt},00`;
};

const maskValidadeMMYY = (value: string) => {
  const digits = value.replace(/\D/g, "").slice(0, 4);

  // ainda digitando o mês
  if (digits.length <= 2) {
    // se digitou 2 dígitos, já ajusta para 01..12
    if (digits.length === 2) return clampMonth(digits);
    return digits;
  }

  const mmRaw = digits.slice(0, 2);
  const yy = digits.slice(2, 4);
  const mm = clampMonth(mmRaw);
  return `${mm}/${yy}`;
};

const maskMoedaBR = (value: string) => {
  // pega só dígitos
  const digits = value.replace(/\D/g, "");

  // vazio -> vazio (pra não forçar 0,00)
  if (!digits) return "";

  // interpreta como centavos
  const int = Number(digits);
  const centavos = int % 100;
  const reais = Math.floor(int / 100);

  // milhar com ponto
  const reaisStr = String(reais).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const centStr = String(centavos).padStart(2, "0");

  return `${reaisStr},${centStr}`;
};


const handleSaveNewCreditCard = async () => {
  if (isSavingCreditCard) return;
  const nome = ccNome.trim();
  const emissor = ccEmissor.trim();
  const validade = ccValidade.trim();

  if (!nome) {
    toastCompact("Informe o nome do titular do cartão.", "info");
    return;
  }

  if (!emissor) {
    toastCompact("Informe o banco emissor.", "info");
    return;
  }

  const fechamento = Number(ccFechamento || "1");
  const vencimento = Number(ccVencimento || "10");

  if (!Number.isFinite(fechamento) || fechamento < 1 || fechamento > 31) {
    toastCompact("Dia de fechamento inválido (1 a 31).", "info");
    return;
  }

  if (!Number.isFinite(vencimento) || vencimento < 1 || vencimento > 31) {
    toastCompact("Dia de vencimento inválido (1 a 31).", "info");
    return;
  }

  const limiteNum = Math.max(0, Number(ccLimiteRaw || "0"));

  if (!isEditingLimite && creditCards.length >= 20) {
    toastCompact("Você atingiu o limite de 20 cartões cadastrados.", "info");
    return;
  }

  if (!session?.user?.id) {
    toastCompact("Faça login novamente para salvar o cartão.", "error");
    return;
  }

  const id = isEditingLimite
    ? selectedCreditCardId
    : globalThis.crypto.randomUUID();

  const card: CreditCard = {
    id,
    name: nome,
    emissor,
    categoria: ccCategoria.trim(),
    validade,
    diaFechamento: fechamento,
    diaVencimento: vencimento,
    limite: limiteNum,
    perfil: ccPerfil,
    gradientFrom: CC_DESIGNS.find((d) => d.id === ccDesignId)?.from ?? "#220055",
    gradientTo: CC_DESIGNS.find((d) => d.id === ccDesignId)?.to ?? "#4600ac",
  };
  setIsSavingCreditCard(true);
  try {
    const payload = {
      nome: card.name,
      titular: card.emissor || null,
      limite_total: Number(card.limite ?? 0),
      dia_fechamento: Number(card.diaFechamento ?? 1),
      dia_vencimento: Number(card.diaVencimento ?? 10),
      bank_text: card.emissor || null,
      categoria: card.categoria || "",
      validade: card.validade || null,
      brand: card.perfil || "pf",
      last4: "",
      gradient_from: card.gradientFrom || "#220055",
      gradient_to: card.gradientTo || "#4600ac",
    };

    let savedRow;

const userId = session?.user?.id;
if (!userId) return;

    if (isEditingLimite) {
      const previousCard = (creditCards ?? []).find(
        (item: any) => String(item?.id ?? "") === String(card.id)
      ) as any;
      const oldClosingDay = Number(previousCard?.diaFechamento ?? fechamento);
      const oldDueDay = Number(previousCard?.diaVencimento ?? vencimento);
      const billingDaysChanged =
        oldClosingDay !== fechamento || oldDueDay !== vencimento;

      if (billingDaysChanged) {
        const migrationPlan = buildInvoiceMonthMigrationPlan({
          transactions: transacoes as any[],
          cardId: card.id,
          oldClosingDay,
          oldDueDay,
          newClosingDay: fechamento,
          newDueDay: vencimento,
          today: new Date(),
        });

        for (let index = 0; index < migrationPlan.length; index += 20) {
          await Promise.all(
            migrationPlan.slice(index, index + 20).map(({ transaction, targetMonth }) =>
              updateTransactionById(String(transaction.id), userId, {
                payload: {
                  ...(transaction?.payload && typeof transaction.payload === "object"
                    ? transaction.payload
                    : {}),
                  faturaMes: targetMonth,
                },
              })
            )
          );
        }

        if (migrationPlan.length) {
          const monthById = new Map(
            migrationPlan.map(({ transaction, targetMonth }) => [
              String(transaction.id),
              targetMonth,
            ])
          );
          setTransacoes((previous: any[]) =>
            previous.map((transaction: any) => {
              const targetMonth = monthById.get(String(transaction?.id ?? ""));
              if (!targetMonth) return transaction;
              return {
                ...transaction,
                faturaMes: targetMonth,
                payload: {
                  ...(transaction?.payload && typeof transaction.payload === "object"
                    ? transaction.payload
                    : {}),
                  faturaMes: targetMonth,
                },
              };
            })
          );
        }
      }
      savedRow = await updateCreditCardById(card.id, userId, payload);
    } else {
      const { data, error } = await supabase
        .from("credit_cards")
        .insert({
          id: card.id,
          user_id: session.user.id,
          ...payload,
        })
        .select()
        .single();

      if (error) {
        console.error("ERRO SUPABASE CREDIT_CARDS:", error);
        toastCompact(`Erro ao salvar cartão: ${error.message}`, "error");
        return;
      }

      savedRow = data;
    }

    const savedCard = {
  ...(mapCreditCardRowToApp(savedRow as any) as any),
  perfil:
    String(
      (savedRow as any)?.perfil ??
      (savedRow as any)?.brand ??
      card.perfil ??
      "pf"
    ).toLowerCase() === "pj"
      ? "pj"
      : "pf",
} as any;

    setCreditCards((prev) => {
      if (!isEditingLimite) return [...prev, savedCard];
      return prev.map((x) => (x.id === savedCard.id ? savedCard : x));
    });

    setSelectedCreditCardId(savedCard.id);
    setIsCcExpanded(false);
    closeAddCardModal();
    toastCompact(isEditingLimite ? "Cartão atualizado." : "Cartão cadastrado.", "success");
    setIsEditingLimite(false);
} catch (err) {
  console.error("ERRO AO SALVAR/ATUALIZAR CARTÃO:", err);
  toastCompact("Erro ao salvar cartão no banco.", "error");
} finally {
  setIsSavingCreditCard(false);
}
};


const [newCardEmissor, setNewCardEmissor] = useState("");
const [newCardFechamentoDia, setNewCardFechamentoDia] = useState<string>("");
const [newCardVencimentoDia, setNewCardVencimentoDia] = useState<string>("");
const [newCardLimite, setNewCardLimite] = useState("");
const [newCardContaVinculadaId, setNewCardContaVinculadaId] = useState<string>("");
const [cardsWithImportHistory, setCardsWithImportHistory] = useState<Set<string>>(new Set());
const [accountsWithImportHistory, setAccountsWithImportHistory] = useState<Set<string>>(new Set());


const getCardLinkStats = useCallback(
  (rawCardId: any) => {
    const cardId = String(rawCardId ?? "").trim();
    if (!cardId) {
      return {
        hasAny: false,
        transacoes: 0,
        pagamentos: 0,
        status: 0,
        parcelamentos: 0,
        importacoes: 0,
      };
    }

    const transacoesCount = (transacoes ?? []).filter((t: any) => {
      const idsRelacionados = [
        t?.cartaoId,
        t?.payload?.cartaoId,
        t?.qualCartao,
        t?.payload?.qualCartao,
      ]
        .map((v) => String(v ?? "").trim())
        .filter(Boolean);

      return idsRelacionados.includes(cardId);
    }).length;

    const pagamentosCount = (pagamentosFatura ?? []).filter((p: any) => {
      const idsRelacionados = [p?.cartaoId]
        .map((v) => String(v ?? "").trim())
        .filter(Boolean);

      return idsRelacionados.includes(cardId);
    }).length;

    const statusCount = (faturasStatusManual ?? []).filter((item: any) => {
      const idsRelacionados = [item?.cartaoId, item?.cardId]
        .map((v) => String(v ?? "").trim())
        .filter(Boolean);

      return idsRelacionados.includes(cardId);
    }).length;

    const parcelamentosCount = (parcelamentosFatura ?? []).filter((item: any) => {
      const idsRelacionados = [item?.cartaoId, item?.cardId]
        .map((v) => String(v ?? "").trim())
        .filter(Boolean);

      return idsRelacionados.includes(cardId);
    }).length;

    const importacoesCount = cardsWithImportHistory.has(cardId) ? 1 : 0;

return {
  hasAny:
    transacoesCount > 0 ||
    pagamentosCount > 0 ||
    statusCount > 0 ||
    parcelamentosCount > 0,
  transacoes: transacoesCount,
  pagamentos: pagamentosCount,
  status: statusCount,
  parcelamentos: parcelamentosCount,
  importacoes: importacoesCount,
};
  },
  [transacoes, pagamentosFatura, faturasStatusManual, parcelamentosFatura, cardsWithImportHistory]
);

const handleDeactivateCreditCard = useCallback(
  async (card: any) => {
    const cardId = String(card?.id ?? "").trim();
    if (!cardId) return;

    const userId = String(session?.user?.id ?? "").trim();
    if (!userId) {
      toastCompact("Sessão inválida para desativar cartão.", "error");
      return;
    }

const ok = await confirm({
  title: "Desativar cartão",
message:
  "Ao desativar este cartão, ele deixará de ser usado no app.\n\nAs informações vinculadas a ele deixarão de aparecer nas projeções, gráficos e análises enquanto ele permanecer desativado.\n\nVocê poderá reativá-lo depois, e os dados voltarão a aparecer normalmente.\n\nSe quiser excluir este cartão em definitivo, primeiro será necessário excluir todas as transações, faturas e também o histórico de importação vinculado a ele.",
  confirmText: "Desativar",
  cancelText: "Cancelar",
});

    if (!ok) return;

try {
  const updatedRow = await updateCreditCardById(cardId, userId, {
    is_active: false,
  } as any);

  const updatedCard = mapCreditCardRowToApp(updatedRow as any) as any;

  setCreditCards((prev) => {
    const next = (prev ?? []).map((x: any) =>
      String(x?.id ?? "").trim() === cardId
        ? {
            ...x,
            ...updatedCard,
            is_active:
              typeof (updatedRow as any)?.is_active === "boolean"
                ? (updatedRow as any).is_active
                : false,
          }
        : x
    );

    if (String(selectedCreditCardId ?? "").trim() === cardId) {
      const primeiroAtivo = next.find((x: any) => x?.is_active !== false);
      const nextCardId = String(primeiroAtivo?.id ?? "").trim();

      setSelectedCreditCardId(nextCardId);
      setFormQualCartao(nextCardId);
      setIsCcExpanded(false);
      setIsEditingLimite(false);
    }

    return next;
  });

  toastCompact("Cartão desativado com sucesso.", "success");
} catch (err) {
    
      console.error("ERRO AO DESATIVAR CARTÃO:", err);
      toastCompact("Erro ao desativar cartão no banco.", "error");
    }
  },
  [session?.user?.id, selectedCreditCardId]
);

const handleReactivateCreditCard = useCallback(
  async (card: any) => {
    const cardId = String(card?.id ?? "").trim();
    if (!cardId) return;

    const userId = String(session?.user?.id ?? "").trim();
    if (!userId) {
      toastCompact("Sessão inválida para reativar cartão.", "error");
      return;
    }

    const isCurrentlyInactive = String(card?.is_active ?? "true") === "false" || card?.is_active === false;
    if (!isCurrentlyInactive) return;

if (activeCreditCardsCount >= 15) {
  toastCompact(
    "Você já atingiu o limite de 15 cartões ativos. Desative ou exclua outro cartão antes de reativar este.",
    "info"
  );
  return;
}

    const ok = await confirm({
      title: "Reativar cartão",
      message:
        "Ao reativar este cartão, todas as transações e informações vinculadas voltarão a aparecer nos cálculos, gráficos, projeções e análises do app. Deseja reativar este cartão?",
      confirmText: "Reativar",
      cancelText: "Cancelar",
    });

    if (!ok) return;

try {
  const updatedRow = await updateCreditCardById(cardId, userId, {
    is_active: true,
  } as any);

  const updatedCard = mapCreditCardRowToApp(updatedRow as any) as any;

  setCreditCards((prev) =>
    (prev ?? []).map((x: any) =>
      String(x?.id ?? "").trim() === cardId
        ? {
            ...x,
            ...updatedCard,
            is_active:
              typeof (updatedRow as any)?.is_active === "boolean"
                ? (updatedRow as any).is_active
                : true,
          }
        : x
    )
  );

  setSelectedCreditCardId(cardId);
  setFormQualCartao(cardId);

  toastCompact("Cartão reativado com sucesso.", "success");
} catch (err) {

      console.error("ERRO AO REATIVAR CARTÃO:", err);
      toastCompact("Erro ao reativar cartão no banco.", "error");
    }
  },
  [session?.user?.id, activeCreditCardsCount]
);

  const inverterContas = () => {
  const origemAtual = formContaOrigem;
  const destinoAtual = formContaDestino;
  setFormContaOrigem(destinoAtual);
  setFormContaDestino(origemAtual);
};


  const [activeProfileId, setActiveProfileId] = useState<string>(() => {
  const saved = localStorage.getItem(STORAGE_KEYS.ACTIVE_PROFILE_ID)?.trim();
  return saved || "";
});
  const [isParceladoMode, setIsParceladoMode] = useState<boolean | null>(null);
  
  
  
  // Cartão de Crédito: À vista (false) / Parcelado (true) / nada (null)

  const handleEditProfile = (id: string) => {
  const p = profiles.find((x: any) => x.id === id);
  const novo = window.prompt("Renomear conta:", p?.name ?? "");
  if (!novo || !novo.trim()) return;

  setProfiles((prev: any[]) =>
    prev.map((x) => (x.id === id ? { ...x, name: novo.trim() } : x))
  );

  toastCompact("Conta atualizada.", "success");
};

const handleDeleteProfile = async (id: string) => {
  handleDeleteAccount(id);
};


const [ccIsParceladoMode, setCcIsParceladoMode] = useState<boolean | null>(null);


  type PrazoMode = "com_prazo" | "sem_prazo" | null;
  const [prazoMode, setPrazoMode] = useState<PrazoMode>(null);
  const [formDataTerminoFixa, setFormDataTerminoFixa] = useState(getHojeLocal());

  const isReceitaOuDespesa = formTipo === "receita" || formTipo === "despesa";

const getLaunchContextAccountId = () => {
  const selectedAccountId = normalizeFiltroContaValue(filtroConta);

  if (!selectedAccountId || selectedAccountId === "todas") {
    return "";
  }

  const accountExists = (profiles ?? []).some(
    (profile: any) => String(profile?.id ?? "").trim() === selectedAccountId
  );

  if (!accountExists) {
    return "";
  }

  if (hiddenAccountIdsSet.has(selectedAccountId)) {
    return "";
  }

  return selectedAccountId;
};

const syncLaunchAccountFromContext = (
  tipo: "despesa" | "receita" | "transferencia"
) => {
  const contextAccountId = getLaunchContextAccountId();

  if (!contextAccountId) {
    return;
  }

  if (tipo === "transferencia") {
    setFormContaOrigem(contextAccountId);
    return;
  }

  setFormQualCartao(contextAccountId);
};

useEffect(() => {
  setFormCat("");
  setPrazoMode(null);
  setFormTipoGasto("");
  setIsParceladoMode(null);
  setFormMetodo("");
  setFormQualCartao("");
  setCcIsParceladoMode(null);

  // default do checkbox só quando TROCA o tipo
  if (formTipo === "receita") {
    setFormPago(false);
  } else {
    // despesa / transferencia / cartao_credito
    setFormPago(true);
  }

  if (formTipo === "transferencia") {
    const contextAccountId = getLaunchContextAccountId();
    setFormContaOrigem(contextAccountId || activeProfileId);
    setFormContaDestino("");
  }

  if (formTipo === "despesa" || formTipo === "receita") {
    syncLaunchAccountFromContext(formTipo);
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [formTipo]);


useEffect(() => {
  isDataLoadedRef.current = false;

  const safeProfileId = activeProfileId?.trim();

  if (safeProfileId) {
    localStorage.setItem(STORAGE_KEYS.ACTIVE_PROFILE_ID, safeProfileId);
  } else {
    localStorage.removeItem(STORAGE_KEYS.ACTIVE_PROFILE_ID);
  }

  isDataLoadedRef.current = true;
}, [activeProfileId]);

  // --- Helpers ---

  const digitsOnly = (s: string) => (s ?? "").replace(/\D/g, "");

// Aceita number (reais), string "R$ 1.234,56", "123456", etc.
// e devolve SEMPRE "centavos em dígitos" (ex.: 123456 => R$ 1.234,56)
const centsDigitsFromAny = (v: any) => {
  if (v === null || v === undefined) return "";
  if (typeof v === "number" && Number.isFinite(v)) {
    return String(Math.round(v * 100));
  }
  return digitsOnly(String(v));
};

const formatBRLFromCentsDigits = (digits: string) => {
  const cents = Number(digitsOnly(digits) || "0");
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
};

const numberFromCentsDigits = (digits: string) => {
  const cents = Number(digitsOnly(digits) || "0");
  return cents / 100;
};


   const handleSwitchProfile = (id: string) => {
    setActiveProfileId(id);
    setShowProfileMenu(false);
  };

const handleFormatCurrencyInput = (
  value: string,
  setValue: (v: string) => void
) => {
  const digits = value.replace(/\D/g, "");

  if (!digits) {
    setValue("");
    return;
  }

  const n = Number(digits); // agora "10000" => 10000 reais
  const formatted = n.toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  setValue(`R$ ${formatted}`);
};


// ===== Reset total do app (com confirmação digitada) =====
const RESET_APP_PHRASE = "REINICIAR";

const [resetAppOpen, setResetAppOpen] = useState(false);
const [resetAppText, setResetAppText] = useState("");

const executarLimpezaTotal = async () => {
  if (isClearingRef.current) return;

  const userId = session?.user?.id;
  if (!userId) {
    toastCompact("Sessão inválida para limpar os dados.", "error");
    return;
  }

  isClearingRef.current = true;
  setIsClearing(true);

  try {
    // 1) limpa dados de WhatsApp/onboarding do user_access
    try {
      await clearUserWhatsappOnboardingData(userId);
    } catch (whatsappResetError) {
      console.error("RESET WHATSAPP ERROR:", whatsappResetError);
      toastCompact(
        "Não foi possível limpar os dados de WhatsApp do onboarding.",
        "error"
      );
      return;
    }

    // 2) limpa tabelas auxiliares primeiro
    const { error: errManual } = await supabase
      .from("invoice_manual_status")
      .delete()
      .eq("user_id", userId);

    if (errManual) throw errManual;

    const { error: errPayments } = await supabase
      .from("invoice_payments")
      .delete()
      .eq("user_id", userId);

    if (errPayments) throw errPayments;

    const { error: errInstallments } = await supabase
      .from("invoice_installments")
      .delete()
      .eq("user_id", userId);

    if (errInstallments) throw errInstallments;

    // 3) limpa transações
    const { error: errTransactions } = await supabase
      .from("transactions")
      .delete()
      .eq("user_id", userId);

    if (errTransactions) throw errTransactions;

    // 4) limpa cartões
    const { error: errCards } = await supabase
      .from("credit_cards")
      .delete()
      .eq("user_id", userId);

    if (errCards) throw errCards;

    // 5) limpa contas
    const { error: errAccounts } = await supabase
      .from("accounts")
      .delete()
      .eq("user_id", userId);

    if (errAccounts) throw errAccounts;

    // 6) limpa categorias customizadas
    const { error: errCategories } = await supabase
      .from("user_categories")
      .delete()
      .eq("user_id", userId);

    if (errCategories) throw errCategories;

    // 7) limpa tags customizadas
    const { error: errTags } = await supabase
      .from("user_tags")
      .delete()
      .eq("user_id", userId);

    if (errTags) throw errTags;

    // 8) limpa display_name salvo no auth
    const { error: errAuthUser } = await supabase.auth.updateUser({
      data: {
        ...session?.user?.user_metadata,
        display_name: "",
      },
    });

    if (errAuthUser) throw errAuthUser;

  await setUserFavoriteAccount(userId, null);
  setFavoriteAccountId(null);

  // 9) limpa estados em memória
    setTransacoes([]);
    setPagamentosFatura([]);
    setParcelamentosFatura([]);
    setFaturasStatusManual([]);
    setCreditCards([]);
    setProfiles([]);
    setCategorias(CATEGORIAS_PADRAO);
    setCcTags([]);
    setMetodosPagamento({ credito: [], debito: [] });

    setDisplayName("");
    setConfirmedDisplayName("");
    setIsEditingDisplayName(true);
    setUserWhatsappState("");
    setSettingsWhatsapp("");
    setOnboardingWhatsapp("");
    setOnboardingWhatsappStatusState(null);
    setOnboardingView("panel");
    setSupportForm((prev) => ({
      ...prev,
      whatsapp: "",
    }));

    setSelectedCreditCardId("");
    setActiveProfileId("");
    setEditingTransaction(null);
    setDeletingTransaction(null);

    // 10) limpa storage local
    const storagePrefixes = ["meu-financeiro", "fluxmoney", "mf_"];

    for (const key of Object.keys(localStorage)) {
      if (storagePrefixes.some((prefix) => key.startsWith(prefix))) {
        localStorage.removeItem(key);
      }
    }

    for (const key of Object.keys(sessionStorage)) {
      if (storagePrefixes.some((prefix) => key.startsWith(prefix))) {
        sessionStorage.removeItem(key);
      }
    }

    localStorage.removeItem(STORAGE_KEYS.DISPLAY_NAME);
    localStorage.removeItem(STORAGE_KEYS.ACTIVE_PROFILE_ID);

    localStorage.removeItem("meu-financeiro-categorias");
    localStorage.removeItem("meu-financeiro-metodos");
    localStorage.removeItem("meu-financeiro-tags");

    toastCompact("Dados apagados com sucesso.", "success");
  } catch (e) {
    console.error("RESET ERROR:", e);
    toastCompact("Erro ao limpar os dados do app.", "error");
  } finally {
    isClearingRef.current = false;
    setIsClearing(false);
  }
};


const confirmarResetApp = () => {
  const typed = resetAppText.trim().toUpperCase();

  if (typed !== RESET_APP_PHRASE) {
    toastCompact(`Digite "${RESET_APP_PHRASE}" para confirmar.`, "error");
    return;
  }

  setResetAppOpen(false);
  setResetAppText("");

  void executarLimpezaTotal();
};

const handleLimparDados = () => {
  setResetAppText("");
  setResetAppOpen(true);
};




const passaFiltroConta = useCallback((t: any) => {
  const alvo = asId(filtroConta);

  if (!alvo || alvo === "todas") return true;

  // Movimentos PF/PJ possuem duas pernas vinculadas. Cada perna deve pertencer
  // apenas à sua própria conta: despesa na origem e receita no destino.
  if (isPfPjMovementTransaction(t)) {
    return getPfPjLegAccountIds(t).includes(alvo);
  }

  const tipo = String(t?.tipo ?? "").trim().toLowerCase();
  const categoria = String(t?.categoria ?? "").trim().toLowerCase();
  const isTransferencia =
    !!t?.transferId || categoria === "transferência" || tipo === "transferencia";

  if (isTransferencia) {
    const sideId =
      tipo === "receita"
        ? asId(
            t?.contaDestinoId ??
              t?.transferToId ??
              t?.contaId ??
              t?.profileId ??
              t?.qualConta ??
              ""
          )
        : tipo === "despesa"
        ? asId(
            t?.contaOrigemId ??
              t?.transferFromId ??
              t?.contaId ??
              t?.profileId ??
              t?.qualConta ??
              ""
          )
        : asId(
            t?.profileId ??
              t?.contaOrigemId ??
              t?.contaDestinoId ??
              t?.transferFromId ??
              t?.transferToId ??
              t?.contaId ??
              t?.qualConta ??
              ""
          );

    return sideId === alvo;
  }

  const ids = [
    t?.contaId,
    t?.profileId,
    t?.qualConta,
    t?.conta?.id,
    t?.profile?.id,
    t?.contaOrigemId,
    t?.contaDestinoId,
    t?.transferFromId,
    t?.transferToId,
  ]
    .map(asId)
    .filter(Boolean);

  return ids.includes(alvo);
}, [filtroConta]);


const passaFiltroContasVisiveisEmTodas = useCallback(
  (t: any) => {
    if (!shouldShowAccountEyes) return true;
    if (!hiddenAccountIdsSet.size) return true;

    const payload =
      t?.payload && typeof t.payload === "object" ? t.payload : {};

    const tipo = String(t?.tipo ?? "").trim().toLowerCase();

    const categoriaNorm = String(t?.categoria ?? "")
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");

    const isPfPjMovement = isPfPjMovementTransaction(t);

    const isTransferencia =
      isPfPjMovement ||
      tipo === "transferencia" ||
      categoriaNorm === "transferencia" ||
      Boolean(t?.transferId) ||
      Boolean(t?.transfer_id) ||
      Boolean(payload?.transferId) ||
      Boolean(payload?.transfer_id);

    const idsDaLinha = isPfPjMovement
      ? getPfPjLegAccountIds(t)
      : isTransferencia
      ? tipo === "receita"
        ? [
            t?.contaDestinoId,
            t?.conta_destino_id,
            t?.transferToId,
            t?.transfer_to_id,
            t?.contaId,
            t?.conta_id,
            t?.profileId,
            t?.profile_id,
            t?.qualConta,
            t?.qual_conta,
            payload?.contaDestinoId,
            payload?.conta_destino_id,
            payload?.transferToId,
            payload?.transfer_to_id,
            payload?.contaId,
            payload?.conta_id,
            payload?.profileId,
            payload?.profile_id,
            payload?.qualConta,
            payload?.qual_conta,
          ]
        : [
            t?.contaOrigemId,
            t?.conta_origem_id,
            t?.transferFromId,
            t?.transfer_from_id,
            t?.contaId,
            t?.conta_id,
            t?.profileId,
            t?.profile_id,
            t?.qualConta,
            t?.qual_conta,
            payload?.contaOrigemId,
            payload?.conta_origem_id,
            payload?.transferFromId,
            payload?.transfer_from_id,
            payload?.contaId,
            payload?.conta_id,
            payload?.profileId,
            payload?.profile_id,
            payload?.qualConta,
            payload?.qual_conta,
          ]
      : [
          t?.contaId,
          t?.conta_id,
          t?.profileId,
          t?.profile_id,
          t?.qualConta,
          t?.qual_conta,
          t?.conta?.id,
          t?.profile?.id,
          payload?.contaId,
          payload?.conta_id,
          payload?.profileId,
          payload?.profile_id,
          payload?.qualConta,
          payload?.qual_conta,
        ];

    const idsNormalizados = idsDaLinha.map(asId).filter(Boolean);

    if (!idsNormalizados.length) return true;

    return idsNormalizados.some((id) => !hiddenAccountIdsSet.has(id));
  },
  [shouldShowAccountEyes, hiddenAccountIdsSet]
);

const transacoesComContasVisiveis = useMemo(() => {
  if (!shouldShowAccountEyes) return transacoes;
  if (!hiddenAccountIdsSet.size) return transacoes;

  return (transacoes ?? []).filter(passaFiltroContasVisiveisEmTodas);
}, [
  transacoes,
  shouldShowAccountEyes,
  hiddenAccountIdsSet,
  passaFiltroContasVisiveisEmTodas,
]);

const profilesComContasVisiveis = useMemo(() => {
  if (!shouldShowAccountEyes) return profiles;
  if (!hiddenAccountIdsSet.size) return profiles;

  return (profiles ?? []).filter(
    (p: any) => !hiddenAccountIdsSet.has(String(p?.id ?? "").trim())
  );
}, [profiles, shouldShowAccountEyes, hiddenAccountIdsSet]);
const deveIgnorarContasOcultasPorPerfil =
  transacoesCardsPerfilView !== "geral";
// 1) Base pros CARDS
// - visão geral respeita contas ocultas
// - visão PF/PJ ignora contas ocultas, porque é um filtro temporário de perfil
const txCardsBase = deveIgnorarContasOcultasPorPerfil
  ? transacoes
  : transacoesComContasVisiveis;

const txCards = useMemo(() => {
  const byMonth = txCardsBase.filter(
    (t) => (t.data || "").slice(0, 7) === filtroMesTransacoes
  );

  if (filtroConta === "todas") {
    return byMonth.filter(
      (t: any) =>
        !t.transferId &&
        String(t.categoria || "").trim().toLowerCase() !== "transferência"
    );
  }

  return byMonth.filter(passaFiltroConta);
}, [txCardsBase, filtroMesTransacoes, filtroConta, passaFiltroConta]);


// --- Filtros (memo limpo, SEM duplicações) ---
const transacoesBaseFiltroPerfil = deveIgnorarContasOcultasPorPerfil
  ? transacoes
  : transacoesComContasVisiveis;

const { getFilteredTransactions, getFilteredTransactionsAno, anoRef } =
  useFilteredTransactions({
    transacoes: transacoesBaseFiltroPerfil,
    filtroMes: filtroMesTransacoes,
    filtroLancamento,
    filtroCategoria,
    filtroMetodo,
    filtroTipoGasto,
    filtroConta,
    mergeTransfers,
    passarFiltroConta: passaFiltroConta,
  });

  const filtrarTransacoesPorPerfil = useCallback(
  (lista: any[]) => {
    if (transacoesCardsPerfilView === "geral") return lista ?? [];

    const perfilDesejado = String(transacoesCardsPerfilView).trim().toUpperCase();

    return (lista ?? []).filter((t: any) => {
const payload =
  t?.payload && typeof t.payload === "object" ? t.payload : {};

const idsRelacionados = isPfPjMovementTransaction(t)
  ? getPfPjLegAccountIds(t)
  : [
      t?.profileId,
      t?.profile_id,
      t?.contaId,
      t?.conta_id,
      t?.qualConta,
      t?.qual_conta,
      t?.qualCartao,
      t?.qual_cartao,

      t?.contaOrigemId,
      t?.conta_origem_id,
      t?.contaDestinoId,
      t?.conta_destino_id,
      t?.transferFromId,
      t?.transfer_from_id,
      t?.transferToId,
      t?.transfer_to_id,

      payload?.profileId,
      payload?.profile_id,
      payload?.contaId,
      payload?.conta_id,
      payload?.qualConta,
      payload?.qual_conta,
      payload?.contaOrigemId,
      payload?.conta_origem_id,
      payload?.contaDestinoId,
      payload?.conta_destino_id,
      payload?.transferFromId,
      payload?.transfer_from_id,
      payload?.transferToId,
      payload?.transfer_to_id,
    ]
      .map(asId)
      .filter(Boolean);

      if (idsRelacionados.length === 0) return false;

      const contasRelacionadas = (profiles ?? []).filter((p: any) =>
        idsRelacionados.includes(String(p?.id ?? "").trim())
      );

      if (contasRelacionadas.length === 0) return false;

      return contasRelacionadas.some(
        (p: any) =>
          String(p?.perfilConta ?? "").trim().toUpperCase() === perfilDesejado
      );
    });
  },
  [profiles, transacoesCardsPerfilView]
);

const getFilteredTransactionsComPerfil = useMemo(() => {
  return filtrarTransacoesPorPerfil(getFilteredTransactions);
}, [getFilteredTransactions, filtrarTransacoesPorPerfil]);

const getFilteredTransactionsAnoComPerfil = useMemo(() => {
  return filtrarTransacoesPorPerfil(getFilteredTransactionsAno);
}, [getFilteredTransactionsAno, filtrarTransacoesPorPerfil]);


const {
  totalFiltradoReceitas,
  totalFiltradoDespesas,
  totalAnualReceitas,
  totalAnualDespesas,
} = useTransactionTotals({
  getFilteredTransactions: getFilteredTransactionsComPerfil,
  getFilteredTransactionsAno: getFilteredTransactionsAnoComPerfil,
  sumReceitas,
  sumDespesasAbs,
});


const { mostrarReceitasResumo, mostrarDespesasResumo } =
  getResumoFlags(filtroLancamento);


const handleLimparFiltros = () => {
  limparFiltros({
    setFiltroMes: setFiltroMesTransacoes,
    setFiltroLancamento,
    setFiltroConta,
    setFiltroCategoria,
    setFiltroTipoGasto,
  });

  setFiltroLancamento("despesa");

  const favoriteId = String(favoriteAccountId ?? "").trim();

  if (favoriteId) {
    const favoritaExiste = (profiles ?? []).some(
      (p: any) => String(p?.id ?? "").trim() === favoriteId
    );

    setFiltroConta(favoritaExiste ? favoriteId : "todas");
  } else {
    setFiltroConta("todas");
  }

  setTransacoesCardsPerfilView("geral");
};


// Lista/UI da aba Transações (mês da aba Transações)
const transacoesFiltradasUI = useTransacoesFiltradasMes({
  transactions: transacoesComContasVisiveis,
  filtroMes: filtroMesTransacoes,
  filtroLancamento,
  passaFiltroConta,
});


// --- Stats (não contar transferência/cartão de crédito por enquanto) ---
// Geral respeita contas ocultas.
// PF/PJ é uma visão temporária e ignora contas ocultas.
const statsTransactionsBase = deveIgnorarContasOcultasPorPerfil
  ? transacoes
  : transacoesComContasVisiveis;

const statsProfilesBase = deveIgnorarContasOcultasPorPerfil
  ? profiles
  : profilesComContasVisiveis;

const statsFiltroConta = deveIgnorarContasOcultasPorPerfil
  ? "todas"
  : filtroConta;

const stats = useStatsMes({
  transactions: statsTransactionsBase,
  filtroMes: filtroMesTransacoes,
  filtroConta: statsFiltroConta,
  profiles: statsProfilesBase,
  passaFiltroConta,
  perfilView: transacoesCardsPerfilView,
});

const {
  saldoTotal,
  receitasMes,
  despesasMes,
  pendenteReceita,
  pendenteDespesa,
} = stats;


// --- Gastos por categoria (somente despesa) ---
// IMPORTANTE: aqui usa o mês da ABA ANÁLISE e o filtro Geral | PF | PJ da própria aba
const spendingByCategoryData = useMemo(() => {
  return computeSpendingByCategoryData(
    transacoes,
    filtroMesAnalise,
    analisePerfilView,
    profiles
  );
}, [transacoes, filtroMesAnalise, analisePerfilView, profiles]);

const spendingByCardData = useMemo<SpendingByCategoryDatum[]>(() => {
  const ym = String(filtroMesAnalise ?? "").trim();
  const perfilNorm = String(analisePerfilView ?? "geral").trim().toLowerCase();

const cardsList = activeCreditCards ?? [];

const findCardFromTransaction = (t: any) => {
  const rawRefs = [
    t?.cartaoId,
    t?.qualCartao,
    t?.payload?.cartaoId,
    t?.payload?.qualCartao,
  ]
    .map((v: any) => String(v ?? "").trim())
    .filter(Boolean);

  if (!rawRefs.length) return null;

  return (
    cardsList.find((c: any) => {
      const cardId = String(c?.id ?? "").trim();
      const cardName = String(c?.name ?? c?.nome ?? "").trim();
      const cardIssuer = String(c?.emissor ?? c?.bankText ?? "").trim();

      return rawRefs.some((ref) => {
        const refNorm = norm(ref);
        return (
          ref === cardId ||
          refNorm === norm(cardName) ||
          refNorm === norm(cardIssuer)
        );
      });
    }) ?? null
  );
};

  const norm = (v: any) =>
    String(v ?? "")
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");

const filtered = (transacoes ?? []).filter((t: any) => {
  const tipo = norm(t?.tipo);
  if (tipo !== "cartao_credito") return false;

  const data = String(t?.data ?? "").trim();
  if (!data) return false;

  const cartao = findCardFromTransaction(t);
  if (!cartao) return false;

  const faturaMesTx = String(
    getCardCycleMonthFromDate(
      data,
      Number(cartao?.diaFechamento ?? 1),
      Number(cartao?.diaVencimento ?? 1)
    )
  ).trim();

  if (!faturaMesTx || faturaMesTx !== ym) return false;

  const perfilCartao = String(
    cartao?.perfil ?? ""
  ).trim().toLowerCase();

  if (perfilNorm !== "geral" && perfilCartao !== perfilNorm) return false;

  return true;
});

  const grouped = new Map<string, number>();

  filtered.forEach((t: any) => {
    const categoria = String(
      t?.categoria ??
      t?.payload?.categoria ??
      "Sem categoria"
    ).trim() || "Sem categoria";

    const categoriaNorm = norm(categoria);
    if (categoriaNorm.includes("transfer")) return;

    const atual = Number(grouped.get(categoria) ?? 0);
    grouped.set(categoria, atual + Math.abs(Number(t?.valor ?? 0)));
  });

  const total = Array.from(grouped.values()).reduce(
    (acc, value) => acc + Number(value || 0),
    0
  );

  return Array.from(grouped.entries())
    .map(([name, value]) => ({
      name,
      value,
      percentage: total > 0 ? ((value / total) * 100).toFixed(1) : "0.0",
    }))
    .sort((a, b) => b.value - a.value);
}, [transacoes, filtroMesAnalise, analisePerfilView, activeCreditCards]);

// --- Base anual da Projeção (independente do mês da aba Transações) ---
const anoBaseProjecao = useMemo(() => getHojeLocal().slice(0, 4), []);

const transacoesAnoProjecao = useMemo(() => {
  return (transactions ?? []).filter(
    (t: any) => String(t?.data ?? "").slice(0, 4) === anoBaseProjecao
  );
}, [transactions, anoBaseProjecao]);

const loadProjectionPreferencesForProfile = useCallback(async (
  profile: ProjectionProfile,
  options?: { migrateLocalWhenRemoteMissing?: boolean }
) => {
  const userId = String(session?.user?.id ?? "").trim();

  if (!userId) {
    setProjectionPreferencesByProfile((current) => ({
      ...current,
      [profile]: { ...EMPTY_PROJECTION_PREFERENCES },
    }));
    setProjectionPreferencesLoadingByProfile((current) => ({
      ...current,
      [profile]: false,
    }));
    setProjectionPreferencesErrorByProfile((current) => ({
      ...current,
      [profile]: null,
    }));
    return;
  }

  const requestId = projectionPreferencesLoadRequestRef.current[profile] + 1;
  projectionPreferencesLoadRequestRef.current[profile] = requestId;

  setProjectionPreferencesLoadingByProfile((current) => ({
    ...current,
    [profile]: true,
  }));
  setProjectionPreferencesErrorByProfile((current) => ({
    ...current,
    [profile]: null,
  }));

  try {
    const result = await resolveProjectionPreferencesRemoteFirst({
      userId,
      profileId: profile,
      remoteStore: {
        fetch: fetchProjectionPreferencesRemote,
        upsert: upsertProjectionPreferencesRemote,
      },
      migrateLocalWhenRemoteMissing:
        options?.migrateLocalWhenRemoteMissing !== false,
    });

    if (projectionPreferencesLoadRequestRef.current[profile] !== requestId) {
      return;
    }

    setProjectionPreferencesByProfile((current) => ({
      ...current,
      [profile]: normalizeProjectionPreferences(result.preferences),
    }));

    if (result.migrationError) {
      setProjectionPreferencesErrorByProfile((current) => ({
        ...current,
        [profile]: REMOTE_PROJECTION_PREFERENCES_ERROR,
      }));
    }
  } catch (error) {
    if (projectionPreferencesLoadRequestRef.current[profile] !== requestId) {
      return;
    }
    console.error("Erro ao carregar preferências da projeção:", error);
    setProjectionPreferencesErrorByProfile((current) => ({
      ...current,
      [profile]: REMOTE_PROJECTION_PREFERENCES_ERROR,
    }));
  } finally {
    if (projectionPreferencesLoadRequestRef.current[profile] === requestId) {
      setProjectionPreferencesLoadingByProfile((current) => ({
        ...current,
        [profile]: false,
      }));
    }
  }
}, [session?.user?.id]);

useEffect(() => {
  const userId = String(session?.user?.id ?? "").trim();
  if (!userId) {
    setProjectionPreferencesByProfile({
      pf: { ...EMPTY_PROJECTION_PREFERENCES },
      pj: { ...EMPTY_PROJECTION_PREFERENCES },
    });
    setProjectionPreferencesLoadingByProfile({ pf: false, pj: false });
    setProjectionPreferencesErrorByProfile({ pf: null, pj: null });
    return;
  }

  void Promise.all([
    loadProjectionPreferencesForProfile("pf", { migrateLocalWhenRemoteMissing: true }),
    loadProjectionPreferencesForProfile("pj", { migrateLocalWhenRemoteMissing: true }),
  ]);
}, [session?.user?.id, loadProjectionPreferencesForProfile]);

const effectiveProjectionPreferencesByProfile = useMemo(() => ({
  pf: sanitizeProjectionPreferences({
    preferences: projectionPreferencesByProfile.pf,
    profile: "pf",
    profiles,
    creditCards: activeCreditCards,
    transactions: transacoes,
  }),
  pj: sanitizeProjectionPreferences({
    preferences: projectionPreferencesByProfile.pj,
    profile: "pj",
    profiles,
    creditCards: activeCreditCards,
    transactions: transacoes,
  }),
}), [projectionPreferencesByProfile, profiles, activeCreditCards, transacoes]);

const transacoesConsideradasNaProjecao = useMemo(() =>
  filterTransactionsForProjection({
    transactions: transacoes,
    profile: projecaoPerfilView,
    profiles,
    creditCards: activeCreditCards,
    preferences: projecaoPerfilView === "geral"
      ? EMPTY_PROJECTION_PREFERENCES
      : effectiveProjectionPreferencesByProfile[projecaoPerfilView],
  }),
[transacoes, projecaoPerfilView, profiles, activeCreditCards, effectiveProjectionPreferencesByProfile]);

const handleApplyProjectionPreferences = async (
  profile: ProjectionProfile,
  preferences: ProjectionPreferences
) => {
  const userId = String(session?.user?.id ?? "").trim();
  if (!userId) {
    throw new Error(REMOTE_PROJECTION_PREFERENCES_SAVE_ERROR);
  }

  const sanitized = sanitizeProjectionPreferences({
    preferences,
    profile,
    profiles,
    creditCards: activeCreditCards,
    transactions: transacoes,
  });

  try {
    await upsertProjectionPreferencesRemote({
      userId,
      profileId: profile,
      preferences: sanitized,
    });
  } catch (error) {
    console.error("Erro ao salvar preferências da projeção:", error);
    throw new Error(REMOTE_PROJECTION_PREFERENCES_SAVE_ERROR);
  }

  clearProjectionPreferences(userId, profile);
  setProjectionPreferencesByProfile((current) => ({ ...current, [profile]: sanitized }));
  setProjectionPreferencesErrorByProfile((current) => ({
    ...current,
    [profile]: null,
  }));
};

const handleClearProjectionPreferences = async (profile: ProjectionProfile) => {
  const userId = String(session?.user?.id ?? "").trim();
  if (!userId) {
    throw new Error(REMOTE_PROJECTION_PREFERENCES_SAVE_ERROR);
  }

  try {
    await upsertProjectionPreferencesRemote({
      userId,
      profileId: profile,
      preferences: { ...EMPTY_PROJECTION_PREFERENCES },
    });
  } catch (error) {
    console.error("Erro ao limpar preferências da projeção:", error);
    throw new Error(REMOTE_PROJECTION_PREFERENCES_SAVE_ERROR);
  }

  clearProjectionPreferences(userId, profile);
  setProjectionPreferencesByProfile((current) => ({
    ...current,
    [profile]: { ...EMPTY_PROJECTION_PREFERENCES },
  }));
  setProjectionPreferencesErrorByProfile((current) => ({
    ...current,
    [profile]: null,
  }));
};

// --- Saldo inicial pra projeção (respeita seleção de contas da Projeção) ---
const saldoInicialProjecao = useMemo(() => {
  if (!Array.isArray(profiles) || profiles.length === 0) return 0;

  const excludedAccountIds = new Set(
    projecaoPerfilView === "geral"
      ? []
      : effectiveProjectionPreferencesByProfile[projecaoPerfilView].excludedAccountIds
  );

  const toReais = (p: any) => {
    if (p?.initialBalanceCents != null) {
      return (Number(p.initialBalanceCents) || 0) / 100;
    }

    if (p?.saldoInicial != null) return Number(p.saldoInicial) || 0;
    if (p?.saldo_inicial != null) return Number(p.saldo_inicial) || 0;

    return 0;
  };

  const filteredProfiles = (profiles ?? []).filter((p: any) => {
    const id = String(p?.id ?? "").trim();

    const perfil = String(
      p?.perfilConta ??
        p?.perfil ??
        p?.profileType ??
        p?.tipo ??
        ""
    )
      .trim()
      .toLowerCase();

    if (projecaoPerfilView === "pf" && perfil !== "pf") return false;
    if (projecaoPerfilView === "pj" && perfil !== "pj") return false;

    if (projecaoPerfilView !== "geral" && excludedAccountIds.has(id)) return false;

    return true;
  });

  return filteredProfiles.reduce((sum: number, p: any) => sum + toReais(p), 0);
}, [profiles, projecaoPerfilView, effectiveProjectionPreferencesByProfile]);


// --- Projeção ---

const MESES_PT = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

const getMesAnoExtenso = useCallback((mesAno: string) => {
  const [ano, mes] = String(mesAno).split("-");
  const idx = Math.max(0, Math.min(11, (Number(mes) || 1) - 1));
  return `${MESES_PT[idx]} de ${ano}`;
}, []);

const projection12Months = useProjection12Months({
  transactions: transacoesConsideradasNaProjecao,
  getMesAnoExtenso,
  saldoInicialBase: saldoInicialProjecao,
  perfilView: "geral",
  profiles,
  creditCards: activeCreditCards,
  mode: projectionMode,
});

const semPrazoAlerts = useMemo<SemPrazoAlertItem[]>(() => {
  const resolveProfileForSemPrazoAlert = (tx: any): "PF" | "PJ" | "" => {
    const payload = tx?.payload && typeof tx.payload === "object" ? tx.payload : {};

    const movementKind = String(payload?.movementKind ?? tx?.movementKind ?? "")
      .trim()
      .toLowerCase();

    if (movementKind === "pf_pj") {
      const direction = String(
        payload?.linkedMovementDirection ?? tx?.linkedMovementDirection ?? ""
      )
        .trim()
        .toLowerCase();

      if (direction === "entrada") {
        return String(payload?.destinationProfileKind ?? "").trim().toUpperCase() === "PJ"
          ? "PJ"
          : "PF";
      }

      return String(payload?.originProfileKind ?? "").trim().toUpperCase() === "PJ"
        ? "PJ"
        : "PF";
    }

    if (String(tx?.tipo ?? "").trim().toLowerCase() === "cartao_credito") {
      const cardRefId = String(getCreditTransactionCardRef(tx)).trim();
      const card = (activeCreditCards ?? []).find(
        (item: any) => String(item?.id ?? "").trim() === cardRefId
      );

      if (!card) return "";

      return String(card?.perfil ?? "").trim().toLowerCase() === "pj" ? "PJ" : "PF";
    }

    const contaId = String(
      tx?.profileId ??
        tx?.contaId ??
        tx?.qualConta ??
        tx?.payload?.contaId ??
        ""
    ).trim();

    const conta = (profiles ?? []).find(
      (item: any) => String(item?.id ?? "").trim() === contaId
    );

    if (!conta) return "";

    return String(conta?.perfilConta ?? "").trim().toUpperCase() === "PJ" ? "PJ" : "PF";
  };

  return buildSemPrazoAlerts({
    transactions: transacoes ?? [],
    todayIsoDate: getHojeLocal(),
    alertDays: SEM_PRAZO_ALERTA_DIAS,
    profileFilter: resumoPerfilView,
    resolveProfileForTransaction: resolveProfileForSemPrazoAlert,
  });
}, [transacoes, activeCreditCards, profiles, resumoPerfilView]);

const semPrazoActionAlerts = useMemo(
  () => semPrazoAlerts.filter((item) => item.kind === "acao"),
  [semPrazoAlerts]
);

const semPrazoEndedAlerts = useMemo(
  () => semPrazoAlerts.filter((item) => item.kind === "encerrada"),
  [semPrazoAlerts]
);

const formatSemPrazoDiasRestantes = (diasRestantes: number) => {
  if (!Number.isFinite(diasRestantes)) return "Prazo próximo do fim";
  if (diasRestantes <= 0) return "Transação encerrada";
  if (diasRestantes === 1) return "Falta 1 dia para encerrar";
  return `Faltam ${diasRestantes} dias para encerrar`;
};

const formatSemPrazoEncerradaEm = (ultimaData: string) => {
  if (!isIsoDate(ultimaData)) return "Transação encerrada";
  return `Transação encerrada em ${formatarData(ultimaData)}`;
};

// --- Categorias filtradas para dropdown (Transações) ---
const categoriasFiltradasTransacoes = useMemo(() => {
  if (filtroLancamento === "receita") {
    return sortStringsAsc(categorias.receita);
  }

  if (filtroLancamento === "despesa") {
    return sortStringsAsc(categorias.despesa);
  }

  if (filtroLancamento === "transferencia") {
    return ["Transferência"];
  }

  return sortStringsAsc([
    ...new Set([...categorias.despesa, ...categorias.receita, "Transferência"]),
  ]);
}, [categorias, filtroLancamento]);

const removeParcelaSuffixFromDescricao = (value: any) => {
  return String(value ?? "")
    .replace(/\s*\(\s*\d+\s*\/\s*\d+\s*\)\s*$/g, "")
    .trim();
};

const getParcelaSuffixFromTx = (tx: any) => {
  const parcelaAtual = Number(
    tx?.parcelaAtual ?? tx?.payload?.parcelaAtual ?? 0
  );

  const totalParcelas = Number(
    tx?.totalParcelas ?? tx?.payload?.totalParcelas ?? 0
  );

  if (
    !Number.isFinite(parcelaAtual) ||
    !Number.isFinite(totalParcelas) ||
    parcelaAtual <= 0 ||
    totalParcelas <= 1
  ) {
    return "";
  }

  return ` (${parcelaAtual}/${totalParcelas})`;
};

const getResumoCartoesBadgeLabel = (tx: any) => {
  const parcelaAtual = Number(
    tx?.parcelaAtual ??
      tx?.payload?.parcelaAtual ??
      tx?.installmentCurrent ??
      tx?.payload?.installmentCurrent ??
      0
  );

  const totalParcelas = Number(
    tx?.totalParcelas ??
      tx?.parcelasTotal ??
      tx?.payload?.totalParcelas ??
      tx?.payload?.parcelasTotal ??
      tx?.installmentTotal ??
      tx?.payload?.installmentTotal ??
      0
  );

  if (
    Number.isFinite(parcelaAtual) &&
    Number.isFinite(totalParcelas) &&
    parcelaAtual > 0 &&
    totalParcelas > 1
  ) {
    return {
      label: `Parcela ${parcelaAtual} de ${totalParcelas}`,
      kind: "parcelado" as const,
    };
  }

  const tipoGastoNorm = String(
    tx?.tipoGasto ??
      tx?.payload?.tipoGasto ??
      tx?.spendingType ??
      tx?.payload?.spendingType ??
      ""
  )
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  const isFixoMensal =
    tipoGastoNorm === "fixo" ||
    tipoGastoNorm === "mensal" ||
    tx?.isRecorrente === true ||
    tx?.payload?.isRecorrente === true;

  if (isFixoMensal) {
    return {
      label: "Fixo/Mensal",
      kind: "fixo" as const,
    };
  }

  return null;
};

const buildDescricaoEditadaSegura = (tx: any, rawDescricao: any) => {
  const suffixParcela = getParcelaSuffixFromTx(tx);
  const descricaoOriginal = String(tx?.descricao ?? "").trim();

  if (!suffixParcela) {
    return String(rawDescricao ?? "").trim() || descricaoOriginal;
  }

  const baseEditada = removeParcelaSuffixFromDescricao(rawDescricao);
  const baseOriginal = removeParcelaSuffixFromDescricao(descricaoOriginal);

  return `${baseEditada || baseOriginal}${suffixParcela}`;
};

const isPfPjTransaction = (tx: any) =>
  String((tx as any)?.payload?.movementKind ?? "").trim() === "pf_pj";

const getLinkedPfPjTransactions = (tx: any, sourceTransactions: any[] = transacoes) => {
  const linkedMovementId = String(
    (tx as any)?.payload?.linkedMovementId ??
      (tx as any)?.linkedMovementId ??
      ""
  ).trim();

  if (!linkedMovementId) return [] as any[];

  const related = (sourceTransactions ?? []).filter((item: any) => {
    const itemMovementKind = String(
      item?.payload?.movementKind ?? item?.movementKind ?? ""
    ).trim();
    const itemLinkedMovementId = String(
      item?.payload?.linkedMovementId ?? item?.linkedMovementId ?? ""
    ).trim();

    return itemMovementKind === "pf_pj" && itemLinkedMovementId === linkedMovementId;
  });

  if (!related.some((item: any) => String(item?.id ?? "") === String((tx as any)?.id ?? ""))) {
    related.push(tx);
  }

  return related;
};

const handleEditClick = (t: Transaction) => {
  setEditingTransaction(t);
  editValueInputRef.current = centsDigitsFromAny(t.valor);
  editDescInputRef.current = removeParcelaSuffixFromDescricao(t.descricao);
  setEditDataInput(String((t as any).data ?? ""));
  setEditCategoriaInput(
    typeof (t as any).categoria === "string"
      ? (t as any).categoria
      : String((t as any).categoria?.nome ?? "")
  );
  setEditCategoriaSaidaInput("");
  setEditCategoriaEntradaInput("");
  setEditTagInput(
    String((t as any)?.tipo ?? "").toLowerCase() === "cartao_credito"
      ? String((t as any).tag ?? "")
      : ""
  );

  if (isPfPjTransaction(t)) {
    const linkedTransactions = getLinkedPfPjTransactions(t);
    const saida = linkedTransactions.find((item: any) => {
      const direction = String(item?.payload?.linkedMovementDirection ?? "").trim();
      const tipo = String(item?.tipo ?? "").trim().toLowerCase();
      return direction === "saida" || tipo === "despesa";
    });
    const entrada = linkedTransactions.find((item: any) => {
      const direction = String(item?.payload?.linkedMovementDirection ?? "").trim();
      const tipo = String(item?.tipo ?? "").trim().toLowerCase();
      return direction === "entrada" || tipo === "receita";
    });

    setEditCategoriaSaidaInput(String((saida as any)?.categoria ?? ""));
    setEditCategoriaEntradaInput(String((entrada as any)?.categoria ?? ""));
  }

  setApplyToAllRelated(false);
};
const inputModalClass =
  "w-full p-3 bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-xl font-semibold text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-indigo-500";

useEffect(() => {
  if (!editingTransaction) return;

  const previousOverflow = document.body.style.overflow;
  const previousPaddingRight = document.body.style.paddingRight;

  document.body.style.overflow = "hidden";
  document.body.style.paddingRight = "";

  return () => {
    document.body.style.overflow = previousOverflow;
    document.body.style.paddingRight = previousPaddingRight;
  };
}, [editingTransaction]);

const salvarEdicao = async (options?: { confirmedCardDateChange?: boolean }) => {
  if (!editingTransaction || isSavingEditingTransaction) return;

  const editingTypeForDate = String(
    (editingTransaction as any)?.tipo ?? ""
  )
    .trim()
    .toLowerCase();
  const originalDateForEdit = String(
    (editingTransaction as any)?.data ?? ""
  ).trim();
  const requestedDateForEdit = String(editDataInput ?? "").trim();
  const isCardDateChange =
    editingTypeForDate === "cartao_credito" &&
    requestedDateForEdit !== originalDateForEdit;

  if (editingTypeForDate === "cartao_credito" && !isIsoDate(requestedDateForEdit)) {
    toastCompact("Informe uma data válida para o lançamento.", "error");
    return;
  }

  if (
    isCardDateChange &&
    !canEditCreditCardTransactionDate(editingTransaction)
  ) {
    toastCompact("Para corrigir a data, edite a parcela 1.", "error");
    return;
  }

  const cardDateUpdates = isCardDateChange
    ? getCreditCardDateUpdates(
        transacoes,
        editingTransaction,
        requestedDateForEdit
      )
    : new Map<string, string>();

  if (
    isCardDateChange &&
    isCreditCardInstallmentTransaction(editingTransaction) &&
    cardDateUpdates.size === 0
  ) {
    toastCompact(
      "Não foi possível localizar as parcelas vinculadas a esta compra.",
      "error"
    );
    return;
  }

  if (isCardDateChange && cardDateUpdates.size > 0) {
    const cardId = String(
      (editingTransaction as any)?.cartaoId ??
        (editingTransaction as any)?.qualCartao ??
        (editingTransaction as any)?.payload?.cartaoId ??
        (editingTransaction as any)?.payload?.qualCartao ??
        ""
    ).trim();
    const card = (creditCards ?? []).find(
      (item: any) => String(item?.id ?? "").trim() === cardId
    );
    const closingDay = Number((card as any)?.diaFechamento ?? 1);
    const dueDay = Number((card as any)?.diaVencimento ?? 1);

    const getCycleKeyForMonth = (invoiceMonth: string) => {
      const cycleDates = getCardInvoiceCycleDatesFromMonth(
        invoiceMonth,
        closingDay,
        dueDay
      );
      if (!cycleDates) return "";

      return `${cardId}__${formatCardDateOnlyISO(
        cycleDates.cycleStart
      )}__${formatCardDateOnlyISO(cycleDates.cycleEnd)}`;
    };

    const movedIntoProtectedInvoice = Array.from(cardDateUpdates.entries()).some(
      ([transactionId, nextDate]) => {
        const transaction = (transacoes ?? []).find(
          (item: any) => String(item?.id ?? "").trim() === transactionId
        );
        if (!transaction) return false;

        const previousMonth = getFaturaMesByCartaoId(
          String((transaction as any)?.data ?? ""),
          cardId
        );
        const nextMonth = getFaturaMesByCartaoId(nextDate, cardId);
        if (!nextMonth || previousMonth === nextMonth) return false;

        const nextCycleKey = getCycleKeyForMonth(nextMonth);
        if (!nextCycleKey) return false;

        const hasProtectedManualStatus = (faturasStatusManual ?? []).some(
          (item: any) => {
            if (String(item?.cartaoId ?? "").trim() !== cardId) return false;
            if (String(item?.cicloKey ?? "").trim() !== nextCycleKey) return false;

            const status = String(item?.statusManual ?? item?.status ?? "")
              .trim()
              .toLowerCase();
            return status === "paga" || status === "parcelada";
          }
        );

        const hasPayment = (pagamentosFatura ?? []).some(
          (item: any) =>
            String(item?.cartaoId ?? "").trim() === cardId &&
            String(item?.cicloKey ?? "").trim() === nextCycleKey
        );

        const hasActiveInstallmentAgreement = (parcelamentosFatura ?? []).some(
          (item: any) => {
            if (String(item?.cartaoId ?? "").trim() !== cardId) return false;
            if (String(item?.cicloKeyOrigem ?? "").trim() !== nextCycleKey) {
              return false;
            }

            const status = String(item?.status ?? "ativo").trim().toLowerCase();
            return status !== "cancelado";
          }
        );

        return (
          hasProtectedManualStatus || hasPayment || hasActiveInstallmentAgreement
        );
      }
    );

    if (movedIntoProtectedInvoice) {
      toastCompact(
        "A nova data levaria a compra para uma fatura paga ou parcelada.",
        "error"
      );
      return;
    }
  }

  if (
    isCardDateChange &&
    isCreditCardInstallmentTransaction(editingTransaction) &&
    !options?.confirmedCardDateChange
  ) {
    const affectedInstallments = cardDateUpdates.size;

    abrirConfirmacao({
      title: "Realocar parcelamento?",
      message: `A data da primeira parcela será alterada de ${formatarData(
        originalDateForEdit
      )} para ${formatarData(requestedDateForEdit)}.\n\n${affectedInstallments} ${
        affectedInstallments === 1 ? "parcela será reposicionada" : "parcelas serão reposicionadas"
      } mensalmente e realocadas nas faturas correspondentes.\n\nValores, descrições e categorias das demais parcelas não serão alterados.`,
      confirmText: "Realocar parcelas",
      cancelText: "Cancelar",
      onConfirm: () => {
        void salvarEdicao({ confirmedCardDateChange: true });
      },
    });
    return;
  }

  setIsSavingEditingTransaction(true);

  try {
const novoValorAbs = extrairValorMoeda(editValueInputRef.current);
const novaDesc = buildDescricaoEditadaSegura(
  editingTransaction,
  editDescInputRef.current
);
const novaTag = String(editTagInput ?? "").trim();

if (isPfPjTransaction(editingTransaction)) {
  const linkedMovementId = String(
    (editingTransaction as any)?.payload?.linkedMovementId ??
      (editingTransaction as any)?.linkedMovementId ??
      ""
  ).trim();

  if (!linkedMovementId) {
    toastCompact("Não foi possível localizar o vínculo PF/PJ.", "error");
    return;
  }

  const novaDataSegura = String(editDataInput ?? "").trim();
  if (!isIsoDate(novaDataSegura)) {
    toastCompact("Informe uma data válida para o lançamento.", "error");
    return;
  }

  const linkedTransactions = getLinkedPfPjTransactions(editingTransaction, transacoes);
  const saidaTx = linkedTransactions.find((item: any) => {
    const direction = String(item?.payload?.linkedMovementDirection ?? "").trim();
    const tipo = String(item?.tipo ?? "").trim().toLowerCase();
    return direction === "saida" || tipo === "despesa";
  });
  const entradaTx = linkedTransactions.find((item: any) => {
    const direction = String(item?.payload?.linkedMovementDirection ?? "").trim();
    const tipo = String(item?.tipo ?? "").trim().toLowerCase();
    return direction === "entrada" || tipo === "receita";
  });

  if (!saidaTx || !entradaTx) {
    toastCompact("Não foi possível localizar as duas pernas do PF/PJ.", "error");
    return;
  }

  const buildPfPjPayload = (tx: any, direction: "saida" | "entrada") => {
    const existingPayload =
      tx?.payload && typeof tx.payload === "object" ? tx.payload : {};

    const originAccountId = String(
      existingPayload?.originAccountId ??
        (tx as any)?.originAccountId ??
        (tx as any)?.payload?.originAccountId ??
        (tx as any)?.contaOrigemId ??
        (tx as any)?.contaId ??
        (tx as any)?.profileId ??
        ""
    ).trim();

    const destinationAccountId = String(
      existingPayload?.destinationAccountId ??
        (tx as any)?.destinationAccountId ??
        (tx as any)?.payload?.destinationAccountId ??
        (tx as any)?.contaDestinoId ??
        (tx as any)?.contaId ??
        (tx as any)?.profileId ??
        ""
    ).trim();

    return {
      ...existingPayload,
      movementKind: "pf_pj",
      linkedMovementId,
      linkedMovementDirection: direction,
      originAccountId,
      destinationAccountId,
      originProfileKind:
        String(
          existingPayload?.originProfileKind ??
            (tx as any)?.payload?.originProfileKind ??
            ""
        ).trim() || "PF",
      destinationProfileKind:
        String(
          existingPayload?.destinationProfileKind ??
            (tx as any)?.payload?.destinationProfileKind ??
            ""
        ).trim() || "PF",
      tipoGasto: "Variável",
    };
  };

  const nextSaida = {
    ...saidaTx,
    tipo: "despesa",
    valor: -Math.abs(novoValorAbs),
    descricao: novaDesc,
    data: novaDataSegura,
    categoria: String(editCategoriaSaidaInput ?? "").trim(),
    contaId: String((saidaTx as any)?.contaId ?? (saidaTx as any)?.profileId ?? "").trim(),
    qualConta: String(
      (saidaTx as any)?.qualConta ??
        (saidaTx as any)?.contaId ??
        (saidaTx as any)?.profileId ??
        ""
    ).trim(),
    payload: buildPfPjPayload(saidaTx, "saida"),
  };

  const nextEntrada = {
    ...entradaTx,
    tipo: "receita",
    valor: Math.abs(novoValorAbs),
    descricao: novaDesc,
    data: novaDataSegura,
    categoria: String(editCategoriaEntradaInput ?? "").trim(),
    contaId: String((entradaTx as any)?.contaId ?? (entradaTx as any)?.profileId ?? "").trim(),
    qualConta: String(
      (entradaTx as any)?.qualConta ??
        (entradaTx as any)?.contaId ??
        (entradaTx as any)?.profileId ??
        ""
    ).trim(),
    payload: buildPfPjPayload(entradaTx, "entrada"),
  };

  const userId = session?.user?.id;
  if (!userId) return;

  await Promise.all([
    updateTransactionById(String((saidaTx as any)?.id ?? ""), userId, {
      tipo: "despesa",
      valor: Number(nextSaida.valor ?? 0),
      data: String(nextSaida.data ?? ""),
      descricao: String(nextSaida.descricao ?? ""),
      categoria: String(nextSaida.categoria ?? ""),
      conta_id: String((nextSaida as any)?.contaId ?? "").trim() || null,
      qual_conta: String((nextSaida as any)?.qualConta ?? "").trim(),
      pago: !!(nextSaida as any)?.pago,
      payload: nextSaida.payload,
    }),
    updateTransactionById(String((entradaTx as any)?.id ?? ""), userId, {
      tipo: "receita",
      valor: Number(nextEntrada.valor ?? 0),
      data: String(nextEntrada.data ?? ""),
      descricao: String(nextEntrada.descricao ?? ""),
      categoria: String(nextEntrada.categoria ?? ""),
      conta_id: String((nextEntrada as any)?.contaId ?? "").trim() || null,
      qual_conta: String((nextEntrada as any)?.qualConta ?? "").trim(),
      pago: !!(nextEntrada as any)?.pago,
      payload: nextEntrada.payload,
    }),
  ]);

  setTransacoes((prev: any[]) =>
    prev.map((tx: any) => {
      const txId = String(tx?.id ?? "").trim();
      if (txId === String((saidaTx as any)?.id ?? "")) return nextSaida;
      if (txId === String((entradaTx as any)?.id ?? "")) return nextEntrada;
      return tx;
    })
  );

  setEditingTransaction(null);
  toastCompact("Alteração salva com sucesso.", "success");
  return;
}

const tipoEditando = String((editingTransaction as any)?.tipo ?? "")
  .trim()
  .toLowerCase();

const categoriaOriginalNorm = String((editingTransaction as any)?.categoria ?? "")
  .trim()
  .toLowerCase()
  .normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "");

const isEditandoTransferencia =
  !!String((editingTransaction as any)?.transferId ?? "").trim() ||
  categoriaOriginalNorm === "transferencia" ||
  categoriaOriginalNorm.includes("transfer");

const isEditandoCartao = tipoEditando === "cartao_credito";

const isEditandoReceitaOuDespesaComum =
  (tipoEditando === "receita" || tipoEditando === "despesa") &&
  !isEditandoTransferencia;

const novaDataSegura = String(editDataInput ?? "").trim();
const novaCategoriaSegura = String(editCategoriaInput ?? "").trim();

if (
  (isEditandoReceitaOuDespesaComum || isEditandoCartao) &&
  !isIsoDate(novaDataSegura)
) {
  toastCompact("Informe uma data válida para o lançamento.", "error");
  return;
}

    const listaEditadaBase = applyEditToTransactions(
      transacoes,
      editingTransaction,
      novoValorAbs,
      novaDesc,
      applyToAllRelated,
      editDataInput,
      editCategoriaInput
    );

    const editingId = String((editingTransaction as any)?.id ?? "").trim();
    const editingRid = String(
      (editingTransaction as any)?.recorrenciaId ??
        (editingTransaction as any)?.payload?.recorrenciaId ??
        ""
    ).trim();

    const editTargetIds = new Set(
      getEditTargetIds(transacoes, editingTransaction, applyToAllRelated)
    );
    const cardDateTargetIds = new Set(cardDateUpdates.keys());
    cardDateTargetIds.forEach((id) => editTargetIds.add(id));

    const listaEditada = (listaEditadaBase ?? []).map((tx: any) => {
      const currentId = String((tx as any)?.id ?? "").trim();
      const currentRid = String(
        (tx as any)?.recorrenciaId ?? (tx as any)?.payload?.recorrenciaId ?? ""
      ).trim();

      const ehTransacaoPrincipal = currentId === editingId;

      const ehMensalidadeFuturaDaMesmaSerie =
        applyToAllRelated &&
        !!editingRid &&
        currentRid === editingRid &&
        editTargetIds.has(currentId);

      const ehMesma = ehTransacaoPrincipal || ehMensalidadeFuturaDaMesmaSerie;
      const ehAlvoDeDataDoCartao =
        isEditandoCartao && cardDateTargetIds.has(currentId);

      if (!ehMesma && !ehAlvoDeDataDoCartao) return tx;

      const dataOriginalDaOcorrencia = String((tx as any)?.data ?? "").trim();

return {
  ...tx,
  ...(ehMesma
    ? {
        descricao: buildDescricaoEditadaSegura(tx, novaDesc),
      }
    : {}),

        ...(isEditandoReceitaOuDespesaComum
          ? {
              data:
                applyToAllRelated && !ehTransacaoPrincipal
                  ? dataOriginalDaOcorrencia
                  : novaDataSegura,
            }
          : {}),

        ...(ehMesma && (isEditandoReceitaOuDespesaComum || isEditandoCartao)
          ? {
              categoria: novaCategoriaSegura,
            }
          : {}),

        ...(ehMesma
          ? {
              tag: isEditandoCartao
                ? novaTag || ""
                : String((tx as any)?.tag ?? ""),
            }
          : {}),

        ...(ehAlvoDeDataDoCartao
          ? {
              faturaMes: getFaturaMesByCartaoId(
                String((tx as any)?.data ?? ""),
                String(
                  (tx as any)?.cartaoId ??
                    (tx as any)?.qualCartao ??
                    (tx as any)?.payload?.cartaoId ??
                    (tx as any)?.payload?.qualCartao ??
                    ""
                )
              ),
            }
          : {}),
      };
    });

    const idsParaAtualizar = Array.from(editTargetIds);

    const mapaEditadas = new Map(
      listaEditada.map((t: any) => [String(t.id), t])
    );

const userId = session?.user?.id;
if (!userId) return;

const pickDefinedValue = (nextValue: any, previousValue: any) => {
  if (nextValue === undefined || nextValue === null) return previousValue;
  if (typeof nextValue === "string" && nextValue.trim() === "") return previousValue;
  return nextValue;
};

const buildPayloadForEditUpdate = (tx: any) => {
  const existingPayload =
    tx?.payload && typeof tx.payload === "object" ? tx.payload : {};

  return {
    ...existingPayload,
    metodoPagamento: pickDefinedValue(
      tx?.metodoPagamento,
      existingPayload?.metodoPagamento
    ),
    tipoGasto: pickDefinedValue(tx?.tipoGasto, existingPayload?.tipoGasto),
    recorrenciaId: pickDefinedValue(
      tx?.recorrenciaId,
      existingPayload?.recorrenciaId
    ),
    isRecorrente:
      typeof tx?.isRecorrente === "boolean"
        ? tx.isRecorrente
        : existingPayload?.isRecorrente,
    contraParte: pickDefinedValue(tx?.contraParte, existingPayload?.contraParte),
    transferId: pickDefinedValue(tx?.transferId, existingPayload?.transferId),
    observacoes: pickDefinedValue(tx?.observacoes, existingPayload?.observacoes),
    parcelaAtual:
      tx?.parcelaAtual !== undefined && tx?.parcelaAtual !== null
        ? tx.parcelaAtual
        : existingPayload?.parcelaAtual,
    totalParcelas:
      tx?.totalParcelas !== undefined && tx?.totalParcelas !== null
        ? tx.totalParcelas
        : existingPayload?.totalParcelas,
    qualCartao: pickDefinedValue(tx?.qualCartao, existingPayload?.qualCartao),
    origemLancamento: pickDefinedValue(
      tx?.origemLancamento,
      existingPayload?.origemLancamento
    ),
    parcelamentoFaturaId: pickDefinedValue(
      tx?.parcelamentoFaturaId,
      existingPayload?.parcelamentoFaturaId
    ),
    faturaOrigemCicloKey: pickDefinedValue(
      tx?.faturaOrigemCicloKey,
      existingPayload?.faturaOrigemCicloKey
    ),
    faturaMes:
      String(tx?.tipo ?? "") === "cartao_credito"
        ? getFaturaMesByCartaoId(
            String(tx?.data ?? ""),
            String(
              tx?.cartaoId ??
                tx?.qualCartao ??
                existingPayload?.cartaoId ??
                existingPayload?.qualCartao ??
                ""
            )
          ) || normalizeInvoiceMonthKey(tx?.faturaMes ?? existingPayload?.faturaMes)
        : normalizeInvoiceMonthKey(tx?.faturaMes ?? existingPayload?.faturaMes),
    externalRowHash: pickDefinedValue(
      tx?.payload?.externalRowHash,
      existingPayload?.externalRowHash
    ),
    planningType: pickDefinedValue(
      tx?.payload?.planningType,
      existingPayload?.planningType
    ),
    planningEndDate:
      tx?.payload?.planningEndDate !== undefined
        ? tx.payload.planningEndDate
        : existingPayload?.planningEndDate,
    installmentCurrent:
      tx?.payload?.installmentCurrent !== undefined
        ? tx.payload.installmentCurrent
        : existingPayload?.installmentCurrent,
    installmentTotal:
      tx?.payload?.installmentTotal !== undefined
        ? tx.payload.installmentTotal
        : existingPayload?.installmentTotal,
    importSource: pickDefinedValue(
      tx?.payload?.importSource,
      existingPayload?.importSource
    ),
  };
};

    await Promise.all(
      idsParaAtualizar.map(async (id) => {
        const tx = mapaEditadas.get(id);
        if (!tx) return;

        await updateTransactionById(id, userId, {
          valor: Number(tx.valor ?? 0),
          data: String(tx.data ?? ""),
          descricao: String(tx.descricao ?? ""),
          categoria:
            typeof tx.categoria === "string"
              ? tx.categoria
              : String(tx.categoria?.nome ?? ""),
          tag: String(tx.tag ?? ""),
          pago: !!tx.pago,
          payload: buildPayloadForEditUpdate(tx),
        });
      })
    );

    setTransacoes(listaEditada as any);

    const cardIdsToTouch = Array.from(
  new Set(
    (listaEditada ?? [])
      .filter((t: any) => {
        const currentId = String((t as any)?.id ?? "").trim();
        const currentRid = String(
          (t as any)?.recorrenciaId ?? (t as any)?.payload?.recorrenciaId ?? ""
        ).trim();

        const editingId = String((editingTransaction as any)?.id ?? "").trim();
        const editingRid = String(
          (editingTransaction as any)?.recorrenciaId ??
            (editingTransaction as any)?.payload?.recorrenciaId ??
            ""
        ).trim();

        if (currentId === editingId) return true;
        if (applyToAllRelated && editingRid && currentRid === editingRid) return true;
        if (cardDateTargetIds.has(currentId)) return true;

        return false;
      })
      .map((t: any) =>
        String(
          (t as any)?.tipo === "cartao_credito"
            ? (t as any)?.cartaoId ??
              (t as any)?.qualCartao ??
              (t as any)?.payload?.cartaoId ??
              (t as any)?.payload?.qualCartao ??
              ""
            : ""
        ).trim()
      )
      .filter(Boolean)
  )
);

for (const cardId of cardIdsToTouch) {
  await touchCardAndRefreshInState(cardId);
}

    setEditingTransaction(null);
    toastCompact("Alteração salva com sucesso.", "success");
  } catch (err) {
    console.error("ERRO AO SALVAR EDICAO:", err);
    toastCompact("Erro ao salvar edição no banco.", "error");
  } finally {
    setIsSavingEditingTransaction(false);
  }
};

const confirmDelete = (t: Transaction) => {
  // guarda a transação que o usuário clicou em excluir
  setDeletingTransaction(t);

  const normTid = (v: any) => String(v ?? "").trim().replace(/^tr_+/g, "");

  // para transferência, o agrupador correto é transferId
  const transferGroupId =
    typeof (t as any).transferId === "string" ? (t as any).transferId : "";

  // Detecta "Transferência" mesmo com/sem acento
  const catNorm = String((t as any).categoria ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  const isTransfer = catNorm === "transferencia" || catNorm.includes("transfer");

  // fallback: se por algum motivo não tiver transferId, segue fluxo padrão
  confirmarExclusao(false);
};

const getTogglePagoLockKey = (payload: any) => {
  const sourceIds = Array.isArray(payload?._sourceIds)
    ? payload._sourceIds
        .map((v: any) => String(v ?? "").trim())
        .filter(Boolean)
        .sort()
    : [];

  if (sourceIds.length) {
    return `source:${sourceIds.join("|")}`;
  }

  const linkedMovementId = String(
    payload?.payload?.linkedMovementId ?? payload?.linkedMovementId ?? ""
  ).trim();
  if (linkedMovementId) {
    return `pfpj:${linkedMovementId}`;
  }

  const transferId = String(payload?.transferId ?? "").trim();
  if (transferId) {
    return `transfer:${transferId}`;
  }

  const id = String(payload?.id ?? payload?.transactionId ?? "").trim();
  if (id) {
    return `tx:${id}`;
  }

  return "";
};

const isTogglePagoLocked = (payload: any) => {
  const key = getTogglePagoLockKey(payload);
  return !!key && togglePagoInFlightRef.current.has(key);
};

// ✅ INSERIDO AQUI (logo após o confirmDelete)
const togglePago = async (payload: any) => {
  const id = String(payload?.id ?? payload?.transactionId ?? "").trim();
  const sourceIds = Array.isArray((payload as any)?._sourceIds)
    ? (payload as any)._sourceIds.map((v: any) => String(v))
    : [];

  const txAtual = id
    ? transacoes.find((t: any) => String(t?.id) === id)
    : sourceIds.length
    ? transacoes.find((t: any) => sourceIds.includes(String(t?.id)))
    : null;

  if (!txAtual) return;

  const transferId = String(
    (payload as any)?.transferId ?? (txAtual as any)?.transferId ?? ""
  ).trim();

  const lockKey = getTogglePagoLockKey({
    ...(payload ?? {}),
    id: id || String((txAtual as any)?.id ?? ""),
    transferId,
    _sourceIds: sourceIds,
  });

  if (!lockKey) return;
  if (togglePagoInFlightRef.current.has(lockKey)) return;

  togglePagoInFlightRef.current.add(lockKey);

  try {
    const novoPago = !txAtual.pago;
    const linkedMovementId = String(
      (txAtual as any)?.payload?.linkedMovementId ??
        (payload as any)?.payload?.linkedMovementId ??
        (payload as any)?.linkedMovementId ??
        ""
    ).trim();
    const movementKind = String(
      (txAtual as any)?.payload?.movementKind ??
        (payload as any)?.payload?.movementKind ??
        (payload as any)?.movementKind ??
        ""
    ).trim();

    if (movementKind === "pf_pj" && linkedMovementId) {
      const userId = session?.user?.id;
      if (!userId) return;

      const relatedIds = new Set(
        transacoes
          .filter(
            (t: any) =>
              String(t?.payload?.movementKind ?? "").trim() === "pf_pj" &&
              String(t?.payload?.linkedMovementId ?? "").trim() === linkedMovementId
          )
          .map((t: any) => String(t?.id ?? ""))
          .filter(Boolean)
      );

      if (!relatedIds.size) {
        relatedIds.add(String(txAtual.id ?? ""));
      }

      await Promise.all(
        Array.from(relatedIds).map((relatedId) =>
          updateTransactionPago(String(relatedId), userId, novoPago)
        )
      );

      setTransacoes((prev: any[]) =>
        prev.map((t: any) =>
          relatedIds.has(String(t?.id ?? ""))
            ? { ...t, pago: novoPago }
            : t
        )
      );
      return;
    }

    if (transferId) {
      const userId = session?.user?.id;
      if (!userId) return;

      const relacionadas = transacoes.filter(
        (t: any) => String(t?.transferId ?? "").trim() === transferId
      );

      await Promise.all(
        relacionadas.map((t: any) =>
          updateTransactionPago(String(t?.id ?? ""), userId, novoPago)
        )
      );

      setTransacoes((prev: any[]) =>
        prev.map((t: any) =>
          String(t?.transferId ?? "").trim() === transferId
            ? { ...t, pago: novoPago }
            : t
        )
      );
      return;
    }

    const userId = session?.user?.id;
    if (!userId) return;

    await updateTransactionPago(id, userId, novoPago);

    setTransacoes((prev: any[]) =>
      prev.map((t: any) =>
        String(t?.id) === id ? { ...t, pago: novoPago } : t
      )
    );
  } catch (err) {
    console.error("ERRO AO ATUALIZAR PAGO:", err);
    toastCompact("Erro ao atualizar status do lançamento.", "error");
  } finally {
    togglePagoInFlightRef.current.delete(lockKey);
  }
};



const confirmarExclusao = async (apagarTodas: boolean) => {
  if (!deletingTransaction) return;

  try {
    const desc = deletingTransaction.descricao;
    const tx: any = deletingTransaction;

    const cardIdToTouch = String(
  tx?.tipo === "cartao_credito"
    ? tx?.cartaoId ??
      tx?.qualCartao ??
      tx?.payload?.cartaoId ??
      tx?.payload?.qualCartao ??
      ""
    : ""
).trim();

    const catNorm = String(tx?.categoria ?? "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");

    const isTransfer = catNorm === "transferencia" || catNorm.includes("transfer");
    const transferId = tx?.transferId;

    const parcelaAtualNum = Number(
  tx?.parcelaAtual ?? tx?.payload?.parcelaAtual ?? 0
);

const totalParcelasNum = Number(
  tx?.totalParcelas ?? tx?.payload?.totalParcelas ?? 0
);

const recorrenciaIdTx = String(
  tx?.recorrenciaId ?? tx?.payload?.recorrenciaId ?? ""
).trim();

const isCartaoParceladoComum =
  String(tx?.tipo ?? "") === "cartao_credito" &&
  !!recorrenciaIdTx &&
  totalParcelasNum > 1 &&
  parcelaAtualNum > 0;

  const isRecorrenciaComum = !!recorrenciaIdTx && !isCartaoParceladoComum;

       const alvoPagamento = (pagamentosFatura ?? []).find((p: any) => {
      const pId = String(p?.id ?? "");
      const pTxId = String(
        p?.transacaoId ??
          p?.transactionId ??
          p?.txId ??
          p?.idTransacao ??
          ""
      );

      const pagamentoId =
        tx?.pagamentoFaturaId ??
        tx?.faturaPaymentId ??
        tx?.meta?.pagamentoFaturaId ??
        tx?.meta?.faturaPaymentId ??
        null;

      if (pagamentoId && pId === String(pagamentoId)) return true;
      if (String(tx?.id ?? "") && pTxId === String(tx?.id ?? "")) return true;

      return false;
    });

    if (alvoPagamento) {
      const userId = session?.user?.id;
if (!userId) return;

await deleteInvoicePaymentById(String(alvoPagamento.id), userId);

      const alvoCartaoId = String((alvoPagamento as any)?.cartaoId ?? "").trim();
      const alvoCicloKey = String((alvoPagamento as any)?.cicloKey ?? "").trim();
      const statusManualPagoDoCiclo = (faturasStatusManual ?? []).some(
        (item: any) =>
          String(item?.cartaoId ?? "").trim() === alvoCartaoId &&
          String(item?.cicloKey ?? "").trim() === alvoCicloKey &&
          String(item?.statusManual ?? "").trim().toLowerCase() === "paga"
      );

      if (alvoCartaoId && alvoCicloKey && statusManualPagoDoCiclo) {
        await deleteInvoiceManualStatusByCycle(alvoCartaoId, alvoCicloKey, userId);
      }

      setPagamentosFatura((prev) =>
        (prev ?? []).filter(
          (p: any) => String(p?.id ?? "") !== String(alvoPagamento.id)
        )
      );

      if (alvoCartaoId && alvoCicloKey && statusManualPagoDoCiclo) {
        setFaturasStatusManual((prev: any[]) =>
          (Array.isArray(prev) ? prev : []).filter(
            (item: any) =>
              !(
                String(item?.cartaoId ?? "").trim() === alvoCartaoId &&
                String(item?.cicloKey ?? "").trim() === alvoCicloKey &&
                String(item?.statusManual ?? "").trim().toLowerCase() === "paga"
              )
          )
        );
      }
    }

    const targetTx =
      transacoes.find((t: any) => String(t?.id ?? "") === String(tx?.id ?? "")) ?? tx;
    const linkedMovementId = String(targetTx?.payload?.linkedMovementId ?? "").trim();
    const movementKind = String(targetTx?.payload?.movementKind ?? "").trim();
    const recurrenceId = String(
      targetTx?.payload?.recorrenciaId ??
        targetTx?.payload?.recurrenceId ??
        targetTx?.recorrenciaId ??
        ""
    ).trim();
    const targetDate = String(targetTx?.data ?? "").trim();

    if (movementKind === "pf_pj" && linkedMovementId) {
      const relatedIds = new Set<string>();

      if (apagarTodas && recurrenceId && targetDate) {
        transacoes
          .filter((t: any) => {
            const itemMovementKind = String(t?.payload?.movementKind ?? "").trim();
            const itemRecurrenceId = String(
              t?.payload?.recorrenciaId ??
                t?.payload?.recurrenceId ??
                t?.recorrenciaId ??
                ""
            ).trim();
            const itemDate = String(t?.data ?? "").trim();

            return (
              itemMovementKind === "pf_pj" &&
              itemRecurrenceId === recurrenceId &&
              itemDate >= targetDate
            );
          })
          .forEach((t: any) => {
            const id = String(t?.id ?? "").trim();
            if (id) relatedIds.add(id);
          });
      } else {
        transacoes
          .filter(
            (t: any) =>
              String(t?.payload?.movementKind ?? "").trim() === "pf_pj" &&
              String(t?.payload?.linkedMovementId ?? "").trim() === linkedMovementId
          )
          .forEach((t: any) => {
            const id = String(t?.id ?? "").trim();
            if (id) relatedIds.add(id);
          });
      }

      const targetId = String(targetTx?.id ?? "").trim();
      if (targetId) relatedIds.add(targetId);

      const userId = session?.user?.id;
      if (!userId) return;

      await Promise.all(
        Array.from(relatedIds).map((relatedId) =>
          deleteTransactionById(String(relatedId), userId)
        )
      );

      setTransacoes((prev: any[]) =>
        prev.filter((t: any) => !relatedIds.has(String(t?.id ?? "")))
      );

      if (cardIdToTouch) {
        await touchCardAndRefreshInState(cardIdToTouch);
      }

      setDeletingTransaction(null);
      toastCompact(
        apagarTodas && recurrenceId && targetDate
          ? "Movimento PF/PJ e próximos excluídos."
          : "Movimento PF/PJ excluído.",
        "success"
      );
      return;
    }

    if (isTransfer && transferId) {
      const relacionadas = transacoes.filter(
        (t: any) => String(t?.transferId ?? "") === String(transferId)
      );

const userId = session?.user?.id;
if (!userId) return;

await Promise.all(
  relacionadas.map((t: any) =>
    deleteTransactionById(String(t.id), userId)
  )
);

      setTransacoes((prev: any[]) =>
        prev.filter((t: any) => String((t as any)?.transferId) !== String(transferId))
      );

      setDeletingTransaction(null);
      toastCompact("Transferência excluída (entrada e saída).", "success");
      return;
    }

const apagarEmDiante =
  (apagarTodas && !!deletingTransaction.recorrenciaId) || isCartaoParceladoComum;

if (apagarEmDiante && recorrenciaIdTx) {
  const relacionadas = transacoes.filter((t: any) => {
    const recorrenciaIdItem = String(
      (t as any)?.recorrenciaId ?? (t as any)?.payload?.recorrenciaId ?? ""
    ).trim();

    if (recorrenciaIdItem !== recorrenciaIdTx) return false;

    const tParcelaAtual = Number(
      (t as any)?.parcelaAtual ?? (t as any)?.payload?.parcelaAtual ?? 0
    );

    if (isCartaoParceladoComum && parcelaAtualNum > 0 && tParcelaAtual > 0) {
      return tParcelaAtual >= parcelaAtualNum;
    }

    return String(t.data ?? "") >= String(deletingTransaction.data ?? "");
  });

 const userId = session?.user?.id;
if (!userId) return;

await Promise.all(
  relacionadas.map((t: any) =>
    deleteTransactionById(String(t.id), userId)
  )
);

  setTransacoes((prev) =>
  prev.filter((t: any) => {
    const recorrenciaIdItem = String(
      (t as any)?.recorrenciaId ?? (t as any)?.payload?.recorrenciaId ?? ""
    ).trim();

    if (recorrenciaIdItem !== recorrenciaIdTx) return true;
      const tParcelaAtual = Number(
        (t as any)?.parcelaAtual ?? (t as any)?.payload?.parcelaAtual ?? 0
      );

      if (isCartaoParceladoComum && parcelaAtualNum > 0 && tParcelaAtual > 0) {
        return tParcelaAtual < parcelaAtualNum;
      }

      return String(t.data ?? "") < String(deletingTransaction.data ?? "");
    })
  );

  if (cardIdToTouch) {
  await touchCardAndRefreshInState(cardIdToTouch);
}

  toastCompact(`Parcelamento atualizado: "${desc}".`, "success");
} else {
      const userId = session?.user?.id;
if (!userId) return;

await deleteTransactionById(String(deletingTransaction.id), userId);

      setTransacoes((prev) =>
        prev.filter((t) => String(t.id) !== String(deletingTransaction.id))
      );

      if (cardIdToTouch) {
  await touchCardAndRefreshInState(cardIdToTouch);
}
      toastCompact(`Lançamento excluído: "${desc}".`, "success");
    }

    setDeletingTransaction(null);
  } catch (err) {
    console.error("ERRO AO EXCLUIR LANCAMENTO:", err);
    toastCompact("Erro ao excluir lançamento no banco.", "error");
  }
};

  // --- Categorias ---
  type CategoriaKey = "receita" | "despesa";

const adicionarCategoria = async () => {
  const nome = inputNovaCat.trim();

  if (!nome) return;

  if (
    formTipo !== "receita" &&
    formTipo !== "despesa" &&
    formTipo !== "cartao_credito" &&
    formTipo !== "transferencia"
  ) {
    return;
  }

const userId = session?.user?.id;

  // Resolve profile id depending on context. For transfers, use the account related to the modal target.
  let profileIdResolved = "";

  if (formTipo === "cartao_credito") {
    profileIdResolved = String(
      creditCards.find((c: any) => String(c?.id ?? "") === String(selectedCreditCardId ?? ""))?.perfil ??
        activeProfileId ??
        ""
    )
      .trim()
      .toLowerCase();
  } else if (formTipo === "transferencia" && modalCategoriaTargetTipo) {
    const targetAccountId =
      modalCategoriaTargetTipo === "despesa" ? formContaOrigem : formContaDestino;

    profileIdResolved = String(
      profiles.find((p: any) => String(p?.id ?? "") === String(targetAccountId ?? ""))?.perfilConta ?? activeProfileId ?? ""
    )
      .trim()
      .toLowerCase();
  } else {
    profileIdResolved = String(
      profiles.find((p: any) => String(p?.id ?? "") === String(formQualCartao ?? ""))?.perfilConta ?? activeProfileId ?? ""
    )
      .trim()
      .toLowerCase();
  }

if (!userId) {
  toastCompact("Sessão inválida para salvar categoria.", "error");
  return;
}

if (!profileIdResolved) {
  toastCompact("Selecione uma conta antes de criar categoria.", "info");
  return;
}

  // Determine category group: when modalCategoriaTargetTipo is set use it, otherwise fallback to formTipo
  const key = (formTipo === "cartao_credito"
    ? "despesa"
    : formTipo === "transferencia" && modalCategoriaTargetTipo
    ? modalCategoriaTargetTipo
    : formTipo) as "receita" | "despesa";

  const listaAtual = categorias[key] ?? [];
  const exists = listaAtual.some(
    (item) => item.trim().toLowerCase() === nome.toLowerCase()
  );

  if (exists) {
    if (formTipo === "transferencia" && modalCategoriaTargetTipo) {
      if (modalCategoriaTargetTipo === "despesa") setFormCatTransferenciaOrigem(nome);
      else setFormCatTransferenciaDestino(nome);
    } else {
      setFormCat(nome);
    }

    setInputNovaCat("");
    setShowModalCategoria(false);
    return;
  }

  try {
await insertUserCategory({
  userId,
  profileId: profileIdResolved,
  tipo: key,
  nome,
});

    setCategorias((prev: Categories) => {
      const lista = prev[key] ?? [];
      return {
        ...prev,
        [key]: [...lista, nome].sort((a, b) => a.localeCompare(b, "pt-BR")),
      };
    });

    if (formTipo === "transferencia" && modalCategoriaTargetTipo) {
      if (modalCategoriaTargetTipo === "despesa") setFormCatTransferenciaOrigem(nome);
      else setFormCatTransferenciaDestino(nome);
    } else {
      setFormCat(nome);
    }
    setInputNovaCat("");
    setShowModalCategoria(false);
    toastCompact("Categoria adicionada.", "success");
  } catch (err) {
    console.error("ERRO AO ADICIONAR CATEGORIA:", err);
    toastCompact("Erro ao salvar categoria no banco.", "error");
  }
};

const removerCategoria = async (
  tipo: "despesa" | "receita",
  valueOrIndex: string | number
) => {
  const listaAtual = [...(categorias[tipo] ?? [])];

  let nomeAlvo = "";

  if (typeof valueOrIndex === "number") {
    nomeAlvo = String(listaAtual[valueOrIndex] ?? "").trim();
  } else {
    nomeAlvo = String(valueOrIndex ?? "").trim();
  }

  if (!nomeAlvo) return;

const userId = session?.user?.id;

const transferCategoryAccountId =
  formTipo === "transferencia"
    ? tipo === "despesa"
      ? formContaOrigem
      : formContaDestino
    : formQualCartao;

const profileIdResolved = String(
  formTipo === "cartao_credito"
    ? (
        creditCards.find(
          (c: any) =>
            String(c?.id ?? "") ===
            String(selectedCreditCardId ?? formQualCartao ?? "")
        )?.perfil ??
        activeProfileId ??
        ""
      )
    : (
profiles.find(
  (p: any) => String(p?.id ?? "") === String(transferCategoryAccountId ?? "")
)?.perfilConta ??
activeProfileId ??
""
      )
)
  .trim()
  .toLowerCase();

const currentAccountId = String(transferCategoryAccountId ?? "").trim();
const currentCardProfile = String(
  creditCards.find(
    (c: any) =>
      String(c?.id ?? "") === String(selectedCreditCardId ?? formQualCartao ?? "")
  )?.perfil ?? ""
)
  .trim()
  .toLowerCase();

const profileIdCandidates = Array.from(
  new Set(
    [
      profileIdResolved,
      currentAccountId,
      formTipo === "cartao_credito" ? currentCardProfile : "",
      String(activeProfileId ?? "").trim(),
    ].filter(Boolean)
  )
);

if (!userId) {
  toastCompact("Sessão inválida para remover categoria.", "error");
  return;
}

if (profileIdCandidates.length === 0) {
  if (formTipo === "transferencia") {
    const sideLabel = tipo === "despesa" ? "origem" : "destino";
    toastCompact(`Selecione a conta de ${sideLabel} antes de remover categoria.`, "info");
  } else {
    toastCompact("Selecione uma conta antes de remover categoria.", "info");
  }
  return;
}

const confirmou = await new Promise<boolean>((resolve) => {
  abrirConfirmacao({
    title: "Remover categoria",
    message: `Tem certeza que deseja excluir a categoria "${nomeAlvo}"? Essa ação não apaga lançamentos já criados, mas remove a categoria da sua lista.`,
    confirmText: "Remover",
    cancelText: "Cancelar",
    onConfirm: () => {
      resolve(true);
      fecharConfirmacao();
    },
    onCancel: () => {
      resolve(false);
      fecharConfirmacao();
    },
});
  });

if (!confirmou) {
  return;
}

  try {
let removeu = false;
let ultimoErro: unknown = null;

for (const profileIdCandidate of profileIdCandidates) {
  try {
    await deleteUserCategory({
      userId,
      profileId: profileIdCandidate,
      tipo,
      nome: nomeAlvo,
    });
    removeu = true;
    break;
  } catch (err) {
    if (err instanceof UserCategoryNotFoundError) {
      ultimoErro = err;
      continue;
    }

    throw err;
  }
}

if (!removeu) {
  throw (
    ultimoErro ??
    new UserCategoryNotFoundError({
      userId: String(userId),
      profileId: profileIdCandidates[0] ?? "",
      tipo,
      nome: nomeAlvo,
    })
  );
}

    setCategorias((prev: Categories) => {
      const lista = [...(prev[tipo] ?? [])].filter(
        (item) => item.trim().toLowerCase() !== nomeAlvo.toLowerCase()
      );

      return { ...prev, [tipo]: lista };
    });

    if (String(formCat ?? "").trim().toLowerCase() === nomeAlvo.toLowerCase()) {
      setFormCat("");
    }

    if (tipo === "despesa" && String(formCatTransferenciaOrigem ?? "").trim().toLowerCase() === nomeAlvo.toLowerCase()) {
      setFormCatTransferenciaOrigem("");
    }

    if (tipo === "receita" && String(formCatTransferenciaDestino ?? "").trim().toLowerCase() === nomeAlvo.toLowerCase()) {
      setFormCatTransferenciaDestino("");
    }

    toastCompact("Categoria removida.", "success");
  } catch (err) {
    console.error("ERRO AO REMOVER CATEGORIA:", err);

    if (err instanceof UserCategoryNotFoundError) {
      toastCompact(
        "Categoria não encontrada neste perfil/conta. Ela pode ter sido criada em um escopo antigo.",
        "error"
      );
      return;
    }

    toastCompact("Erro ao remover categoria do banco.", "error");
  }
};

// --- Métodos / Cartões ---
const removerMetodo = (index: number) => {
  const nome = metodosPagamento.credito[index];
  if (!nome) return;

  confirm({
    title: "Remover banco/cartão",
    message: `Remover "${nome}"?`,
    confirmText: "Remover",
    cancelText: "Cancelar",
  }).then((ok) => {
    if (!ok) return;

    const nomeLower = nome.toLowerCase();

    setMetodosPagamento((prev: PaymentMethods) => {
      const newCredito = [...prev.credito];
      newCredito.splice(index, 1);

      const newDebito = prev.debito.filter((d: string) => d.toLowerCase() !== nomeLower);


      return {
        credito: newCredito,
        debito: newDebito,
      };
    });

    if (formQualCartao === nome) setFormQualCartao("");
    toastCompact(`"${nome}" removido.`, "success");
  });
};

const adicionarCartao = () => {
  const novo = inputNovoCartao.trim();

  if (!novo) {
    toastCompact("Digite o nome do banco/cartão.", "error");
    return;
  }

  const novoLower = novo.toLowerCase();

 const jaExiste = metodosPagamento.credito.some((c: string) => c.toLowerCase() === novoLower);

  if (jaExiste) {
    toastCompact("Esse banco/cartão já existe.", "info");
    return;
  }

  setMetodosPagamento((prev: PaymentMethods) => ({
    credito: [...prev.credito, novo],
    debito: [...prev.debito, novo],
  }));

  setFormQualCartao(novo);
  setInputNovoCartao("");
  setShowModalMetodo(false);

  toastCompact(`"${novo}" adicionado.`, "success");
};

const resolveProfileId = (val: any) => {
  const s = String(val || "");
  const p = profiles.find((x) => String(x.id) === s || String(x.name) === s);
  return p ? String(p.id) : s; // fallback: usa o próprio valor
};

const isSameAccount = (a: any, b: any) => {
  return resolveProfileId(a) === resolveProfileId(b);
};

function dedupeById<T extends { id: string }>(arr: T[]): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const item of arr) {
    const id = String(item.id);
    if (seen.has(id)) continue;
    seen.add(id);
    out.push(item);
  }
  return out;
}
function getCardCycleMonthFromDate(
  dataISO: string,
  diaFechamento: number,
  diaVencimento?: number
) {
  const dt = new Date(`${dataISO}T12:00:00`);
  if (Number.isNaN(dt.getTime())) return getHojeLocal().slice(0, 7);

const dia = dt.getDate();
const fechamento = Math.max(1, Math.min(31, Number(diaFechamento ?? 1)));
const vencimento = Math.max(1, Math.min(31, Number(diaVencimento ?? 1)));
const fechamentoEfetivo = Math.min(
  fechamento,
  new Date(dt.getFullYear(), dt.getMonth() + 1, 0).getDate()
);
const invoiceStartOffset = vencimento > fechamento ? 0 : 1;

  const base = new Date(dt.getFullYear(), dt.getMonth(), 1, 12, 0, 0, 0);

  // Regra correta:
  // - antes do dia de fechamento: permanece na fatura atual
  // - no dia do fechamento ou depois: vai para a próxima fatura
  if (dia > fechamentoEfetivo) {
    base.setMonth(base.getMonth() + 1);
  }
base.setMonth(base.getMonth() + invoiceStartOffset);
  return `${base.getFullYear()}-${String(base.getMonth() + 1).padStart(2, "0")}`;
};

function makeCardCycleDate(year: number, monthIndex0: number, day: number) {
  const lastDay = new Date(year, monthIndex0 + 1, 0).getDate();
  const safeDay = Math.max(1, Math.min(Number(day || 1), lastDay));
  return new Date(year, monthIndex0, safeDay, 12, 0, 0, 0);
}

function formatCardDateOnlyISO(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate()
  ).padStart(2, "0")}`;
}

function getCardInvoiceCycleDatesFromMonth(
  cycleYm: string,
  diaFechamento: number,
  diaVencimento?: number
) {
  const [anoStr, mesStr] = String(cycleYm ?? "").split("-");
  const ano = Number(anoStr);
  const mes = Number(mesStr);
  if (!ano || !mes) return null;

  const fechamento = Math.max(1, Math.min(31, Number(diaFechamento ?? 1)));
  const vencimento = Math.max(1, Math.min(31, Number(diaVencimento ?? 1)));
  const fechamentoOffsetMesFatura = vencimento > fechamento ? 0 : -1;

  const cycleEnd = makeCardCycleDate(
    ano,
    mes - 1 + fechamentoOffsetMesFatura,
    fechamento
  );
  cycleEnd.setHours(23, 59, 59, 999);

  const previousCycleEnd = makeCardCycleDate(
    cycleEnd.getFullYear(),
    cycleEnd.getMonth() - 1,
    fechamento
  );
  const cycleStart = new Date(
    previousCycleEnd.getFullYear(),
    previousCycleEnd.getMonth(),
    previousCycleEnd.getDate() + 1,
    0,
    0,
    0,
    0
  );

  const dueDate = makeCardCycleDate(ano, mes - 1, vencimento);
  dueDate.setHours(0, 0, 0, 0);

  return { cycleStart, cycleEnd, dueDate };
}

// --- Add Transaction (com suporte simples a transferencia/cartao_credito) ---
const handleAddTransaction = async (draft?: {
  description: string;
  amount: string;
}) => {
  if (addTxLockRef.current) return;
  addTxLockRef.current = true;
  setIsSubmittingTransaction(true);

  try {
    const submittedDescription = draft?.description ?? formDesc;
    const submittedAmount = draft?.amount ?? formValor;
    const valorNum = extrairValorMoeda(submittedAmount);

if (!String(submittedDescription ?? "").trim()) {
  toastCompact("Por favor, preencha a descrição do lançamento.", "error");
  return;
}

    if (!valorNum) {
      toastCompact("Por favor, preencha o valor.", "error");
      return;
    }
if (!session?.user?.id) {
  toastCompact("Sessão inválida para salvar lançamento.", "error");
  return;
}

const salvarNoSupabase = async (items: Transaction[]) => {
  const createdRows = await Promise.all(
    items.map((tx: any) =>
      insertTransaction({
        user_id: session.user.id,
        tipo: tx.tipo,
        valor: Number(tx.valor ?? 0),
        data: String(tx.data ?? ""),
        descricao: String(tx.descricao ?? ""),
        categoria:
          typeof tx.categoria === "string"
            ? tx.categoria
            : String(tx.categoria?.nome ?? ""),
        tag: String(tx.tag ?? ""),
        pago: !!tx.pago,

        conta_id: tx.contaId ? String(tx.contaId) : null,
        conta_origem_id: tx.contaOrigemId ? String(tx.contaOrigemId) : null,
        conta_destino_id: tx.contaDestinoId ? String(tx.contaDestinoId) : null,
cartao_id: tx.cartaoId ? String(tx.cartaoId) : null,

        transfer_from_id: String(tx.transferFromId ?? ""),
        transfer_to_id: String(tx.transferToId ?? ""),
        qual_conta: String(tx.qualConta ?? tx.qualCartao ?? tx.contaId ?? ""),
        criado_em: Number(tx.criadoEm ?? Date.now()),

payload: {
  ...(tx.payload && typeof tx.payload === "object" ? tx.payload : {}),
  metodoPagamento: tx.metodoPagamento ?? "",
  tipoGasto: tx.tipoGasto ?? "",
  recorrenciaId: tx.recorrenciaId ?? "",
  isRecorrente: !!tx.isRecorrente,

  recurrenceKind: tx.recurrenceKind ?? "",
  recurrenceWindowMonths: tx.recurrenceWindowMonths ?? null,
  recurrenceOriginDate: tx.recurrenceOriginDate ?? "",
  recurrenceWindowStart: tx.recurrenceWindowStart ?? "",
  recurrenceWindowEnd: tx.recurrenceWindowEnd ?? "",
  recurrenceStatus: tx.recurrenceStatus ?? "",
  recurrenceRenewalDecision: tx.recurrenceRenewalDecision ?? "",
  recurrenceDismissedAt: tx.recurrenceDismissedAt ?? "",
  recurrenceCanceledAt: tx.recurrenceCanceledAt ?? "",
  recurrenceLastActionAt: tx.recurrenceLastActionAt ?? "",

  contraParte: tx.contraParte ?? "",
  transferId: tx.transferId ?? "",
  observacoes: tx.observacoes ?? "",
  parcelaAtual: tx.parcelaAtual ?? null,
  totalParcelas: tx.totalParcelas ?? null,
  qualCartao: String(tx.qualCartao ?? ""),
  faturaMes:
    tx.tipo === "cartao_credito"
      ? normalizeInvoiceMonthKey(tx.faturaMes ?? tx?.payload?.faturaMes) ||
        getFaturaMesByCartaoId(
          String(tx.data ?? ""),
          String(tx.cartaoId ?? tx?.payload?.cartaoId ?? "")
        )
      : normalizeInvoiceMonthKey(tx.faturaMes ?? tx?.payload?.faturaMes),
},
      })
    )
  );

 const mappedRows = createdRows.map(mapTransactionRowToApp);

const cardIdsToTouch = Array.from(
  new Set(
    mappedRows
      .map((tx: any) =>
        String(
          tx?.tipo === "cartao_credito"
            ? tx?.cartaoId ??
              tx?.qualCartao ??
              tx?.payload?.cartaoId ??
              tx?.payload?.qualCartao ??
              ""
            : ""
        ).trim()
      )
      .filter(Boolean)
  )
);

for (const cardId of cardIdsToTouch) {
  await touchCardAndRefreshInState(cardId);
}

return mappedRows;
};
    // =========================
    // TRANSFERÊNCIA
    // =========================
    if (formTipo === "transferencia") {
      if (!formContaOrigem || !formContaDestino) {
        toastCompact("Selecione a conta origem e a conta destino.", "error");
        return;
      }

      if (isSameAccount(formContaOrigem, formContaDestino)) {
        toastCompact("Conta origem e destino não podem ser a mesma.", "error");
        return;
      }

const contaOrigemProfile = profiles.find((p) => String(p.id) === String(formContaOrigem));
const contaDestinoProfile = profiles.find((p) => String(p.id) === String(formContaDestino));

const origemNome =
  `${String((contaOrigemProfile as any)?.name ?? (contaOrigemProfile as any)?.nome ?? "Origem").trim()} • ${
    String((contaOrigemProfile as any)?.perfilConta ?? "").trim().toUpperCase() === "PJ" ? "PJ" : "PF"
  }`;

const destinoNome =
  `${String((contaDestinoProfile as any)?.name ?? (contaDestinoProfile as any)?.nome ?? "Destino").trim()} • ${
    String((contaDestinoProfile as any)?.perfilConta ?? "").trim().toUpperCase() === "PJ" ? "PJ" : "PF"
  }`;

const origemId = String(contaOrigemProfile?.id ?? formContaOrigem ?? "");
const destinoId = String(contaDestinoProfile?.id ?? formContaDestino ?? "");

      // ✅ usa a descrição digitada; se vier vazia, cai no fallback
      const descDigitada = (submittedDescription || "").trim();
      const descFinal = descDigitada || `Transferência ${origemNome} → ${destinoNome}`;

      const origemPerfil =
        String((contaOrigemProfile as any)?.perfilConta ?? "PF")
          .trim()
          .toUpperCase() === "PJ"
          ? "PJ"
          : "PF";
      const destinoPerfil =
        String((contaDestinoProfile as any)?.perfilConta ?? "PF")
          .trim()
          .toUpperCase() === "PJ"
          ? "PJ"
          : "PF";

      const hoje = new Date().toISOString().slice(0, 10);
      const transferenciaPagoInicial = formData <= hoje ? formPago : false;

      if (origemPerfil !== destinoPerfil) {
        const categoriaSaida =
          String(formCatTransferenciaOrigem ?? "").trim() || "Movimento PF/PJ";
        const categoriaEntrada =
          String(formCatTransferenciaDestino ?? "").trim() || "Movimento PF/PJ";
        const isRecorrentePfPj = prazoMode === "com_prazo" || prazoMode === "sem_prazo";
        const tipoGastoPfPj = isRecorrentePfPj ? "fixo" : "Variável";

        if (!isRecorrentePfPj) {
          const linkedMovementId = newId("mov");

          const saida: any = {
            id: newId("tx"),
            tipo: "despesa",
            descricao: descFinal,
            valor: -Math.abs(valorNum),
            data: formData,
            categoria: categoriaSaida,
            pago: transferenciaPagoInicial,

            profileId: origemId,
            contaId: origemId,
            qualConta: origemId,
            tipoGasto: tipoGastoPfPj,

            payload: {
              movementKind: "pf_pj",
              tipoGasto: tipoGastoPfPj,
              linkedMovementId,
              linkedMovementDirection: "saida",
              originAccountId: origemId,
              destinationAccountId: destinoId,
              originProfileKind: origemPerfil,
              destinationProfileKind: destinoPerfil,
            },
          };

          const entrada: any = {
            id: newId("tx"),
            tipo: "receita",
            descricao: descFinal,
            valor: Math.abs(valorNum),
            data: formData,
            categoria: categoriaEntrada,
            pago: transferenciaPagoInicial,

            profileId: destinoId,
            contaId: destinoId,
            qualConta: destinoId,
            tipoGasto: tipoGastoPfPj,

            payload: {
              movementKind: "pf_pj",
              tipoGasto: tipoGastoPfPj,
              linkedMovementId,
              linkedMovementDirection: "entrada",
              originAccountId: origemId,
              destinationAccountId: destinoId,
              originProfileKind: origemPerfil,
              destinationProfileKind: destinoPerfil,
            },
          };

          const criadas = await salvarNoSupabase([saida, entrada]);
          setTransacoes((prev) => [...prev, ...(criadas as any)]);

          setFormDesc("");
          setFormValor("0,00");
          // Mantém origem e destino selecionados para o próximo lançamento.
          setFormCat("");
          setFormCatTransferenciaOrigem("");
          setFormCatTransferenciaDestino("");
          setFormTipoGasto("");
          setPrazoMode(null);
          setIsParceladoMode(null);
          setCcIsParceladoMode(null);
          setFormParcelas(2);
          setFormDataTerminoFixa(getHojeLocal());

          toastCompact("Movimento PF/PJ registrado.", "success");
          return;
        }

        if (prazoMode === "com_prazo" && !formDataTerminoFixa) {
          toastCompact("Selecione a data final da recorrência para continuar.", "error");
          return;
        }

        const dataInicio = new Date(formData + "T12:00:00");
        let mesesParaGerar = 12;

        if (prazoMode === "sem_prazo") {
          mesesParaGerar = SEM_PRAZO_MESES;
        } else {
          const dataFim = new Date(formDataTerminoFixa + "T12:00:00");
          const diffAnos = dataFim.getFullYear() - dataInicio.getFullYear();
          const diffMeses = dataFim.getMonth() - dataInicio.getMonth();
          const mesesEntreDatas = diffAnos * 12 + diffMeses;
          mesesParaGerar = Math.max(1, mesesEntreDatas + 1);
        }

        const recurrenceId = `rec_${Date.now()}`;
        const windowStart = formData;
        const windowEnd = addMonthsToIsoDate(formData, mesesParaGerar - 1);
        const semPrazoMeta =
          prazoMode === "sem_prazo"
            ? buildSemPrazoMeta({
                originDate: formData,
                windowStart,
                windowEnd,
              })
            : null;

        const mesesCriados: any[] = [];

        for (let i = 0; i < mesesParaGerar; i++) {
          const d = new Date(dataInicio);
          d.setMonth(dataInicio.getMonth() + i);
          const dataIso = d.toISOString().split("T")[0];
          const linkedMovementId = newId("mov");
          const pagoMes = i === 0 ? transferenciaPagoInicial : false;

          mesesCriados.push({
            id: newId("tx"),
            tipo: "despesa",
            descricao: descFinal,
            valor: -Math.abs(valorNum),
            data: dataIso,
            categoria: categoriaSaida,
            pago: pagoMes,
            profileId: origemId,
            contaId: origemId,
            qualConta: origemId,
            tipoGasto: tipoGastoPfPj,
            isRecorrente: true,
            recorrenciaId: recurrenceId,
            payload: {
              movementKind: "pf_pj",
              tipoGasto: tipoGastoPfPj,
              linkedMovementId,
              linkedMovementDirection: "saida",
              originAccountId: origemId,
              destinationAccountId: destinoId,
              originProfileKind: origemPerfil,
              destinationProfileKind: destinoPerfil,
              recorrenciaId: recurrenceId,
              ...(semPrazoMeta ?? {}),
            },
          });

          mesesCriados.push({
            id: newId("tx"),
            tipo: "receita",
            descricao: descFinal,
            valor: Math.abs(valorNum),
            data: dataIso,
            categoria: categoriaEntrada,
            pago: pagoMes,
            profileId: destinoId,
            contaId: destinoId,
            qualConta: destinoId,
            tipoGasto: tipoGastoPfPj,
            isRecorrente: true,
            recorrenciaId: recurrenceId,
            payload: {
              movementKind: "pf_pj",
              tipoGasto: tipoGastoPfPj,
              linkedMovementId,
              linkedMovementDirection: "entrada",
              originAccountId: origemId,
              destinationAccountId: destinoId,
              originProfileKind: origemPerfil,
              destinationProfileKind: destinoPerfil,
              recorrenciaId: recurrenceId,
              ...(semPrazoMeta ?? {}),
            },
          });
        }

        const criadas = await salvarNoSupabase(mesesCriados);
        setTransacoes((prev) => [...prev, ...(criadas as any)]);

        setFormDesc("");
        setFormValor("0,00");
        // Mantém origem e destino selecionados para o próximo lançamento.
        setFormCat("");
        setFormCatTransferenciaOrigem("");
        setFormCatTransferenciaDestino("");
        setFormTipoGasto("");
        setPrazoMode(null);
        setIsParceladoMode(null);
        setCcIsParceladoMode(null);
        setFormParcelas(2);
        setFormDataTerminoFixa(getHojeLocal());

        toastCompact("Par PF/PJ recorrente registrado.", "success");
        return;
      }

      const transferId = newId("tr");

      const normalizeTid = (v: any) => String(v ?? "").trim().replace(/^tr_+/g, "");
      const tid = normalizeTid(transferId);

      // saída (negativa) na origem
      const saida: Transaction = {
        id: newId("tx"),
        tipo: "despesa" as any,
        descricao: descFinal,
        valor: -Math.abs(valorNum),
        data: formData,
        categoria: "Transferência",
        pago: transferenciaPagoInicial,

        profileId: origemId as any,
        contaId: origemId as any,
        qualConta: origemId as any,

        transferId: tid as any,
        transferFromId: origemId as any,
        transferToId: destinoId as any,
        contraParte: destinoNome as any,

        // pra filtro/UI
        contaOrigemId: origemId as any,
        contaDestinoId: destinoId as any,
      } as any;

      // entrada (positiva) no destino
      const entrada: Transaction = {
        id: newId("tx"),
        tipo: "receita" as any,
        descricao: descFinal,
        valor: Math.abs(valorNum),
        data: formData,
        categoria: "Transferência",
        pago: transferenciaPagoInicial,

        profileId: destinoId as any,
        contaId: destinoId as any,
        qualConta: destinoId as any,

        transferId: tid as any,
        transferFromId: origemId as any,
        transferToId: destinoId as any,
        contraParte: origemNome as any,

        // pra filtro/UI
        contaOrigemId: origemId as any,
        contaDestinoId: destinoId as any,
      } as any;

      const criadas = await salvarNoSupabase([saida, entrada]);
      setTransacoes((prev) => [...prev, ...(criadas as any)]);

      // ✅ resetar campos do formulário (transfer)
      setFormDesc("");
      setFormValor("0,00");
      // Mantém origem e destino selecionados para o próximo lançamento.

      toastCompact("Transferência registrada.", "success");
      return;
    }

       // =========================
    // CARTÃO DE CRÉDITO
    // =========================
    if (formTipo === "cartao_credito") {
      const desc = (submittedDescription || "").trim();
      const tagCC = (formTagCC || "").trim();

      if (!desc) {
        toastCompact("Por favor, preencha a descrição do lançamento.", "error");
        return;
      }

      if (!valorNum) {
        toastCompact("Por favor, preencha o valor.", "error");
        return;
      }

      if (!formData) {
        toastCompact("Por favor, selecione a data.", "error");
        return;
      }

      if (!selectedCreditCardId) {
        toastCompact("Selecione o cartão.", "error");
        return;
      }

      const selectedCard = (creditCards || []).find(
        (c: any) =>
          String(c?.id ?? c?.cardId ?? "") === String(selectedCreditCardId)
      );

      const cardAny: any = selectedCard as any;
      const contaIdDoCartao = String(
        cardAny?.contaPaganteId ??
          cardAny?.contaId ??
          cardAny?.profileId ??
          cardAny?.accountId ??
          ""
      ).trim();

      const ehParcelado = ccIsParceladoMode === true;
      const ehFixo = !ehParcelado && String(formTipoGasto) === "Fixo";

      if (ccIsParceladoMode === null) {
  toastCompact(
    "Por favor, selecione se o pagamento é À vista ou Parcelado.",
    "error"
  );
  return;
}

      if (ehParcelado) {
        const parcelas = Number(formParcelas || 0);
        if (!Number.isFinite(parcelas) || parcelas < 2) {
          toastCompact(
            "Informe a quantidade de parcelas (mínimo 2).",
            "error"
          );
          return;
        }
      }

      if (!ehParcelado && !formTipoGasto) {
        toastCompact(
          "Por favor, selecione o tipo de gasto (Fixo ou Variável).",
          "error"
        );
        return;
      }

      // helper: soma meses sem “pular” mês quando o dia não existe (ex: 31)

      const addMonthsSafe = (date: Date, monthsToAdd: number) => {
        const y = date.getFullYear();
        const m = date.getMonth();
        const d = date.getDate();

        const lastDayTarget = new Date(y, m + monthsToAdd + 1, 0).getDate();
        const day = Math.min(d, lastDayTarget);

        return new Date(y, m + monthsToAdd, day, 12, 0, 0, 0);
      };

      if (ehFixo && prazoMode === null) {
        toastCompact("Selecione 'Com prazo' ou 'Sem prazo' para continuar.", "error");
        return;
      }

      if (ehFixo && prazoMode === "com_prazo" && !formDataTerminoFixa) {
        toastCompact("Selecione a data final (Último lançamento em:).", "error");
        return;
      }

      const baseDate = new Date(`${formData}T12:00:00`);
      const descBase = desc || "Compra no cartão";
      const rawCat: any = formCat;

      const categoriaBase =
        (typeof rawCat === "string"
          ? rawCat
          : rawCat?.nome ?? rawCat?.name ?? rawCat?.label ?? rawCat?.titulo ?? rawCat?.value) ?? "";

      const total = Math.abs(valorNum);
      const getFaturaMesTx = (dataIso: string) =>
getCardCycleMonthFromDate(
  dataIso,
  Number(selectedCard?.diaFechamento ?? 1),
  Number(selectedCard?.diaVencimento ?? 1)
)

      const makeId = (suffix: string) => {
        try {
          // @ts-ignore
          return typeof newId === "function" ? newId("cc") : `${Date.now()}_${suffix}`;
        } catch {
          return `${Date.now()}_${suffix}`;
        }
      };

      const novos: Transaction[] = [];

      // 1) PARCELADO
      if (ehParcelado) {
        const parcelas = Math.max(2, Number(formParcelas || 2));
        const valorParcela = total / parcelas;
        const recorrenciaId = `cc_parc_${selectedCreditCardId}_${Date.now()}`;

        for (let i = 0; i < parcelas; i++) {
          const d = addMonthsSafe(baseDate, i);

novos.push({
  id: makeId(`parc_${i}`),
  tipo: "cartao_credito",
  criadoEm: Date.now(),
  descricao: `${descBase} (${i + 1}/${parcelas})`,
  valor: -Math.abs(valorParcela),
  data: d.toISOString().split("T")[0],
  faturaMes: getFaturaMesTx(d.toISOString().split("T")[0]),
  categoria: categoriaBase || undefined,
  tag: tagCC || undefined,
  tipoGasto: "fixo",
  qualCartao: selectedCreditCardId,
  cartaoId: selectedCreditCardId,
  contaId: contaIdDoCartao,
  pago: i === 0 ? formPago : false,
  recorrenciaId,
  parcelaAtual: i + 1,
  totalParcelas: parcelas,
} as any);
        }
      }

      // 2) FIXO (COM PRAZO / SEM PRAZO)
else if (ehFixo) {
        let mesesParaGerar = 1;

        if (prazoMode === "sem_prazo") {
          mesesParaGerar = SEM_PRAZO_MESES;
        } else {
const dataFim = new Date(`${formDataTerminoFixa}T12:00:00`);
const diffAnos = dataFim.getFullYear() - baseDate.getFullYear();
const diffMeses = dataFim.getMonth() - baseDate.getMonth();

const mesesEntreDatas = diffAnos * 12 + diffMeses;

// Com prazo deve incluir o mês inicial e o mês final.
// Ex.: 25/05 até 25/07 = maio, junho e julho = 3 lançamentos.
mesesParaGerar = Math.max(1, mesesEntreDatas + 1);
        }

        const recorrenciaId = `cc_fixo_${selectedCreditCardId}_${Date.now()}`;
        const isSemPrazo = prazoMode === "sem_prazo";
        const windowStart = baseDate.toISOString().split("T")[0];
        const windowEnd = addMonthsToIsoDate(windowStart, mesesParaGerar - 1);
        const semPrazoMeta = isSemPrazo
          ? buildSemPrazoMeta({
              originDate: windowStart,
              windowStart,
              windowEnd,
            })
          : null;

        for (let i = 0; i < mesesParaGerar; i++) {
          const d = addMonthsSafe(baseDate, i);
          const dataIso = d.toISOString().split("T")[0];

novos.push({
  id: makeId(`fixo_${i}`),
  tipo: "cartao_credito",
  criadoEm: Date.now(),
  descricao: descBase,
  valor: -Math.abs(total),
  data: dataIso,
  faturaMes: getFaturaMesTx(dataIso),
  categoria: categoriaBase || undefined,
  tag: tagCC || undefined,
  tipoGasto: "fixo",
  qualCartao: selectedCreditCardId,
  cartaoId: selectedCreditCardId,
  contaId: contaIdDoCartao,
  pago: i === 0 ? formPago : false,
  isRecorrente: true,
  recorrenciaId,
  ...(semPrazoMeta ?? {}),
} as any);
        }
      }

      // 3) À VISTA NORMAL
      else {
novos.push({
  id: makeId("avista"),
  tipo: "cartao_credito",
  criadoEm: Date.now(),
  descricao: descBase,
  valor: -Math.abs(total),
  data: baseDate.toISOString().split("T")[0],
  faturaMes: getFaturaMesTx(baseDate.toISOString().split("T")[0]),
  categoria: categoriaBase || undefined,
  tag: tagCC || undefined,
  tipoGasto: (formTipoGasto as any) ?? "",
  qualCartao: selectedCreditCardId,
  cartaoId: selectedCreditCardId,
  contaId: contaIdDoCartao,
  pago: formPago,
} as any);
      }

if (tagCC && session?.user?.id) {
  const normalized = tagCC.trim();
  const exists = ccTags.some(
    (t) => t.trim().toLowerCase() === normalized.toLowerCase()
  );

  if (!exists) {
    try {
      await insertUserTag({
        userId: session.user.id,
        nome: normalized,
      });

setCcTags((prev) =>
  [...prev, normalized].sort((a, b) => a.localeCompare(b, "pt-BR"))
);

    } catch (err: any) {
      const msg = String(err?.message ?? "").toLowerCase();
      const isDuplicated =
        msg.includes("duplicate") || msg.includes("unique");

      if (!isDuplicated) {
        console.error("ERRO AO SALVAR TAG:", err);
        toastCompact("Erro ao salvar tag no banco.", "error");
      }
    }
  }
}

const criadas = await salvarNoSupabase(novos);
setTransacoes((prev) => [...prev, ...(criadas as any)]);

if (String(selectedCreditCardId || formQualCartao || "").trim()) {
  await touchCardAndRefreshInState(
    String(selectedCreditCardId || formQualCartao || "").trim()
  );
}

const cartaoLancadoId = String(selectedCreditCardId || formQualCartao || "").trim();

const cartaoLancado = creditCards.find(
  (c) => String(c.id) === cartaoLancadoId
);

const mesDestinoCartao = getCardCycleMonthFromDate(
  formData,
  Number(cartaoLancado?.diaFechamento ?? 1),
  Number(cartaoLancado?.diaVencimento ?? 1)
);

setSelectedCreditCardId(cartaoLancadoId);
setCreditJumpMonth(mesDestinoCartao);
setModoCentro("credito");
setActiveTab("cartoes");
setIsCcExpanded(true);

setFormDesc("");
setFormValor("");
setFormData(getHojeLocal());
setFormPago(true);
setFormTagCC("");
setFormParcelas(2);
setFormCat("");
setFormTipoGasto("");
setCcIsParceladoMode(null);

toastCompact("Lançamento no cartão realizado com sucesso!", "success");
return;
    }

    // =========================
    // RECEITA / DESPESA
    // =========================
if (!String(submittedDescription ?? "").trim()) {
  toastCompact("Por favor, preencha a descrição do lançamento.", "error");
  return;
}

if (!formQualCartao) {
  toastCompact("Selecione uma conta para salvar o lançamento.", "error");
  return;
}
const formTipoGastoNorm = String(formTipoGasto ?? "").trim().toLowerCase(); 

if (formTipo === "despesa" || formTipo === "receita") {
  if (isParceladoMode === null) {
    toastCompact(
      formTipo === "receita"
        ? "Por favor, selecione se o recebimento é À vista ou Parcelado."
        : "Por favor, selecione se o pagamento é À vista ou Parcelado.",
      "error"
    );
    return;
  }
}

if (formTipo === "despesa" && !isParceladoMode && !formTipoGasto) {
  toastCompact("Por favor, selecione o tipo de gasto (Fixo ou Variável).", "error");
  return;
}

const precisaEscolherPrazo =
  formTipo === "despesa" &&
  isParceladoMode === false &&
  formTipoGastoNorm === "fixo";

    if (precisaEscolherPrazo && prazoMode === null) {
      toastCompact("Selecione 'Com prazo' ou 'Sem prazo' para continuar.", "error");
      return;
    }

    const newTrans: Transaction[] = [];
    const recorrenciaId = `rec_${Date.now()}`;

    const descFinal = submittedDescription.trim() || (formTipo === "receita" ? formCat : "Despesa");

    // receita/despesa parcelada
    if (
      (formTipo === "despesa" || formTipo === "receita") &&
      isParceladoMode === true &&
      formParcelas > 1
    ) {
      const valorParcela = valorNum / formParcelas;
      const isReceitaParcelada = formTipo === "receita";

      for (let i = 0; i < formParcelas; i++) {
        const d = new Date(formData + "T12:00:00");
        d.setMonth(d.getMonth() + i);

newTrans.push({
  id: Date.now() + i,
  tipo: formTipo,
  descricao: `${descFinal} (${i + 1}/${formParcelas})`,
  valor: isReceitaParcelada ? Math.abs(valorParcela) : -Math.abs(valorParcela),
  data: d.toISOString().split("T")[0],
  categoria: formCat,
  tipoGasto: isReceitaParcelada ? "" : "fixo",
  metodoPagamento:
    formTipo === "despesa" && formMetodo
      ? (formMetodo as PaymentMethod)
      : undefined,
  qualCartao: formQualCartao,
  qualConta: formQualCartao,
  contaId: formQualCartao,
  profileId: formQualCartao,
  pago: i === 0 ? formPago : false,
  recorrenciaId,
});
      }
    }

// recorrente fixo
else if (
  formTipoGastoNorm === "fixo" ||
  (formTipo === "receita" && (prazoMode === "com_prazo" || prazoMode === "sem_prazo"))
) {
      const dataInicio = new Date(formData + "T12:00:00");
      let mesesParaGerar = 12;

      if (prazoMode === "sem_prazo") {
        mesesParaGerar = SEM_PRAZO_MESES;
      } else {
const dataFim = new Date(formDataTerminoFixa + "T12:00:00");
const diffAnos = dataFim.getFullYear() - dataInicio.getFullYear();
const diffMeses = dataFim.getMonth() - dataInicio.getMonth();

const mesesEntreDatas = diffAnos * 12 + diffMeses;

// Com prazo deve incluir o mês inicial e o mês final.
// Ex.: 25/05 até 25/07 = maio, junho e julho = 3 lançamentos.
mesesParaGerar = Math.max(1, mesesEntreDatas + 1);
      }

      const isSemPrazo = prazoMode === "sem_prazo";
      const windowStart = formData;
      const windowEnd = addMonthsToIsoDate(formData, mesesParaGerar - 1);
      const semPrazoMeta = isSemPrazo
        ? buildSemPrazoMeta({
            originDate: formData,
            windowStart,
            windowEnd,
          })
        : null;

      for (let i = 0; i < mesesParaGerar; i++) {
        const d = new Date(dataInicio);
        d.setMonth(dataInicio.getMonth() + i);

        const sign = formTipo === "receita" ? 1 : -1;
        const dataIso = d.toISOString().split("T")[0];

newTrans.push({
  id: Date.now() + i,
  tipo: formTipo,
  descricao: descFinal,
  valor: sign * valorNum,
  data: dataIso,
  categoria: formCat,
  tipoGasto: "fixo",
  metodoPagamento: formMetodo ? (formMetodo as PaymentMethod) : undefined,
  qualCartao: formQualCartao,
  qualConta: formQualCartao,
  contaId: formQualCartao,
  profileId: formQualCartao,
  pago: i === 0 ? formPago : false,
  isRecorrente: true,
  recorrenciaId,
  ...(semPrazoMeta ?? {}),
});
      }
    }

    // comum
    else {
      const sign = formTipo === "receita" ? 1 : -1;

newTrans.push({
  id: Date.now(),
  tipo: formTipo,
  descricao: descFinal,
  valor: sign * valorNum,
  data: formData,
  categoria: formCat,
  tipoGasto:
    formTipo === "despesa"
      ? ((formTipoGastoNorm || "normal") as SpendingType)
      : "",
  metodoPagamento: formMetodo ? (formMetodo as PaymentMethod) : undefined,
  qualCartao: formQualCartao,
  qualConta: formQualCartao,
  contaId: formQualCartao,
  profileId: formQualCartao,
  pago: formPago,
});
    }

const criadas = await salvarNoSupabase(newTrans);
setTransacoes((prev) => [...prev, ...(criadas as any)]);

const contaLancadaId = String(formQualCartao || "").trim();

if (contaLancadaId) {
  setFiltroConta(contaLancadaId);
  setTransacoesCardsPerfilView("geral");
}

setActiveTab("transacoes");

setFormDesc("");
setFormValor("");
setFormData(getHojeLocal());
setFormMetodo("");
setFormQualCartao(
  formTipo === "receita" || formTipo === "despesa" ? contaLancadaId : ""
);
setFormTipoGasto("");
setFormCat("");
setFormPago(formTipo === "receita" ? false : true);
setIsParceladoMode(null);
setCcIsParceladoMode(null);
setFormParcelas(2);
setPrazoMode(null);
setFormDataTerminoFixa(getHojeLocal());
toastCompact("Lançamento realizado com sucesso!", "success");

  } catch (err) {
    console.error("ERRO AO SALVAR LANCAMENTO:", err);
    toastCompact("Erro ao salvar lançamento no banco.", "error");
  } finally {
    setIsSubmittingTransaction(false);
    addTxLockRef.current = false;
  }
};
const getTransactionCardRefId = (tx: any) =>
  String(
    tx?.cartaoId ??
      tx?.qualCartao ??
      tx?.qualConta ??
      tx?.payload?.cartaoId ??
      tx?.payload?.qualCartao ??
      tx?.payload?.targetId ??
      ""
  ).trim();
const creditItSelecionado = useMemo<Transaction[]>(() => {
  const cardId = String(selectedCreditCardId ?? "").trim();
  if (!cardId) return [];

  return transacoes
    .filter((t: any) => {
      const tipo = String(t?.tipo ?? "").trim().toLowerCase();
      if (tipo !== "cartao_credito") return false;

      return getTransactionCardRefId(t) === cardId;
    })
    .sort((a, b) => String(b.data).localeCompare(String(a.data)));
}, [transacoes, selectedCreditCardId]);

useEffect(() => {
  let isMounted = true;

  async function carregarAcesso() {

    if (!session?.user?.id) {
  if (!isMounted) return;
  setAccessRole(null);
  setSubscriptionStatus(null);
  setCancelAtPeriodEnd(false);
  setSubscriptionPeriodEnd(null);
  accessBootstrapDoneRef.current = false;
  setAccessLoading(false);
  return;
}

if (!accessBootstrapDoneRef.current) {
  setAccessLoading(true);
}

    const userId = session.user.id;

const [
  { data: accessData, error: accessError },
  { data: subscriptionData, error: subscriptionError },
] = await Promise.all([
  supabase
    .from("user_access")
    .select("role")
    .eq("user_id", userId)
    .maybeSingle(),
  supabase
    .from("subscriptions")
    .select("status, cancel_at_period_end, current_period_end")
    .eq("user_id", userId)
    .maybeSingle(),
]);

    if (!isMounted) return;

    if (accessError) {
      console.error("Erro ao carregar user_access:", accessError);
    }

    if (subscriptionError) {
      console.error("Erro ao carregar subscriptions:", subscriptionError);
    }

setAccessRole((accessData?.role as "admin" | "user" | null) ?? null);
setSubscriptionStatus(subscriptionData?.status ?? null);
setCancelAtPeriodEnd(!!subscriptionData?.cancel_at_period_end);
setSubscriptionPeriodEnd(subscriptionData?.current_period_end ?? null);
accessBootstrapDoneRef.current = true;
setAccessLoading(false);
  }

  void carregarAcesso();

  return () => {
    isMounted = false;
  };
}, [session]);

useEffect(() => {
  const params = new URLSearchParams(window.location.search);
  const checkout = params.get("checkout");

  if (checkout === "cancel") {
    localStorage.removeItem(CHECKOUT_GUARD_STORAGE_KEY);

    const cleanUrl = `${window.location.pathname}${window.location.hash || ""}`;
    window.history.replaceState({}, document.title, cleanUrl);
    return;
  }

  if (!session?.user?.id) return;
  if (checkoutHandledRef.current) return;
  if (checkout !== "success") return;

  checkoutHandledRef.current = true;
  setCheckoutSyncing(true);

  const syncCheckoutSuccess = async () => {
    try {
      const currentUserId = String(session.user.id);
      const expectedCheckoutUserId = localStorage.getItem(
        CHECKOUT_GUARD_STORAGE_KEY
      );

if (!expectedCheckoutUserId) {
  console.error("Checkout retornou sem guard de usuário no navegador.", {
    currentUserId,
  });

  sessionStorage.setItem(
    POST_CHECKOUT_LOGIN_MESSAGE_KEY,
    JSON.stringify({
      kind: "info",
      title: "Confirme seu acesso",
      text: "Para sua segurança, entre novamente com a conta que concluiu a assinatura.",
    })
  );

  localStorage.removeItem(CHECKOUT_GUARD_STORAGE_KEY);
  await supabase.auth.signOut();
  return;
}

if (String(expectedCheckoutUserId) !== currentUserId) {
  console.error("DIVERGÊNCIA ENTRE CHECKOUT E SESSÃO ATUAL", {
    expectedCheckoutUserId,
    currentUserId,
  });

  sessionStorage.setItem(
    POST_CHECKOUT_LOGIN_MESSAGE_KEY,
    JSON.stringify({
      kind: "info",
      title: "Confirme seu acesso",
      text: "Para sua segurança, entre novamente com a conta que concluiu a assinatura.",
    })
  );

  localStorage.removeItem(CHECKOUT_GUARD_STORAGE_KEY);
  await supabase.auth.signOut();
  return;
}

      let nextStatus: string | null = null;

      for (let attempt = 0; attempt < 6; attempt++) {
        const { data, error } = await supabase
          .from("subscriptions")
          .select("status")
          .eq("user_id", currentUserId)
          .maybeSingle();

        if (error) {
          console.error("Erro ao consultar assinatura após checkout:", error);
        }

        nextStatus = data?.status ?? null;

if (nextStatus === "active" || nextStatus === "trialing") {
  break;
}

        await new Promise((resolve) => setTimeout(resolve, 1200));
      }

if (nextStatus === "active" || nextStatus === "trialing") {
  sessionStorage.setItem(
    POST_CHECKOUT_LOGIN_MESSAGE_KEY,
    JSON.stringify({
      kind: "success",
      title: "Seu acesso está liberado",
      text: "Assinatura confirmada com sucesso. Faça login para iniciar seu acesso.",
    })
  );

  localStorage.removeItem(CHECKOUT_GUARD_STORAGE_KEY);
  await supabase.auth.signOut();
  return;
} else {
  toast("Pagamento recebido. Estamos sincronizando sua assinatura...");
}
    } catch (error) {
      console.error("Erro ao sincronizar retorno do checkout:", error);
      toast.error("Não foi possível validar sua assinatura agora.");
    } finally {
      localStorage.removeItem(CHECKOUT_GUARD_STORAGE_KEY);
      setCheckoutSyncing(false);

      const cleanUrl = `${window.location.pathname}${window.location.hash || ""}`;
      window.history.replaceState({}, document.title, cleanUrl);
    }
  };

  void syncCheckoutSuccess();
}, [session]);

useEffect(() => {
  if (billingHandledRef.current) return;

  const params = new URLSearchParams(window.location.search);
  const billing = params.get("billing");

  if (billing !== "returned") return;

  billingHandledRef.current = true;

const hasScheduledCancellation =
  subscriptionStatus === "active" && cancelAtPeriodEnd === true;

if (!hasScheduledCancellation) {
  setBillingReturnVisible(true);
  toast.success("Gerenciamento da assinatura concluído.");
} else {
  setBillingReturnVisible(false);
}

  const cleanUrl = `${window.location.pathname}${window.location.hash || ""}`;
  window.history.replaceState({}, document.title, cleanUrl);
}, [subscriptionStatus, cancelAtPeriodEnd]);

// --- Loading/Auth guard ---
if (sessionLoading || (!accessBootstrapDoneRef.current && accessLoading)) {
  return (
    <>
      <div className="min-h-screen grid place-items-center bg-slate-50 dark:bg-slate-950">
        <div className="text-sm font-semibold text-slate-500 dark:text-slate-300">
          Carregando.
        </div>
      </div>
    </>
  );
}

if (!session || authScreenMode === "reset") {
  return (
    <>
      <AuthPage
        initialMode={authScreenMode}
        onPasswordResetSuccess={() => {
          setAuthScreenMode("login");
          setSession(null);
          limparUrlAuth();
        }}
      />
    </>
  );
}

if (checkoutSyncing) {
  return (
    <>
      <div className="min-h-screen grid place-items-center bg-slate-50 dark:bg-slate-950 px-6">
        <div className="w-full max-w-md rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 shadow-xl p-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-100 dark:bg-violet-950/60">
            <span className="text-xl font-bold text-violet-700 dark:text-violet-300">F</span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight">
            Confirmando sua assinatura...
          </h1>

          <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">
            Seu pagamento foi recebido. Estamos liberando seu acesso ao FluxMoney.
          </p>

          <div className="mt-6">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-violet-600 dark:border-slate-700 dark:border-t-violet-400" />
          </div>
        </div>
      </div>
    </>
  );
}



const handleCheckoutAssinatura = async () => {
  try {
    if (!acceptedSubscriptionTerms) {
      toastCompact(
        "Para continuar, aceite os Termos de Uso e a Política de Privacidade.",
        "error"
      );
      return;
    }

    if (!session?.user?.email || !session?.user?.id || !session?.access_token) {
      alert("Sessão inválida. Faça login novamente.");
      return;
    }

    localStorage.setItem(CHECKOUT_GUARD_STORAGE_KEY, String(session.user.id));

    const response = await fetch("/api/stripe/create-checkout-session", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({
        email: session.user.email,
        userId: session.user.id,
      }),
    });

    let data: any = null;

    try {
      data = await response.json();
    } catch {
      data = null;
    }

    if (!response.ok || !data?.url) {
      localStorage.removeItem(CHECKOUT_GUARD_STORAGE_KEY);
      console.error("Erro ao iniciar checkout:", {
        status: response.status,
        statusText: response.statusText,
        data,
      });
      alert("Não foi possível iniciar o checkout.");
      return;
    }

    window.location.href = data.url;
  } catch (error) {
    localStorage.removeItem(CHECKOUT_GUARD_STORAGE_KEY);
    console.error("Erro ao iniciar checkout:", error);
    alert("Erro ao iniciar checkout.");
  }
};

const handleGerenciarAssinatura = async () => {
  try {
if (!session?.user?.id || !session?.access_token) {
  alert("Sessão inválida. Faça login novamente.");
  return;
}

const response = await fetch("/api/stripe/create-portal-session", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    Authorization: `Bearer ${session.access_token}`,
  },
});

    const data = await response.json();

    if (!response.ok || !data?.url) {
      console.error("Erro ao abrir portal da assinatura:", data);
      alert("Não foi possível abrir o gerenciamento da assinatura.");
      return;
    }

    window.location.href = data.url;
  } catch (error) {
    console.error("Erro ao abrir portal da assinatura:", error);
    alert("Erro ao abrir gerenciamento da assinatura.");
  }
};

const hasSubscriptionAccess =
  subscriptionStatus === "active" || subscriptionStatus === "trialing";

if (accessRole !== "admin" && !hasSubscriptionAccess) {
  return (
    <>
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 grid place-items-center px-6">
        <div className="w-full max-w-md rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white/95 dark:bg-slate-900/90 shadow-xl p-8 text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-50 dark:bg-violet-950/40 shadow-sm">
<img
  src="/favicon.png"
  alt="FluxMoney"
  className="h-9 w-9 object-contain"
/>
          </div>

          <h1 className="text-[30px] font-bold tracking-tight leading-tight text-slate-900 dark:text-white">
            Bem-vindo ao FluxMoney
          </h1>

          <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-slate-300">
Seu acesso está quase pronto. Comece com 7 dias grátis para organizar sua
rotina financeira com mais clareza, praticidade e tranquilidade.
          </p>
<div className="mt-6 rounded-2xl bg-slate-100 dark:bg-slate-800/70 px-4 py-3">
  <div className="flex items-center justify-between gap-3">
    <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
      Teste grátis
    </span>
    <span className="text-base font-semibold text-slate-900 dark:text-white">
      7 dias grátis
    </span>
  </div>

  <div className="mt-2 flex items-center justify-between gap-3 border-t border-slate-200 pt-2 dark:border-slate-700">
    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
      Depois do teste
    </span>
    <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
      R$ 17,90/mês
    </span>
  </div>
</div>

<p className="mt-1 text-center text-[10px] text-slate-500 dark:text-slate-400">
  7 dias grátis. Depois, R$ 17,90/mês. Cancele quando quiser.
</p>
<div className="mt-6 space-y-3">
  <label className="flex items-start gap-3 rounded-2xl border border-violet-100 bg-violet-50/60 p-3 text-left text-[12.5px] leading-5 text-slate-600 dark:border-violet-400/20 dark:bg-violet-500/10 dark:text-slate-300">
    <input
      type="checkbox"
      checked={acceptedSubscriptionTerms}
      onChange={(event) =>
        setAcceptedSubscriptionTerms(event.target.checked)
      }
      className="mt-0.5 h-4 w-4 rounded border-violet-300 text-[#40009c] accent-[#40009c]"
    />

    <span>
      Li e aceito os{" "}
      <a
        href="https://fluxmoneyapp.com.br/termos-de-uso/"
        target="_blank"
        rel="noreferrer"
        className="font-semibold text-[#40009c] underline-offset-4 hover:underline dark:text-violet-200"
      >
        Termos de Uso
      </a>{" "}
      e a{" "}
      <a
        href="https://fluxmoneyapp.com.br/politicasdeprivacidade/"
        target="_blank"
        rel="noreferrer"
        className="font-semibold text-[#40009c] underline-offset-4 hover:underline dark:text-violet-200"
      >
        Política de Privacidade
      </a>
      .
    </span>
  </label>

  <button
    type="button"
    disabled={!acceptedSubscriptionTerms}
    className={`w-full rounded-2xl px-4 py-3.5 font-semibold text-white shadow-lg transition ${
      acceptedSubscriptionTerms
        ? "hover:opacity-95"
        : "cursor-not-allowed opacity-45 grayscale"
    }`}
    style={{
      background: "linear-gradient(135deg, #220055 0%, #4600ac 100%)",
    }}
    onClick={handleCheckoutAssinatura}
  >
    Começar 7 dias grátis
  </button>

  <button
    type="button"
    className="w-full rounded-2xl border border-slate-200 px-4 py-3 font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
    onClick={async () => {
      localStorage.removeItem(CHECKOUT_GUARD_STORAGE_KEY);
      await supabase.auth.signOut();
    }}
  >
    Sair da conta
  </button>
</div>
        </div>
      </div>
    </>
  );
}

const formatSubscriptionDate = (value: string | null) => {
  if (!value) return null;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  return date.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

const checkoutSuccessBanner = checkoutSuccessVisible ? (
  <div className="mx-auto mb-4 w-full max-w-6xl px-4">
    <div className="flex items-start justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-4 text-left shadow-sm dark:border-emerald-900/60 dark:bg-emerald-950/30">
      <div>
        <h3 className="text-sm font-bold text-emerald-800 dark:text-emerald-300">
          Assinatura ativada com sucesso
        </h3>
        <p className="mt-1 text-sm text-emerald-700 dark:text-emerald-200/90">
          Seu acesso completo ao FluxMoney já foi liberado.
        </p>
      </div>

      <button
        type="button"
        onClick={() => setCheckoutSuccessVisible(false)}
        className="rounded-xl border border-emerald-300/80 px-3 py-1.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100 dark:border-emerald-800 dark:text-emerald-300 dark:hover:bg-emerald-900/40"
      >
        Fechar
      </button>
    </div>
  </div>
) : null;

const billingReturnBanner = billingReturnVisible ? (
  <div className="mx-auto mb-4 w-full max-w-6xl px-4">
    <div className="flex items-start justify-between gap-4 rounded-2xl border border-violet-200 bg-violet-50 px-4 py-4 text-left shadow-sm dark:border-violet-900/60 dark:bg-violet-950/30">
      <div>
        <h3 className="text-sm font-bold text-violet-800 dark:text-violet-300">
          Assinatura atualizada
        </h3>
        <p className="mt-1 text-sm text-violet-700 dark:text-violet-200/90">
          Você voltou da área de gerenciamento da assinatura.
        </p>
      </div>

      <button
        type="button"
        onClick={() => setBillingReturnVisible(false)}
        className="rounded-xl border border-violet-300/80 px-3 py-1.5 text-xs font-semibold text-violet-800 transition hover:bg-violet-100 dark:border-violet-800 dark:text-violet-300 dark:hover:bg-violet-900/40"
      >
        Fechar
      </button>
    </div>
  </div>
) : null;

const cancelScheduledDateLabel = formatSubscriptionDate(subscriptionPeriodEnd);

const cancelScheduledBanner =
  subscriptionStatus === "active" && cancelAtPeriodEnd ? (
    <div className="mx-auto mb-4 w-full max-w-6xl px-4">
      <div className="flex items-start justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-4 text-left shadow-sm dark:border-amber-900/60 dark:bg-amber-950/30">
        <div>
          <h3 className="text-sm font-bold text-amber-900 dark:text-amber-300">
            Sua assinatura foi cancelada
          </h3>
          <p className="mt-1 text-sm text-amber-800 dark:text-amber-200/90">
            {cancelScheduledDateLabel
              ? `Seu acesso continuará disponível até ${cancelScheduledDateLabel}.`
              : "Seu acesso continuará disponível até o fim do período já pago."}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            void handleGerenciarAssinatura();
          }}
          className="rounded-xl px-3 py-1.5 text-xs font-semibold text-white shadow-lg transition hover:opacity-95"
          style={{
            background: "linear-gradient(135deg, #220055 0%, #4600ac 100%)",
          }}
        >
          Reativar assinatura
        </button>
      </div>
    </div>
  ) : null;

/* =========================
   PARTE 3/3 — JSX (UI) + MODAIS + EXPORT

  /* =========================
   PARTE 3/3 — JSX (UI) + MODAIS + EXPORT
   Cole esta parte logo após a PARTE 2/3 (continuação do return).
========================= */

 const activeProfile = activeProfileId
  ? profiles.find((p) => p.id === activeProfileId)
  : undefined;

const selectedCc =
  activeCreditCards.find((c) => c.id === selectedCreditCardId) ??
  activeCreditCards[0] ??
  null;

const selectedCcCard =
  activeCreditCards.find((c) => c.id === selectedCreditCardId) ?? null;

const currentHour = new Date().getHours();

const greetingText =
  currentHour < 12
    ? "Bom dia"
    : currentHour < 18
    ? "Boa tarde"
    : "Boa noite";

const formatResumoBRL = (valor: number) => {
  const numero = Number(valor || 0);

  const valorSeguro =
    Math.abs(numero) < 0.005 || Object.is(numero, -0) ? 0 : numero;

  return `R$ ${valorSeguro.toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

const hojeResumoStr = getHojeLocal();
const hojeResumoDate = new Date(`${hojeResumoStr}T00:00:00`);
const diaSemanaResumo = hojeResumoDate.getDay();
const fimSemanaResumoDate = new Date(hojeResumoDate);
fimSemanaResumoDate.setDate(hojeResumoDate.getDate() + (7 - diaSemanaResumo === 7 ? 0 : 7 - diaSemanaResumo));
fimSemanaResumoDate.setHours(23, 59, 59, 999);

const resolvePerfilContaResumo = (rawId: any): "PF" | "PJ" | "" => {
  const id = String(rawId ?? "").trim();
  if (!id) return "";

  const conta = (profiles ?? []).find(
    (p: any) => String(p?.id ?? "").trim() === id
  );

  if (!conta) return "";

  return String(conta?.perfilConta ?? "").trim().toUpperCase() === "PJ"
    ? "PJ"
    : "PF";
};

const pertenceAoResumoPerfil = (perfilRaw: any) => {
  if (resumoPerfilView === "geral") return true;

  return (
    String(perfilRaw ?? "").trim().toUpperCase() ===
    String(resumoPerfilView).trim().toUpperCase()
  );
};

const cachedBankSummary = dashboardPerformanceCacheRef.current.bankSummary;
const canReuseBankSummary =
  cachedBankSummary?.transactions === transacoes &&
  cachedBankSummary?.profiles === profiles &&
  cachedBankSummary?.profileView === resumoPerfilView &&
  cachedBankSummary?.today === hojeResumoStr;

const computeBankSummary = () => {
const despesasEmAberto = (transacoes ?? []).filter((t: any) => {
  const tipo = String(t?.tipo ?? "").trim().toLowerCase();
  if (tipo !== "despesa") return false;
  if (Boolean(t?.pago)) return false;

  const categoriaNorm = String(t?.categoria ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();

  const isTransfer =
    Boolean(t?.transferId) ||
    categoriaNorm === "transferencia" ||
    categoriaNorm.includes("transfer");

  if (isTransfer) return false;

  const data = String(t?.data ?? "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) return false;

  const idsRelacionados = [
    t?.profileId,
    t?.contaId,
    t?.contaOrigemId,
    t?.transferFromId,
  ]
    .map((v) => String(v ?? "").trim())
    .filter(Boolean);

  if (resumoPerfilView === "geral") return true;
  if (idsRelacionados.length === 0) return false;

  return idsRelacionados.some((id) =>
    pertenceAoResumoPerfil(resolvePerfilContaResumo(id))
  );
});

const resumoHojeValor = despesasEmAberto.reduce((acc: number, t: any) => {
  const data = String(t?.data ?? "").trim();
  return data === hojeResumoStr ? acc + Math.abs(Number(t?.valor || 0)) : acc;
}, 0);

const resumoSemanaValor = despesasEmAberto.reduce((acc: number, t: any) => {
  const data = String(t?.data ?? "").trim();
  const dataObj = new Date(`${data}T00:00:00`);
  if (Number.isNaN(dataObj.getTime())) return acc;

  return dataObj >= hojeResumoDate && dataObj <= fimSemanaResumoDate
    ? acc + Math.abs(Number(t?.valor || 0))
    : acc;
}, 0);

const resumoAtrasadosValor = despesasEmAberto.reduce((acc: number, t: any) => {
  const data = String(t?.data ?? "").trim();
  const dataObj = new Date(`${data}T00:00:00`);
  if (Number.isNaN(dataObj.getTime())) return acc;

  return dataObj < hojeResumoDate ? acc + Math.abs(Number(t?.valor || 0)) : acc;
}, 0);

return {
  despesasEmAberto,
  resumoHojeValor,
  resumoSemanaValor,
  resumoAtrasadosValor,
};
};

const bankSummary: ReturnType<typeof computeBankSummary> = canReuseBankSummary
  ? cachedBankSummary.result
  : computeBankSummary();

if (!canReuseBankSummary) {
  dashboardPerformanceCacheRef.current.bankSummary = {
    transactions: transacoes,
    profiles,
    profileView: resumoPerfilView,
    today: hojeResumoStr,
    result: bankSummary,
  };
}

const {
  despesasEmAberto,
  resumoHojeValor,
  resumoSemanaValor,
  resumoAtrasadosValor,
} = bankSummary;
const normalizeCycleResumo = (
  raw: any,
  referenceDate?: any
): string => {
  const value = String(raw ?? "").trim();
  if (!value) return "";

  if (/^\d{4}-\d{2}$/.test(value)) return value;

  if (!value.includes("__")) return value;

  const parts = value.split("__");
  const endIso = String(parts[2] ?? "").trim();

  if (!/^\d{4}-\d{2}-\d{2}$/.test(endIso)) return value;

  const endDate = new Date(`${endIso}T12:00:00`);
  if (Number.isNaN(endDate.getTime())) return value;

  let refIso = "";

  if (typeof referenceDate === "string") {
    const s = String(referenceDate).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
      refIso = s;
    } else if (/^\d{4}-\d{2}$/.test(s)) {
      refIso = `${s}-01`;
    }
  } else if (typeof referenceDate === "number" && Number.isFinite(referenceDate)) {
    const d = new Date(referenceDate);
    if (!Number.isNaN(d.getTime())) {
      refIso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    }
  } else if (referenceDate instanceof Date && !Number.isNaN(referenceDate.getTime())) {
    refIso = `${referenceDate.getFullYear()}-${String(referenceDate.getMonth() + 1).padStart(2, "0")}-${String(referenceDate.getDate()).padStart(2, "0")}`;
  }

  if (!refIso) {
    return `${endDate.getFullYear()}-${String(endDate.getMonth() + 1).padStart(2, "0")}`;
  }

  const refDate = new Date(`${refIso}T12:00:00`);
  if (Number.isNaN(refDate.getTime())) {
    return `${endDate.getFullYear()}-${String(endDate.getMonth() + 1).padStart(2, "0")}`;
  }

  const endMonthIndex = endDate.getFullYear() * 12 + endDate.getMonth();
  const refMonthIndex = refDate.getFullYear() * 12 + refDate.getMonth();

  if (refMonthIndex > endMonthIndex) {
    endDate.setMonth(endDate.getMonth() + 1);
  }

  return `${endDate.getFullYear()}-${String(endDate.getMonth() + 1).padStart(2, "0")}`;
};

const calcCycleResumoYm = (
  value: string,
  diaFechamento: number,
  diaVencimento?: number
): string => {
  return getCardCycleMonthFromDate(
    String(value ?? "").trim(),
    Number(diaFechamento || 1),
    Number(diaVencimento || 1)
  );
};

const inferirCicloResumo = (
  t: any,
  diaFechamento: number,
  diaVencimento?: number
): string => {
  const dataRaw = String((t as any)?.data ?? "").trim();
  if (!dataRaw) return "";

  return calcCycleResumoYm(
    dataRaw,
    Number(diaFechamento || 1),
    Number(diaVencimento || 1)
  );
};

const cachedCardSummary = dashboardPerformanceCacheRef.current.cardSummary;
const canReuseCardSummary =
  cachedCardSummary?.transactions === transacoes &&
  cachedCardSummary?.profiles === profiles &&
  cachedCardSummary?.creditCards === activeCreditCards &&
  cachedCardSummary?.installments === parcelamentosFatura &&
  cachedCardSummary?.payments === pagamentosFatura &&
  cachedCardSummary?.manualStatuses === faturasStatusManual &&
  cachedCardSummary?.profileView === resumoPerfilView &&
  cachedCardSummary?.today === hojeResumoStr;

const computeCardSummary = () => {
let resumoCartoesEmAbertoValor = 0;
let resumoCartoesVencendoHojeValor = 0;
let resumoCartoesPendentesValor = 0;
let resumoCartoesAtrasadasValor = 0;

const cartoesVencendoHojeKeys = new Set<string>();
const cartoesFechadosAguardandoPagamentoKeys = new Set<string>();
const cartoesAtrasadosKeys = new Set<string>();

const cartoesVencendoHojeLista: Array<{
  cartaoId: string;
  label: string;
  ciclo: string;
}> = [];

const cartoesFechadosAguardandoPagamentoLista: Array<{
  cartaoId: string;
  label: string;
  ciclo: string;
  vencimentoIso: string;
  vencimentoLabel: string;
  valorLabel: string;
}> = [];

const cartoesAtrasadosLista: Array<{
  cartaoId: string;
  label: string;
  ciclo: string;
}> = [];

(activeCreditCards ?? []).forEach((c: any) => {
  const cicloAtual = calcCycleResumoYm(
  hojeResumoStr,
  Number(c?.diaFechamento ?? 1),
  Number(c?.diaVencimento ?? 1)
);

const inferirCicloDaTransacaoResumo = (t: any) =>
  inferirCicloResumo(
    t,
    Number(c?.diaFechamento ?? 1),
    Number(c?.diaVencimento ?? 1)
  );
  const cartaoId = String(c?.id ?? "").trim();
  if (!cartaoId) return;

  const perfilCartao =
    String(c?.perfil ?? "").trim().toUpperCase() ||
    resolvePerfilContaResumo(c?.profileId);

  if (!pertenceAoResumoPerfil(perfilCartao)) return;

const transacoesDoCartao = (transacoes ?? [])
  .filter((t: any) => String(t?.data ?? "").trim() <= hojeResumoStr)
  .filter((t: any) => {

  const cartaoTxId = getCreditTransactionCardRef(t);

  const tipo = String((t as any)?.tipo ?? "").trim().toLowerCase();
  const parcelamentoFaturaId = String((t as any)?.parcelamentoFaturaId ?? "").trim();

  const pertenceAoCartaoDiretamente =
    cartaoTxId === String(c?.id ?? "").trim() &&
    tipo === "cartao_credito";

  const pertenceAoCartaoViaParcelamento =
    Boolean(parcelamentoFaturaId) &&
    (parcelamentosFatura ?? []).some(
      (p: any) =>
        String(p?.id ?? "").trim() === parcelamentoFaturaId &&
        String(p?.cartaoId ?? "").trim() === String(c?.id ?? "").trim()
    );

  return pertenceAoCartaoDiretamente || pertenceAoCartaoViaParcelamento;
});

  const diaFechamentoResumo = Math.max(1, Math.min(31, Number(c?.diaFechamento ?? 1)));
  const diaVencimentoResumo = Math.max(1, Math.min(31, Number(c?.diaVencimento ?? 10)));
  const totaisPorCiclo = new Map<string, { total: number; pago: number }>();
  const mesesFaturaDoCartao = new Set<string>();

  transacoesDoCartao.forEach((t: any) => {
    const ciclo = inferirCicloDaTransacaoResumo(t);
    if (ciclo) mesesFaturaDoCartao.add(ciclo);
  });

  mesesFaturaDoCartao.forEach((ciclo) => {
    const txFaturaCiclo = getCreditCardTransactionsByInvoiceMonth({
      transactions: transacoes as any,
      cartaoId,
      monthKey: String(ciclo),
      diaFechamento: diaFechamentoResumo,
      diaVencimento: diaVencimentoResumo,
    });

    totaisPorCiclo.set(ciclo, {
      total: sumCreditTransactionsAbs(txFaturaCiclo as any),
      pago: 0,
    });
  });

  (pagamentosFatura ?? []).forEach((p: any) => {
    if (String(p?.cartaoId ?? "").trim() !== cartaoId) return;

    const cycleParts = String(p?.cicloKey ?? "").trim().split("__");
    const cycleEndIso = String(cycleParts[2] ?? "").trim();
    const ciclo = /^\d{4}-\d{2}-\d{2}$/.test(cycleEndIso)
      ? calcCycleResumoYm(cycleEndIso, diaFechamentoResumo, diaVencimentoResumo)
      : "";
    if (!ciclo) return;

    const atual = totaisPorCiclo.get(ciclo) ?? { total: 0, pago: 0 };
    atual.pago += Math.abs(Number(p?.valor || 0));
    totaisPorCiclo.set(ciclo, atual);
  });

  const statusManualPorCiclo = new Map<string, string>();

  (faturasStatusManual ?? []).forEach((item: any) => {
    if (String(item?.cartaoId ?? "").trim() !== cartaoId) return;

    const status = String(item?.statusManual ?? "").trim().toLowerCase();
    if (!status) return;

    const cycleParts = String(item?.cicloKey ?? "").trim().split("__");
    const cycleEndIso = String(cycleParts[2] ?? "").trim();
    const ciclo = /^\d{4}-\d{2}-\d{2}$/.test(cycleEndIso)
      ? calcCycleResumoYm(cycleEndIso, diaFechamentoResumo, diaVencimentoResumo)
      : "";
    if (ciclo) statusManualPorCiclo.set(ciclo, status);
  });

const labelCartaoResumo = `${String(
  c?.emissor ?? c?.categoria ?? c?.name ?? "Cartão"
).trim()} • ${
  String(c?.perfil ?? "").trim().toLowerCase() === "pj" ? "PJ" : "PF"
}`;
const hojeResumoIso = String(hojeResumoStr).trim();

const ciclosFechadosPendentes = Array.from(totaisPorCiclo.entries())
  .map(([cicloItem, infoItem]) => {
    if (!/^\d{4}-\d{2}$/.test(String(cicloItem))) return null;
    if (String(cicloItem) > String(cicloAtual)) return null;
    if ((infoItem?.total ?? 0) <= 0) return null;

      const statusManualDoCiclo = String(statusManualPorCiclo.get(String(cicloItem)) ?? "").toLowerCase();
      if (statusManualDoCiclo === "parcelada") return null;

    const totalNoCicloCentavos = Math.round(Math.abs(Number(infoItem.total || 0)) * 100);
    const pagoNoCicloCentavos = Math.round(Math.abs(Number(infoItem.pago || 0)) * 100);
    if (pagoNoCicloCentavos >= totalNoCicloCentavos) return null;

    const saldoItem = Math.max(0, (totalNoCicloCentavos - pagoNoCicloCentavos) / 100);
    if (saldoItem <= 0.009) return null;

    const cycleDates = getCardInvoiceCycleDatesFromMonth(
      String(cicloItem),
      diaFechamentoResumo,
      diaVencimentoResumo
    );
    if (!cycleDates) return null;

    if (cycleDates.cycleEnd.getTime() >= hojeResumoDate.getTime()) {
      resumoCartoesEmAbertoValor += saldoItem;
      return null;
    }

    return {
      ciclo: String(cicloItem),
      saldo: saldoItem,
      vencimento: cycleDates.dueDate,
      vencimentoIso: formatCardDateOnlyISO(cycleDates.dueDate),
      vencimentoLabel: cycleDates.dueDate.toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      }),
    };
  })
  .filter(Boolean)
  .sort((a: any, b: any) => {
    const aOverdue = a.vencimento.getTime() < hojeResumoDate.getTime();
    const bOverdue = b.vencimento.getTime() < hojeResumoDate.getTime();
    if (aOverdue !== bOverdue) return aOverdue ? 1 : -1;
    return a.vencimento.getTime() - b.vencimento.getTime();
  });

const faturaPendentePrioritaria = ciclosFechadosPendentes[0] as any;
if (!faturaPendentePrioritaria) return;

const saldoPrioritario = Math.max(0, Number(faturaPendentePrioritaria.saldo || 0));
const keyPrioritaria = `${cartaoId}__${String(faturaPendentePrioritaria.ciclo)}`;
const estaAtrasada = faturaPendentePrioritaria.vencimento.getTime() < hojeResumoDate.getTime();

if (estaAtrasada) {
  resumoCartoesAtrasadasValor += saldoPrioritario;

  if (!cartoesAtrasadosKeys.has(keyPrioritaria)) {
    cartoesAtrasadosKeys.add(keyPrioritaria);

    cartoesAtrasadosLista.push({
      cartaoId,
      label: labelCartaoResumo,
      ciclo: String(faturaPendentePrioritaria.ciclo),
    });
  }

  return;
}

if (String(faturaPendentePrioritaria.vencimentoIso ?? "") === hojeResumoIso) {
  resumoCartoesVencendoHojeValor += saldoPrioritario;

  if (!cartoesVencendoHojeKeys.has(keyPrioritaria)) {
    cartoesVencendoHojeKeys.add(keyPrioritaria);

    cartoesVencendoHojeLista.push({
      cartaoId,
      label: labelCartaoResumo,
      ciclo: String(faturaPendentePrioritaria.ciclo),
    });
  }

  return;
}

resumoCartoesPendentesValor += saldoPrioritario;

if (!cartoesFechadosAguardandoPagamentoKeys.has(keyPrioritaria)) {
  cartoesFechadosAguardandoPagamentoKeys.add(keyPrioritaria);

  cartoesFechadosAguardandoPagamentoLista.push({
    cartaoId,
    label: labelCartaoResumo,
    ciclo: String(faturaPendentePrioritaria.ciclo),
    vencimentoIso: String(faturaPendentePrioritaria.vencimentoIso ?? ""),
    vencimentoLabel: String(faturaPendentePrioritaria.vencimentoLabel ?? ""),
    valorLabel: formatResumoBRL(saldoPrioritario),
  });
}

});

cartoesAtrasadosLista.sort((a: any, b: any) =>
  String(a?.vencimentoIso ?? a?.ciclo ?? "").localeCompare(
    String(b?.vencimentoIso ?? b?.ciclo ?? "")
  )
);

cartoesFechadosAguardandoPagamentoLista.sort((a: any, b: any) =>
  String(a?.vencimentoIso ?? a?.ciclo ?? "").localeCompare(
    String(b?.vencimentoIso ?? b?.ciclo ?? "")
  )
);

cartoesVencendoHojeLista.sort((a: any, b: any) =>
  String(a?.vencimentoIso ?? a?.ciclo ?? "").localeCompare(
    String(b?.vencimentoIso ?? b?.ciclo ?? "")
  )
);

return {
  resumoCartoesEmAbertoValor,
  resumoCartoesVencendoHojeValor,
  resumoCartoesPendentesValor,
  resumoCartoesAtrasadasValor,
  cartoesVencendoHojeLista,
  cartoesFechadosAguardandoPagamentoLista,
  cartoesAtrasadosLista,
};
};

const cardSummary: ReturnType<typeof computeCardSummary> = canReuseCardSummary
  ? cachedCardSummary.result
  : computeCardSummary();

if (!canReuseCardSummary) {
  dashboardPerformanceCacheRef.current.cardSummary = {
    transactions: transacoes,
    profiles,
    creditCards: activeCreditCards,
    installments: parcelamentosFatura,
    payments: pagamentosFatura,
    manualStatuses: faturasStatusManual,
    profileView: resumoPerfilView,
    today: hojeResumoStr,
    result: cardSummary,
  };
}

const {
  resumoCartoesEmAbertoValor,
  resumoCartoesVencendoHojeValor,
  resumoCartoesPendentesValor,
  resumoCartoesAtrasadasValor,
  cartoesVencendoHojeLista,
  cartoesFechadosAguardandoPagamentoLista,
  cartoesAtrasadosLista,
} = cardSummary;

const resumoHojeLabel = formatResumoBRL(resumoHojeValor);
const resumoSemanaLabel = formatResumoBRL(resumoSemanaValor);
const resumoAtrasadosLabel = formatResumoBRL(resumoAtrasadosValor);

const resumoCartoesEmAbertoLabel = formatResumoBRL(resumoCartoesEmAbertoValor);
const resumoCartoesVencendoHojeLabel = formatResumoBRL(resumoCartoesVencendoHojeValor);
const resumoCartoesPendentesLabel = formatResumoBRL(resumoCartoesPendentesValor);
const resumoCartoesAtrasadasLabel = formatResumoBRL(resumoCartoesAtrasadasValor);

const isPagamentoDeFaturaResumo = (t: any) => {
  const descricao = String(t?.descricao ?? "").trim().toLowerCase();

  const categoria = String(
    typeof t?.categoria === "string"
      ? t.categoria
      : t?.categoria?.nome ?? t?.categoria?.label ?? t?.categoria?.value ?? ""
  )
    .trim()
    .toLowerCase();

  return /^fatura\s*:/.test(descricao) || categoria === "cartão de crédito";
};

const despesasResumoLista = (despesasEmAberto ?? []).filter(
  (t: any) => !isPagamentoDeFaturaResumo(t)
);

const pagamentosDeFaturaEmAtrasoResumo = (despesasEmAberto ?? [])
  .filter((t: any) => isPagamentoDeFaturaResumo(t))
  .filter((t: any) => {
    const data = String(t?.data ?? "").trim();
    return !!data && data < hojeResumoStr;
  })
  .map((t: any) => ({
    cartaoId: String(t?.qualCartao ?? t?.cartaoId ?? t?.id ?? "").trim(),
    ciclo: String(t?.data ?? "").trim(),
    label: String(t?.descricao ?? "Fatura").trim(),
    origem: "pagamento_fatura_revertido",
    transacao: t,
  }));

const despesasVencendoHojeLista = despesasResumoLista
  .filter((t: any) => String(t?.data ?? "").trim() === hojeResumoStr)
  .sort((a: any, b: any) => String(a?.data ?? "").localeCompare(String(b?.data ?? "")));

  const proximosVencimentosDias = 7;

const limiteProximosVencimentosDate = new Date(hojeResumoDate);
limiteProximosVencimentosDate.setDate(
  hojeResumoDate.getDate() + proximosVencimentosDias
);
limiteProximosVencimentosDate.setHours(23, 59, 59, 999);

const proximosVencimentosLista = despesasResumoLista
  .filter((t: any) => {
    const data = String(t?.data ?? "").trim();

    if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) return false;
    if (data <= hojeResumoStr) return false;

    const dataVencimento = new Date(`${data}T00:00:00`);

    return dataVencimento <= limiteProximosVencimentosDate;
  })
  .sort((a: any, b: any) =>
    String(a?.data ?? "").localeCompare(String(b?.data ?? ""))
  );

const despesasAtrasadasLista = despesasResumoLista
  .filter((t: any) => {
    const data = String(t?.data ?? "").trim();
    return data < hojeResumoStr;
  })
  .sort((a: any, b: any) => String(a?.data ?? "").localeCompare(String(b?.data ?? "")));

  const receitasEmAbertoResumo = (transacoes ?? [])
  .filter((t: any) => {
    const tipo = String(t?.tipo ?? "").trim().toLowerCase();
    if (tipo !== "receita") return false;
    if (Boolean(t?.pago)) return false;

    const data = String(t?.data ?? "").trim();
    if (!data) return false;

    const perfilTx =
      String((t as any)?.perfil ?? "").trim().toUpperCase() ||
      resolvePerfilContaResumo(
        (t as any)?.profileId ??
          (t as any)?.contaId ??
          (t as any)?.qualConta ??
          ""
      );

    if (!pertenceAoResumoPerfil(perfilTx)) return false;

    return true;
  })
  .sort((a: any, b: any) =>
    String(a?.data ?? "").localeCompare(String(b?.data ?? ""))
  );

const receitasVencendoHojeLista = receitasEmAbertoResumo
  .filter((t: any) => String(t?.data ?? "").trim() === hojeResumoStr)
  .sort((a: any, b: any) =>
    String(a?.data ?? "").localeCompare(String(b?.data ?? ""))
  );

const receitasAtrasadasLista = receitasEmAbertoResumo
  .filter((t: any) => {
    const data = String(t?.data ?? "").trim();
    return !!data && data < hojeResumoStr;
  })
  .sort((a: any, b: any) =>
    String(a?.data ?? "").localeCompare(String(b?.data ?? ""))
  );

const getResumoReceitaMeta = (t: any) => {
  const categoria = String(
    typeof t?.categoria === "string"
      ? t?.categoria
      : t?.categoria?.nome ?? t?.categoria?.label ?? t?.categoria?.value ?? ""
  ).trim();

  return categoria || "";
};

const formatResumoMetodoPagamento = (value: any) => {
  const raw = String(value ?? "").trim();

  if (!raw) return "";

  const normalized = raw
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  if (
    normalized === "debito_conta" ||
    normalized === "debito/conta" ||
    normalized === "debito conta" ||
    normalized === "debito"
  ) {
    return "Débito";
  }

  if (normalized === "pix") return "Pix";
  if (normalized === "boleto") return "Boleto";
  if (normalized === "dinheiro") return "Dinheiro";

  if (
    normalized === "transferencia_bancaria" ||
    normalized === "transferencia bancaria" ||
    normalized === "transferencia"
  ) {
    return "Transferência bancária";
  }

  return raw
    .replace(/_/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

const getResumoDespesaMeta = (t: any) => {
  const categoria = String(t?.categoria ?? "").trim();
 const metodo = formatResumoMetodoPagamento(
  t?.metodoPagamento ?? t?.payload?.metodoPagamento ?? ""
);

  const contaId =
    String(
      t?.profileId ??
      t?.contaId ??
      t?.contaOrigemId ??
      t?.transferFromId ??
      ""
    ).trim();

  const conta = (profiles ?? []).find((p: any) => String(p?.id ?? "").trim() === contaId);

  const banco = String(conta?.name ?? conta?.banco ?? "").trim();
  const perfil = String(conta?.perfilConta ?? "").trim().toUpperCase();

  return [categoria, metodo, banco, perfil].filter(Boolean).join(" • ");
};

const abrirFaturaPeloResumo = (cartaoId: string, ciclo: string) => {
  const cartaoIdSafe = String(cartaoId ?? "").trim();
  const cicloNormalizado = String(ciclo ?? "").trim();

  if (!cartaoIdSafe) return;
  if (!/^\d{4}-\d{2}$/.test(cicloNormalizado)) return;

  const cartao = (creditCards ?? []).find(
    (c: any) => String(c?.id ?? "").trim() === cartaoIdSafe
  );

  if (!cartao || (cartao as any)?.is_active === false) {
    return;
  }

  setSelectedCreditCardId(cartaoIdSafe);
  setCreditJumpMonth(cicloNormalizado);
  setModoCentro("credito");
  setActiveTab("cartoes");
  setIsCcExpanded(true);
  setIsInvoiceModalOpen(true);
};

const periodOfDay =
  currentHour < 12
    ? "morning"
    : currentHour < 18
    ? "afternoon"
    : "night";
    
const salvarDisplayName = async (rawName: string) => {
  const trimmed = String(rawName ?? "").trim();

  if (!trimmed) return;

  const user = session?.user;
  if (!user) return;

  const { error } = await supabase.auth.updateUser({
    data: {
      ...user.user_metadata,
      display_name: trimmed,
    },
  });

  if (error) {
    console.error("Erro ao salvar nome do usuário:", error);
    return;
  }

  setDisplayName(trimmed);
  setConfirmedDisplayName(trimmed);
  setIsEditingDisplayName(false);

  try {
    localStorage.setItem(STORAGE_KEYS.DISPLAY_NAME, trimmed);
  } catch {}
};

const usarMenuLateralNovo = true;

const handleSidebarOpen = (panel: SidebarPanelKey) => {
if (panel === "settings") {
  setSettingsOpen(true);
  return;
}

  if (panel === "despesa") {
    syncLaunchAccountFromContext("despesa");
    setFormTipo("despesa");
    return;
  }

  if (panel === "receita") {
    syncLaunchAccountFromContext("receita");
    setFormTipo("receita");
    return;
  }

  if (panel === "transferencia") {
    syncLaunchAccountFromContext("transferencia");
    setFormTipo("transferencia");
    return;
  }

  if (panel === "cartoes") {
    setFormTipo("cartao_credito");
    return;
  }

  if (panel === "contas") {
    openManageAccountsModal();
    return;
  }
};

const expensePanelContent = (
  <NewTransactionCard
    forcedTipo="despesa"
    hideTypeSwitcher
    onboardingStep={onboardingStep}
    formTipo={formTipo}
    setFormTipo={setFormTipo}
    creditCards={activeCreditCards as any}
    selectedCreditCardId={selectedCreditCardId}
    setSelectedCreditCardId={setSelectedCreditCardId}
    openAddAccountModal={openAddAccountModal}
    onOpenManageAccounts={openManageAccountsModal}
    openAddCreditCardModal={openAddCardModal}
    onOpenStatementImport={() => setIsAccountStatementImportOpen(true)}
    ccIsParceladoMode={ccIsParceladoMode}
    setCcIsParceladoMode={setCcIsParceladoMode}
    isParceladoMode={isParceladoMode}
    setIsParceladoMode={setIsParceladoMode}
    formParcelas={formParcelas}
    setFormParcelas={setFormParcelas}
    formTipoGasto={formTipoGasto}
    setFormTipoGasto={setFormTipoGasto}
    formDesc={formDesc}
    setFormDesc={setFormDesc}
    descriptionSuggestions={descriptionSuggestions}
    formValor={formValor}
    setFormValor={setFormValor}
    formData={formData}
    setFormData={setFormData}
    formPago={formPago}
    setFormPago={setFormPago}
    handleFormatCurrencyInput={handleFormatCurrencyInput}
    categorias={categorias}
    formCat={formCat}
    setFormCat={setFormCat}
    removerCategoria={removerCategoria}
    onOpenCategoriaModal={(tipo?: "despesa" | "receita") => {
      setModalCategoriaTargetTipo(tipo ?? null);
      setShowModalCategoria(true);
    }}
    formMetodo={formMetodo}
    setFormMetodo={setFormMetodo}
    profiles={profiles}
    formQualCartao={formQualCartao}
    setFormQualCartao={setFormQualCartao}
    handleDeleteAccount={handleDeleteAccount}
    tiposConta={TIPOS_CONTA}
    setEditingProfileId={setEditingProfileId}
    setAccBanco={setAccBanco}
    setAccNumeroConta={setAccNumeroConta}
    setAccNumeroAgencia={setAccNumeroAgencia}
    setAccPerfilConta={setAccPerfilConta}
    setAccTipoConta={setAccTipoConta}
    setAccSaldoInicial={setAccSaldoInicial}
    setAccPossuiCC={setAccPossuiCC}
    setAccLimiteCC={setAccLimiteCC}
    setAccFechamentoCC={setAccFechamentoCC}
    setAccVencimentoCC={setAccVencimentoCC}
    setIsAddAccountOpen={setIsAddAccountOpen}
    formContaOrigem={formContaOrigem}
    formContaDestino={formContaDestino}
    inverterContas={inverterContas}
    setAccountPickerOpen={setAccountPickerOpen}
    prazoMode={prazoMode}
    setPrazoMode={setPrazoMode}
    formDataTerminoFixa={formDataTerminoFixa}
    setFormDataTerminoFixa={setFormDataTerminoFixa}
    SEM_PRAZO_MESES={SEM_PRAZO_MESES}
    handleAddTransaction={handleAddTransaction}
    isSubmittingTransaction={isSubmittingTransaction}
    setModoCentro={setModoCentro}
    formTagCC={formTagCC}
    setFormTagCC={setFormTagCC}
    ccTags={ccTags}
    onRemoveCCTag={removeCCTag}
    onOpenTagModal={() => setShowModalTag(true)}
  />
);

const incomePanelContent = (
  <NewTransactionCard
    forcedTipo="receita"
    hideTypeSwitcher
    onboardingStep={onboardingStep}
    formTipo={formTipo}
    setFormTipo={setFormTipo}
    creditCards={activeCreditCards as any}
    selectedCreditCardId={selectedCreditCardId}
    setSelectedCreditCardId={setSelectedCreditCardId}
    openAddAccountModal={openAddAccountModal}
    onOpenManageAccounts={openManageAccountsModal}
    openAddCreditCardModal={openAddCardModal}
    ccIsParceladoMode={ccIsParceladoMode}
    setCcIsParceladoMode={setCcIsParceladoMode}
    isParceladoMode={isParceladoMode}
    setIsParceladoMode={setIsParceladoMode}
    formParcelas={formParcelas}
    setFormParcelas={setFormParcelas}
    formTipoGasto={formTipoGasto}
    setFormTipoGasto={setFormTipoGasto}
    formDesc={formDesc}
    setFormDesc={setFormDesc}
    descriptionSuggestions={descriptionSuggestions}
    formValor={formValor}
    setFormValor={setFormValor}
    formData={formData}
    setFormData={setFormData}
    formPago={formPago}
    setFormPago={setFormPago}
    handleFormatCurrencyInput={handleFormatCurrencyInput}
    categorias={categorias}
    formCat={formCat}
    setFormCat={setFormCat}
    removerCategoria={removerCategoria}
    onOpenCategoriaModal={(tipo?: "despesa" | "receita") => {
      setModalCategoriaTargetTipo(tipo ?? null);
      setShowModalCategoria(true);
    }}
    formMetodo={formMetodo}
    setFormMetodo={setFormMetodo}
    profiles={profiles}
    formQualCartao={formQualCartao}
    setFormQualCartao={setFormQualCartao}
    handleDeleteAccount={handleDeleteAccount}
    tiposConta={TIPOS_CONTA}
    setEditingProfileId={setEditingProfileId}
    setAccBanco={setAccBanco}
    setAccNumeroConta={setAccNumeroConta}
    setAccNumeroAgencia={setAccNumeroAgencia}
    setAccPerfilConta={setAccPerfilConta}
    setAccTipoConta={setAccTipoConta}
    setAccSaldoInicial={setAccSaldoInicial}
    setAccPossuiCC={setAccPossuiCC}
    setAccLimiteCC={setAccLimiteCC}
    setAccFechamentoCC={setAccFechamentoCC}
    setAccVencimentoCC={setAccVencimentoCC}
    setIsAddAccountOpen={setIsAddAccountOpen}
    formContaOrigem={formContaOrigem}
    formContaDestino={formContaDestino}
    inverterContas={inverterContas}
    setAccountPickerOpen={setAccountPickerOpen}
    prazoMode={prazoMode}
    setPrazoMode={setPrazoMode}
    formDataTerminoFixa={formDataTerminoFixa}
    setFormDataTerminoFixa={setFormDataTerminoFixa}
    SEM_PRAZO_MESES={SEM_PRAZO_MESES}
    handleAddTransaction={handleAddTransaction}
    isSubmittingTransaction={isSubmittingTransaction}
    setModoCentro={setModoCentro}
    formTagCC={formTagCC}
    setFormTagCC={setFormTagCC}
    ccTags={ccTags}
    onRemoveCCTag={removeCCTag}
    onOpenTagModal={() => setShowModalTag(true)}
  />
);

const transferPanelContent = (
  <NewTransactionCard
    forcedTipo="transferencia"
    hideTypeSwitcher
    onboardingStep={onboardingStep}
    formTipo={formTipo}
    setFormTipo={setFormTipo}
    creditCards={activeCreditCards as any}
    selectedCreditCardId={selectedCreditCardId}
    setSelectedCreditCardId={setSelectedCreditCardId}
    openAddAccountModal={openAddAccountModal}
    onOpenManageAccounts={openManageAccountsModal}
    openAddCreditCardModal={openAddCardModal}
    ccIsParceladoMode={ccIsParceladoMode}
    setCcIsParceladoMode={setCcIsParceladoMode}
    isParceladoMode={isParceladoMode}
    setIsParceladoMode={setIsParceladoMode}
    formParcelas={formParcelas}
    setFormParcelas={setFormParcelas}
    formTipoGasto={formTipoGasto}
    setFormTipoGasto={setFormTipoGasto}
    formDesc={formDesc}
    setFormDesc={setFormDesc}
    descriptionSuggestions={descriptionSuggestions}
    formValor={formValor}
    setFormValor={setFormValor}
    formData={formData}
    setFormData={setFormData}
    formPago={formPago}
    setFormPago={setFormPago}
    handleFormatCurrencyInput={handleFormatCurrencyInput}
    categorias={categorias}
    formCat={formCat}
    setFormCat={setFormCat}
    formCatTransferenciaOrigem={formCatTransferenciaOrigem}
    setFormCatTransferenciaOrigem={setFormCatTransferenciaOrigem}
    formCatTransferenciaDestino={formCatTransferenciaDestino}
    setFormCatTransferenciaDestino={setFormCatTransferenciaDestino}
    removerCategoria={removerCategoria}
    onOpenCategoriaModal={(tipo?: "despesa" | "receita") => {
      setModalCategoriaTargetTipo(tipo ?? null);
      setShowModalCategoria(true);
    }}
    formMetodo={formMetodo}
    setFormMetodo={setFormMetodo}
    profiles={profiles}
    formQualCartao={formQualCartao}
    setFormQualCartao={setFormQualCartao}
    handleDeleteAccount={handleDeleteAccount}
    tiposConta={TIPOS_CONTA}
    setEditingProfileId={setEditingProfileId}
    setAccBanco={setAccBanco}
    setAccNumeroConta={setAccNumeroConta}
    setAccNumeroAgencia={setAccNumeroAgencia}
    setAccPerfilConta={setAccPerfilConta}
    setAccTipoConta={setAccTipoConta}
    setAccSaldoInicial={setAccSaldoInicial}
    setAccPossuiCC={setAccPossuiCC}
    setAccLimiteCC={setAccLimiteCC}
    setAccFechamentoCC={setAccFechamentoCC}
    setAccVencimentoCC={setAccVencimentoCC}
    setIsAddAccountOpen={setIsAddAccountOpen}
    formContaOrigem={formContaOrigem}
    formContaDestino={formContaDestino}
    inverterContas={inverterContas}
    setAccountPickerOpen={setAccountPickerOpen}
    prazoMode={prazoMode}
    setPrazoMode={setPrazoMode}
    formDataTerminoFixa={formDataTerminoFixa}
    setFormDataTerminoFixa={setFormDataTerminoFixa}
    SEM_PRAZO_MESES={SEM_PRAZO_MESES}
    handleAddTransaction={handleAddTransaction}
    isSubmittingTransaction={isSubmittingTransaction}
    setModoCentro={setModoCentro}
    formTagCC={formTagCC}
    setFormTagCC={setFormTagCC}
    ccTags={ccTags}
    onRemoveCCTag={removeCCTag}
    onOpenTagModal={() => setShowModalTag(true)}
  />
);

const cardsPanelContent = (
  <NewTransactionCard
    forcedTipo="cartoes"
    hideTypeSwitcher
    onboardingStep={onboardingStep}
    formTipo={formTipo}
    setFormTipo={setFormTipo}
    creditCards={activeCreditCards as any}
    selectedCreditCardId={selectedCreditCardId}
    setSelectedCreditCardId={setSelectedCreditCardId}
    openAddAccountModal={openAddAccountModal}
    onOpenManageAccounts={openManageAccountsModal}
    openAddCreditCardModal={openAddCardModal}
    onOpenStatementImport={() => setIsCreditCardStatementImportOpen(true)}
    ccIsParceladoMode={ccIsParceladoMode}
    setCcIsParceladoMode={setCcIsParceladoMode}
    isParceladoMode={isParceladoMode}
    setIsParceladoMode={setIsParceladoMode}
    formParcelas={formParcelas}
    setFormParcelas={setFormParcelas}
    formTipoGasto={formTipoGasto}
    setFormTipoGasto={setFormTipoGasto}
    formDesc={formDesc}
    setFormDesc={setFormDesc}
    descriptionSuggestions={descriptionSuggestions}
    formValor={formValor}
    setFormValor={setFormValor}
    formData={formData}
    setFormData={setFormData}
    formPago={formPago}
    setFormPago={setFormPago}
    handleFormatCurrencyInput={handleFormatCurrencyInput}
    categorias={categorias}
    formCat={formCat}
    setFormCat={setFormCat}
    removerCategoria={removerCategoria}
    onOpenCategoriaModal={(tipo?: "despesa" | "receita") => {
      setModalCategoriaTargetTipo(tipo ?? null);
      setShowModalCategoria(true);
    }}
    formMetodo={formMetodo}
    setFormMetodo={setFormMetodo}
    profiles={profiles}
    formQualCartao={formQualCartao}
    setFormQualCartao={setFormQualCartao}
    handleDeleteAccount={handleDeleteAccount}
    tiposConta={TIPOS_CONTA}
    setEditingProfileId={setEditingProfileId}
    setAccBanco={setAccBanco}
    setAccNumeroConta={setAccNumeroConta}
    setAccNumeroAgencia={setAccNumeroAgencia}
    setAccPerfilConta={setAccPerfilConta}
    setAccTipoConta={setAccTipoConta}
    setAccSaldoInicial={setAccSaldoInicial}
    setAccPossuiCC={setAccPossuiCC}
    setAccLimiteCC={setAccLimiteCC}
    setAccFechamentoCC={setAccFechamentoCC}
    setAccVencimentoCC={setAccVencimentoCC}
    setIsAddAccountOpen={setIsAddAccountOpen}
    formContaOrigem={formContaOrigem}
    formContaDestino={formContaDestino}
    inverterContas={inverterContas}
    setAccountPickerOpen={setAccountPickerOpen}
    prazoMode={prazoMode}
    setPrazoMode={setPrazoMode}
    formDataTerminoFixa={formDataTerminoFixa}
    setFormDataTerminoFixa={setFormDataTerminoFixa}
    SEM_PRAZO_MESES={SEM_PRAZO_MESES}
    handleAddTransaction={handleAddTransaction}
    isSubmittingTransaction={isSubmittingTransaction}
    setModoCentro={setModoCentro}
    formTagCC={formTagCC}
    setFormTagCC={setFormTagCC}
    ccTags={ccTags}
    onRemoveCCTag={removeCCTag}
    onOpenTagModal={() => setShowModalTag(true)}
  />
);

const semPrazoResumoAlertsContent =
  semPrazoActionAlerts.length > 0 || semPrazoEndedAlerts.length > 0 ? (
    <div className="mt-4 space-y-3">
{semPrazoActionAlerts.map((item) => {
  const recorrenciaId = String(item.recorrenciaId ?? "").trim();
  const isRenewingSemPrazo =
    semPrazoRenewInFlightRef.current.has(recorrenciaId);
  const isCancelingSemPrazo =
    semPrazoCancelInFlightRef.current.has(recorrenciaId);
  const isDismissingSemPrazo =
    semPrazoDismissInFlightRef.current.has(recorrenciaId);
    const isAnySemPrazoActionBusy =
  isRenewingSemPrazo || isCancelingSemPrazo;

  return (
    <div
      key={`sem-prazo-acao-${item.recorrenciaId}`}
      className="rounded-[20px] border border-violet-200 bg-violet-50/90 px-4 py-4 shadow-sm dark:border-violet-900/60 dark:bg-violet-950/25"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[14px] font-semibold text-slate-900 dark:text-white">
            {item.descricao}
          </p>
          <p className="mt-1 text-[12px] text-slate-600 dark:text-slate-300">
            {formatSemPrazoDiasRestantes(item.diasRestantes)}
          </p>
          <p className="mt-1 text-[12px] text-slate-500 dark:text-slate-400">
            {item.tipoLabel}{item.perfilLabel ? ` • ${item.perfilLabel}` : ""}
          </p>
          <p className="mt-1 text-[12px] text-slate-500 dark:text-slate-400">
            Ciclo atual termina em {formatarData(item.ultimaData)}
          </p>
        </div>

        <div className="shrink-0 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-violet-700 shadow-sm dark:bg-white/10 dark:text-violet-300">
        {formatResumoBRL(item.valor)}
        </div>
      </div>

     <div
  className={`mt-3 flex flex-wrap gap-2 ${
    isAnySemPrazoActionBusy ? "pointer-events-none" : ""
  }`}
>
        <button
          type="button"
         disabled={isRenewingSemPrazo || isCancelingSemPrazo}
          onClick={() => handleRenovarRecorrenciaSemPrazo(recorrenciaId)}
          className="rounded-xl px-3 py-2 text-[12px] font-semibold text-white shadow-sm transition disabled:cursor-not-allowed disabled:opacity-60 hover:opacity-95"
          style={{
            background: "linear-gradient(135deg, #220055 0%, #4600ac 100%)",
          }}
        >
          {isRenewingSemPrazo ? "Renovando..." : "Renovar 12 meses"}
        </button>

        <button
          type="button"
          disabled={isCancelingSemPrazo || isRenewingSemPrazo}
          onClick={() => handleCancelarRenovacaoSemPrazo(recorrenciaId)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-[12px] font-semibold text-slate-700 transition disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:bg-white hover:bg-slate-50 dark:border-white/10 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-white/10 dark:disabled:hover:bg-slate-900"
        >
          {isCancelingSemPrazo ? "Cancelando..." : "Cancelar renovação"}
        </button>
      </div>
    </div>
  );
})}   

      {semPrazoEndedAlerts.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-[13px] font-bold uppercase tracking-[0.14em] text-amber-700 dark:text-amber-300">
              Encerradas
            </h3>
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
              {semPrazoEndedAlerts.length}
            </span>
          </div>

          {semPrazoEndedAlerts.map((item) => {
  const recorrenciaId = String(item.recorrenciaId ?? "").trim();
  const isRenewingSemPrazo =
    semPrazoRenewInFlightRef.current.has(recorrenciaId);
  const isDismissingSemPrazo =
    semPrazoDismissInFlightRef.current.has(recorrenciaId);
const isEndedSemPrazoBusy = isDismissingSemPrazo || isRenewingSemPrazo;

  return (
            <div
              key={`sem-prazo-encerrada-${item.recorrenciaId}`}
              className="rounded-[20px] border border-amber-200 bg-amber-50/90 px-4 py-4 shadow-sm dark:border-amber-900/60 dark:bg-amber-950/25"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold text-slate-900 dark:text-white">
                    {item.descricao}
                  </p>
                  <p className="mt-1 text-[12px] text-slate-600 dark:text-slate-300">
                    {formatSemPrazoEncerradaEm(item.ultimaData)}
                  </p>
                  <p className="mt-1 text-[12px] text-slate-500 dark:text-slate-400">
                    {item.tipoLabel}{item.perfilLabel ? ` • ${item.perfilLabel}` : ""}
                  </p>
                </div>

                <div className="shrink-0 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-amber-700 shadow-sm dark:bg-white/10 dark:text-amber-300">
                  {formatResumoBRL(item.valor)}
                </div>
              </div>

              <div
  className={`mt-3 flex flex-wrap justify-end gap-2 ${
    isEndedSemPrazoBusy ? "pointer-events-none" : ""
  }`}
>
<button
  type="button"
  disabled={isRenewingSemPrazo || isDismissingSemPrazo}
  onClick={() => handleRenovarRecorrenciaSemPrazo(recorrenciaId)}
  className="rounded-xl px-3 py-2 text-[12px] font-semibold text-white shadow-sm transition disabled:cursor-not-allowed disabled:opacity-60 hover:opacity-95"
  style={{
    background: "linear-gradient(135deg, #220055 0%, #4600ac 100%)",
  }}
>
  {isRenewingSemPrazo ? "Renovando..." : "Renovar 12 meses"}
</button>
<button
  type="button"
  disabled={isDismissingSemPrazo || isRenewingSemPrazo}
  onClick={() => handleDispensarRecorrenciaEncerrada(recorrenciaId)}
  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-[12px] font-semibold text-slate-700 transition disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:bg-white hover:bg-slate-50 dark:border-white/10 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-white/10 dark:disabled:hover:bg-slate-900"
>
  {isDismissingSemPrazo ? "Removendo..." : "Dispensar aviso"}
</button>
              </div>
            </div>
           );
})}
        </div>
      )}
    </div>
  ) : null;

const resumoAlertsCount =
  despesasVencendoHojeLista.length +
  despesasAtrasadasLista.length +
  receitasVencendoHojeLista.length +
  receitasAtrasadasLista.length +
  cartoesVencendoHojeLista.length +
  cartoesFechadosAguardandoPagamentoLista.length +
  cartoesAtrasadosLista.length +
  semPrazoActionAlerts.length +
  semPrazoEndedAlerts.length;

const hasResumoAlerts = resumoAlertsCount > 0;

const resumoItemClass =
  "flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200/70 bg-slate-50/70 px-3 py-3 text-left transition hover:border-slate-300 hover:bg-white dark:border-white/10 dark:bg-white/[0.035] dark:hover:bg-white/[0.06]";

const resumoItemStaticClass =
  "flex items-center justify-between gap-3 rounded-2xl border border-slate-200/70 bg-slate-50/70 px-3 py-3 dark:border-white/10 dark:bg-white/[0.035]";

 const resumoActionButtonClass =
  "shrink-0 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-[#4600ac] shadow-sm transition hover:border-[#4600ac]/25 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-violet-300/15 dark:bg-violet-400/10 dark:text-violet-200 dark:hover:bg-violet-400/15";

const resumoPanelContent = (
  <div className="space-y-4">
    {semPrazoResumoAlertsContent}

    {!hasResumoAlerts ? (
<div className="flex min-h-[calc(100vh-240px)] items-center justify-center px-6">
  <div className="w-full max-w-[380px] text-center">
    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,#220055_0%,#4600ac_100%)] text-xl text-white shadow-[0_10px_30px_rgba(70,0,172,0.22)] dark:shadow-[0_10px_30px_rgba(70,0,172,0.28)]">
      ✓
    </div>

    <h3 className="mt-5 text-[24px] font-semibold tracking-[-0.035em] text-slate-900 dark:text-white">
      Seu financeiro está em dia
    </h3>

<p className="mt-2.5 text-[12px] leading-5 text-slate-400 dark:text-slate-500">
  No momento, você não possui pendências,
  <br />
  vencimentos ou alertas no resumo diário.
</p>
  </div>
</div>
    ) : (
      <div className="space-y-4">
        {cartoesAtrasadosLista.length > 0 && (
          <section className="rounded-[26px] border border-rose-200/70 bg-white px-4 py-4 shadow-[0_10px_30px_rgba(15,23,42,0.05)] dark:border-rose-400/15 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-3">
              <div>
<div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                  Cartões
                </div>
<h3 className="mt-1 text-[15px] font-semibold text-rose-600 dark:text-rose-300">
                  Em atraso
                </h3>
              </div>

              <span className="rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
                {cartoesAtrasadosLista.length}
              </span>
            </div>

            <div className="mt-4 space-y-2.5">
              {cartoesAtrasadosLista.map((item) => (
                <button
                  key={`cartao_atraso_${item.cartaoId}_${item.ciclo}`}
                  type="button"
                  onClick={() => abrirFaturaPeloResumo(item.cartaoId, item.ciclo)}
                  className={resumoItemClass}
                >
                  <span className="text-[13px] font-semibold text-slate-900 dark:text-white">
                    {item.label} — {String(item.ciclo).slice(5, 7)}/{String(item.ciclo).slice(0, 4)}
                  </span>

<span className={resumoActionButtonClass}>
  Acessar fatura
</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {despesasVencendoHojeLista.length > 0 && (
          <section className="rounded-[26px] border border-slate-200/80 bg-white px-4 py-4 shadow-[0_10px_30px_rgba(15,23,42,0.05)] dark:border-white/10 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                  Despesas
                </div>
                <h3 className="mt-1 text-[15px] font-semibold text-slate-900 dark:text-white">
                  Vencendo hoje
                </h3>
              </div>

<span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-500 dark:bg-white/10 dark:text-slate-400">
  {despesasVencendoHojeLista.length}
</span>
            </div>

            <div className="mt-4 space-y-2.5">
              {despesasVencendoHojeLista.map((t: any) => (
<div
  key={`hoje_${String(t?.id ?? "")}`}
  className={resumoItemStaticClass}
>
  <div className="min-w-0 pr-3">
    <div className="truncate text-[13px] font-semibold text-slate-900 dark:text-white">
      {String(t?.descricao ?? "Despesa")}
    </div>

    <div className="mt-1 text-[11px] text-slate-500 dark:text-white/50">
      {formatarData(String(t?.data ?? ""))}
      {getResumoDespesaMeta(t) ? ` • ${getResumoDespesaMeta(t)}` : ""}
    </div>

    <div className="mt-1 text-[13px] font-semibold text-rose-600 dark:text-rose-300">
      {formatResumoBRL(Math.abs(Number(t?.valor ?? 0)))}
    </div>
  </div>

  <button
    type="button"
    onClick={() => togglePago(t)}
    disabled={isTogglePagoLocked(t)}
    className={resumoActionButtonClass}
  >
    {isTogglePagoLocked(t) ? "Pagando." : "Pagar"}
  </button>
</div>
              ))}
            </div>
          </section>
        )}

                {cartoesVencendoHojeLista.length > 0 && (
          <section className="rounded-[26px] border border-slate-200/80 bg-white px-4 py-4 shadow-[0_10px_30px_rgba(15,23,42,0.05)] dark:border-white/10 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                  Cartões
                </div>
                <h3 className="mt-1 text-[15px] font-semibold text-slate-900 dark:text-white">
                  Faturas vencendo hoje
                </h3>
              </div>

<span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-500 dark:bg-white/10 dark:text-slate-400">
  {cartoesVencendoHojeLista.length}
</span>
            </div>

            <div className="mt-4 space-y-2.5">
              {cartoesVencendoHojeLista.map((item) => (
                <button
                  key={`cartao_hoje_${item.cartaoId}`}
                  type="button"
                  onClick={() => abrirFaturaPeloResumo(item.cartaoId, item.ciclo)}
                  className="flex w-full items-center justify-between rounded-2xl bg-slate-50/90 px-3 py-3 text-left transition hover:bg-slate-100 dark:bg-white/[0.04] dark:hover:bg-white/[0.07]"
                >
                  <span className="text-[13px] font-semibold text-slate-900 dark:text-white">
                    {item.label}
                  </span>

<span className={resumoActionButtonClass}>
  Acessar fatura
</span>
                </button>
              ))}
            </div>
          </section>
        )}


        {despesasAtrasadasLista.length > 0 && (
          <section className="rounded-[26px] border border-rose-200/70 bg-white px-4 py-4 shadow-[0_10px_30px_rgba(15,23,42,0.05)] dark:border-rose-400/15 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-3">
              <div>
<div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
  Despesas
</div>
<h3 className="mt-1 text-[15px] font-semibold text-rose-600 dark:text-rose-300">
  Em atraso
</h3>
              </div>

              <span className="rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
                {despesasAtrasadasLista.length}
              </span>
            </div>

            <div className="mt-4 space-y-2.5">
              {despesasAtrasadasLista.map((t: any) => (
<div
  key={`atraso_${String(t?.id ?? "")}`}
  className={resumoItemStaticClass}
>
  <div className="min-w-0 pr-3">
    <div className="truncate text-[13px] font-semibold text-slate-900 dark:text-white">
      {String(t?.descricao ?? "Despesa")}
    </div>

    <div className="mt-1 text-[11px] text-slate-500 dark:text-white/50">
      {formatarData(String(t?.data ?? ""))}
      {getResumoDespesaMeta(t) ? ` • ${getResumoDespesaMeta(t)}` : ""}
    </div>

    <div className="mt-1 text-[13px] font-semibold text-rose-600 dark:text-rose-300">
      {formatResumoBRL(Math.abs(Number(t?.valor ?? 0)))}
    </div>
  </div>

  <button
    type="button"
    onClick={() => togglePago(t)}
    disabled={isTogglePagoLocked(t)}
    className={resumoActionButtonClass}
  >
    {isTogglePagoLocked(t) ? "Pagando." : "Pagar"}
  </button>
</div>
              ))}
            </div>
          </section>
        )}

        {receitasVencendoHojeLista.length > 0 && (
          <section className="rounded-[26px] border border-slate-200/80 bg-white px-4 py-4 shadow-[0_10px_30px_rgba(15,23,42,0.05)] dark:border-white/10 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                  Receitas
                </div>
                <h3 className="mt-1 text-[15px] font-semibold text-slate-900 dark:text-white">
                  Vencendo hoje
                </h3>
              </div>

              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                {receitasVencendoHojeLista.length}
              </span>
            </div>

            <div className="mt-4 space-y-2.5">
              {receitasVencendoHojeLista.map((t: any) => (
<div
  key={`receita_hoje_${String(t?.id ?? "")}`}
  className={resumoItemStaticClass}
>
  <div className="min-w-0 pr-3">
    <div className="truncate text-[13px] font-semibold text-slate-900 dark:text-white">
      {String(t?.descricao ?? "Receita")}
    </div>

    <div className="mt-1 text-[11px] text-slate-500 dark:text-white/50">
      {formatarData(String(t?.data ?? ""))}
      {getResumoReceitaMeta(t) ? ` • ${getResumoReceitaMeta(t)}` : ""}
    </div>

    <div className="mt-1 text-[13px] font-semibold text-emerald-600 dark:text-emerald-300">
      {formatResumoBRL(Math.abs(Number(t?.valor ?? 0)))}
    </div>
  </div>

  <button
    type="button"
    onClick={() => togglePago(t)}
    disabled={isTogglePagoLocked(t)}
    className={resumoActionButtonClass}
  >
    {isTogglePagoLocked(t) ? "Marcando." : "Recebido"}
  </button>
</div>
              ))}
            </div>
          </section>
        )}

        {receitasAtrasadasLista.length > 0 && (
<section className="rounded-[26px] border border-rose-200/70 bg-white px-4 py-4 shadow-[0_10px_30px_rgba(15,23,42,0.05)] dark:border-rose-400/15 dark:bg-slate-900">
  <div className="flex items-center justify-between gap-3">
    <div>
<div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
        Receitas
      </div>
<h3 className="mt-1 text-[15px] font-semibold text-rose-600 dark:text-rose-300">
        Em atraso
      </h3>
    </div>

    <span className="rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
      {receitasAtrasadasLista.length}
    </span>
  </div>

            <div className="mt-4 space-y-2.5">
              {receitasAtrasadasLista.map((t: any) => (
<div
  key={`receita_atraso_${String(t?.id ?? "")}`}
  className={resumoItemStaticClass}
>
  <div className="min-w-0 pr-3">
    <div className="truncate text-[13px] font-semibold text-slate-900 dark:text-white">
      {String(t?.descricao ?? "Receita")}
    </div>

    <div className="mt-1 truncate text-[11px] text-slate-500 dark:text-white/50">
      {[
        formatarData(String(t?.data ?? "")),
        getContaLabel(
          profiles.find(
            (p: any) =>
              asId(p?.id) ===
              asId(
                (t as any)?.profileId ??
                  (t as any)?.contaId ??
                  (t as any)?.qualConta ??
                  ""
              )
          )
        ),
        getContaBadge(
          profiles.find(
            (p: any) =>
              asId(p?.id) ===
              asId(
                (t as any)?.profileId ??
                  (t as any)?.contaId ??
                  (t as any)?.qualConta ??
                  ""
              )
          )
        ),
      ]
        .filter(Boolean)
        .join(" • ")}
    </div>

    <div className="mt-1 text-[13px] font-semibold text-emerald-600 dark:text-emerald-300">
      {formatResumoBRL(Math.abs(Number(t?.valor ?? 0)))}
    </div>
  </div>

  <button
    type="button"
    onClick={() => togglePago(t)}
    disabled={isTogglePagoLocked(t)}
    className={resumoActionButtonClass}
  >
    {isTogglePagoLocked(t) ? "Marcando." : "Recebido"}
  </button>
</div>
              ))}
            </div>
          </section>
        )}

        {cartoesFechadosAguardandoPagamentoLista.length > 0 && (
<section className="rounded-[26px] border border-slate-200/80 bg-white px-4 py-4 shadow-[0_10px_30px_rgba(15,23,42,0.05)] dark:border-white/10 dark:bg-slate-900">
  <div className="flex items-center justify-between gap-3">
    <div>
      <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
        Cartões
      </div>
      <h3 className="mt-1 text-[15px] font-semibold text-slate-900 dark:text-white">
        Faturas aguardando pagamento
      </h3>
    </div>

    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-500 dark:bg-white/10 dark:text-slate-400">
      {cartoesFechadosAguardandoPagamentoLista.length}
    </span>
  </div>

            <div className="mt-4 space-y-2.5">
              {cartoesFechadosAguardandoPagamentoLista.map((item) => (
                <button
                  key={`cartao_pendente_${item.cartaoId}_${item.ciclo}`}
                  type="button"
                  onClick={() => abrirFaturaPeloResumo(item.cartaoId, item.ciclo)}
className={resumoItemClass}             >
<div className="min-w-0">
  <span className="block truncate text-[13px] font-semibold text-slate-900 dark:text-white">
    {item.label}
  </span>

  {item.vencimentoLabel ? (
    <span className="mt-1 block text-[12px] font-medium text-slate-500 dark:text-slate-400">
      Vence em {item.vencimentoLabel}
    </span>
  ) : null}

  <span className="mt-1 block text-[13px] font-semibold text-rose-500 dark:text-rose-400">
    {item.valorLabel}
  </span>
</div>

<span className={resumoActionButtonClass}>
  Pagar
</span>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    )}
                    {proximosVencimentosLista.length > 0 && (
                      <section className="rounded-[26px] border border-slate-200/60 bg-white/95 px-4 py-4 shadow-[0_8px_22px_rgba(15,23,42,0.035)] dark:border-white/10 dark:bg-slate-900/95">
    <div className="flex items-center justify-between gap-3">
      <div>
        <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
          Despesas
        </div>
        <h3 className="mt-1 text-[15px] font-semibold text-slate-700 dark:text-slate-200">
          Próximos vencimentos
        </h3>
        <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
          Nos próximos {proximosVencimentosDias} dias
        </p>
      </div>

      <span className="rounded-full border border-slate-200/50 bg-slate-50/70 px-2.5 py-1 text-[11px] font-semibold text-slate-500 dark:border-white/10 dark:bg-white/5 dark:text-slate-400">
        {proximosVencimentosLista.length}
      </span>
    </div>

    <div className="mt-4 space-y-2.5">
      {proximosVencimentosLista.map((t: any) => (
<div
  key={`proximo_vencimento_${String(t?.id ?? "")}`}
  className="group flex items-center justify-between gap-3 rounded-2xl border border-slate-200/50 bg-slate-50/45 px-3 py-3 opacity-65 transition-all duration-200 hover:opacity-100 hover:border-slate-200/70 hover:bg-slate-50/80 dark:border-white/10 dark:bg-white/[0.02] dark:hover:bg-white/[0.05]"
>
  <div className="min-w-0 pr-3">
    <div className="truncate text-[13px] font-semibold text-slate-900 dark:text-white">
      {String(t?.descricao ?? "Despesa")}
    </div>

    <div className="mt-1 text-[11px] text-slate-500 dark:text-white/50">
      {formatarData(String(t?.data ?? ""))}
      {getResumoDespesaMeta(t) ? ` • ${getResumoDespesaMeta(t)}` : ""}
    </div>

    <div className="mt-1 text-[13px] font-semibold text-slate-700 dark:text-slate-200">
      {formatResumoBRL(Math.abs(Number(t?.valor ?? 0)))}
    </div>
  </div>

  <button
    type="button"
    onClick={() => togglePago(t)}
    disabled={isTogglePagoLocked(t)}
    className="shrink-0 rounded-xl border border-slate-200/80 bg-white/80 px-3 py-1.5 text-[11px] font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-white hover:text-slate-800 disabled:cursor-not-allowed disabled:opacity-60 dark:border-white/15 dark:bg-white/[0.04] dark:text-slate-300 dark:hover:bg-white/[0.08] dark:hover:text-slate-100"
  >
    {isTogglePagoLocked(t) ? "Pagando." : "Pagar"}
  </button>
</div>
      ))}
    </div>
  </section>
)}
  </div>
);

const notificationsPanelContent = (
  <div className="space-y-3">
    {!selectedNotification ? (
      <>

        {notificationsSorted.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-4 text-[13px] text-slate-500 shadow-sm dark:border-white/10 dark:bg-slate-900 dark:text-slate-400">
            Nenhuma notificação por enquanto.
          </div>
        ) : (
          notificationsSorted.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleOpenNotification(item.id)}
             className={`w-full rounded-2xl border p-3.5 text-left shadow-sm transition-colors ${
item.read
  ? "border-slate-200 bg-white hover:bg-slate-50 dark:border-white/10 dark:bg-slate-900 dark:hover:bg-white/5"
  : "border-violet-200 bg-violet-50/70 hover:bg-violet-100/70 dark:border-violet-400/20 dark:bg-violet-500/10 dark:hover:bg-violet-500/15"
              }`}
            >
             <div className="flex items-start justify-between gap-2.5">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide ${getNotificationTypeClasses(
                        item.type
                      )}`}
                    >
                      {getNotificationTypeLabel(item.type)}
                    </span>

                    {!item.read && (
                      <span className="rounded-full bg-[#6d28d9] px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white">
                        Não lida
                      </span>
                    )}
                  </div>

                  <h4 className="mt-3 text-[15px] font-bold text-slate-900 dark:text-white">
                    {item.title}
                  </h4>

                  <p className="mt-1 text-[12px] leading-5 text-slate-600 dark:text-slate-300">
                    {item.preview}
                  </p>
                </div>

                <span className="shrink-0 text-[10px] font-medium text-slate-400 dark:text-slate-500">
                  {formatNotificationDate(item.date)}
                </span>
              </div>
            </button>
          ))
        )}
      </>
    ) : (
      <div className="bg-transparent p-0 shadow-none">
        <button
          type="button"
          onClick={handleBackToNotifications}
          className="mb-4 inline-flex items-center gap-2 rounded-2xl border border-slate-200 px-3 py-2 text-[13px] font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/5"
        >
          ← Voltar para notificações
        </button>

        {selectedNotification && (
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide ${getNotificationTypeClasses(
                  selectedNotification.type
                )}`}
              >
                {getNotificationTypeLabel(selectedNotification.type)}
              </span>

              <span className="text-[12px] font-medium text-slate-400 dark:text-slate-500">
                {formatNotificationDate(selectedNotification.date)}
              </span>
            </div>

            <h3 className="mt-4 text-[20px] font-bold leading-tight text-slate-900 dark:text-white">
              {selectedNotification.title}
            </h3>

            <div className="mt-4 rounded-2xl bg-slate-50 px-4 py-4 text-[14px] leading-7 text-slate-700 dark:bg-slate-950 dark:text-slate-200">
              {selectedNotification.message}
            </div>
          </div>
        )}
      </div>
    )}
  </div>
);



const sidebarPanels: Partial<Record<Exclude<SidebarPanelKey, null>, React.ReactNode>> = {
  resumo: resumoPanelContent,
  despesa: expensePanelContent,
  receita: incomePanelContent,
  transferencia: transferPanelContent,
  cartoes: cardsPanelContent,
  notificacoes: notificationsPanelContent,
};

const handleOnboardingLater = async () => {
  try {
    const { error: updateError } = await supabase.auth.updateUser({
      data: { display_name: "" },
    });

    if (updateError) {
      toastCompact("Não foi possível limpar o onboarding.", "error");
      return;
    }

    setDisplayName("");
    setConfirmedDisplayName("");
    setIsEditingDisplayName(true);

    resetAddAccountForm();
    setIsAddAccountOpen(false);
    setEditingProfileId(null);

    await supabase.auth.signOut();
  } catch (err) {
    console.error("ERRO AO ADIAR ONBOARDING:", err);
    toastCompact("Erro ao voltar para o login.", "error");
  }
};

const handleLogout = async () => {
  await supabase.auth.signOut({ scope: "local" });
  setSettingsOpen(false);
};

return (
<SidebarShell
  userEmail={session?.user?.email}
  userDisplayName={greetingName}
  onEditDisplayName={openEditNameModal}
  panelContent={sidebarPanels}
  onPanelOpen={handleSidebarOpen}
  unreadNotificationsCount={unreadNotificationsCount}
  resumoAlertsCount={resumoAlertsCount}
  showGlobalOverlay={appBloqueado}
  viewResetSignal={applicationViewResetSignal}
>

  <div className="min-h-screen pb-10 bg-slate-50 dark:bg-slate-950 transition-colors duration-300">
{appBloqueado && (
  <div className="fixed inset-0 z-[200] flex items-center justify-center px-6">
    <div className="w-full max-w-[620px] rounded-[24px] border border-slate-200 bg-white px-6 py-6 shadow-[0_14px_36px_rgba(15,23,42,0.12)] dark:border-white/10 dark:bg-slate-900 md:px-7 md:py-7">
      <div className="flex items-start justify-between gap-4">
        <div className="pr-2">
          <div className="inline-flex rounded-full bg-[#40009c]/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#40009c] dark:bg-[#40009c]/15 dark:text-violet-200">
            Primeiros passos
          </div>

          <h2 className="mt-4 text-[34px] font-bold leading-[1.02] tracking-[-0.04em] text-slate-900 dark:text-white md:text-[40px]">
            {onboardingStep === "nome"
              ? "Bem-vindo ao FluxMoney"
              : onboardingStep === "conta"
              ? "Agora vamos criar sua primeira conta"
              : "Conecte seu WhatsApp"}
          </h2>

          <p className="mt-4 max-w-[470px] text-[14px] leading-7 text-slate-600 dark:text-slate-300">
            {onboardingStep === "nome"
              ? "Antes de começar, confirme como você quer ser chamado. Depois disso, vamos criar sua primeira conta para liberar os lançamentos e o restante do app."
              : onboardingStep === "conta"
              ? "Perfeito. Agora cadastre sua primeira conta para liberar os lançamentos e continuar usando o FluxMoney."
              : "Informe o número que você usará para conversar com o assistente financeiro do FluxMoney. Você poderá cadastrar ou alterar esse número depois nas configurações."}
          </p>
        </div>

        <div className="mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#40009c] text-lg text-white shadow-sm">
          {onboardingStep === "nome"
            ? "👋"
            : onboardingStep === "conta"
            ? "🏦"
            : "📱"}
        </div>
      </div>

{onboardingView === "panel" && (
  <div className="mt-6 grid gap-3 md:grid-cols-3">
    <button
      type="button"
      onClick={() => setOnboardingView("nome")}
      className={`group relative rounded-[20px] border px-4 py-4 text-left transition ${
        onboardingNomeDone
          ? "border-emerald-200/80 bg-emerald-50/70 dark:border-emerald-400/20 dark:bg-emerald-500/10"
          : onboardingNextRequiredStage === "nome"
          ? "border-violet-300 bg-violet-50/70 shadow-[0_8px_28px_rgba(64,0,156,0.14)] dark:border-violet-300/40 dark:bg-violet-500/10 motion-safe:animate-pulse motion-reduce:animate-none"
          : "border-slate-200 bg-white dark:border-white/10 dark:bg-slate-900"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-[14px] font-semibold text-slate-900 dark:text-white">1. Defina seu nome</h3>
        {onboardingNomeDone && (
          <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-emerald-500/15 px-1.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
            ✓
          </span>
        )}
      </div>
      <p className="mt-1.5 text-[13px] leading-6 text-slate-500 dark:text-slate-400">
        Escolha como o FluxMoney deve te chamar dentro do app.
      </p>
    </button>

    <button
      type="button"
      onClick={() => {
        if (!canOpenContaStage) return;
        setOnboardingView("conta");
      }}
      disabled={!canOpenContaStage}
      className={`group relative rounded-[20px] border px-4 py-4 text-left transition disabled:cursor-not-allowed disabled:opacity-70 ${
        onboardingContaDone
          ? "border-emerald-200/80 bg-emerald-50/70 dark:border-emerald-400/20 dark:bg-emerald-500/10"
          : onboardingNextRequiredStage === "conta"
          ? "border-violet-300 bg-violet-50/70 shadow-[0_8px_28px_rgba(64,0,156,0.14)] dark:border-violet-300/40 dark:bg-violet-500/10 motion-safe:animate-pulse motion-reduce:animate-none"
          : "border-slate-200 bg-white dark:border-white/10 dark:bg-slate-900"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-[14px] font-semibold text-slate-900 dark:text-white">2. Cadastre sua primeira conta</h3>
        {onboardingContaDone && (
          <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-emerald-500/15 px-1.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
            ✓
          </span>
        )}
      </div>
      <p className="mt-1.5 text-[13px] leading-6 text-slate-500 dark:text-slate-400">
        Depois disso, seus lançamentos e demais áreas ficam liberados.
      </p>
    </button>

    <button
      type="button"
      onClick={() => {
        if (!canOpenWhatsappStage) return;
        setOnboardingView("whatsapp");
      }}
      disabled={!canOpenWhatsappStage}
      className={`group relative rounded-[20px] border px-4 py-4 text-left transition disabled:cursor-not-allowed disabled:opacity-70 ${
        onboardingWhatsappDone
          ? "border-emerald-200/80 bg-emerald-50/70 dark:border-emerald-400/20 dark:bg-emerald-500/10"
          : onboardingNextRequiredStage === "whatsapp"
          ? "border-violet-300 bg-violet-50/70 shadow-[0_8px_28px_rgba(64,0,156,0.14)] dark:border-violet-300/40 dark:bg-violet-500/10 motion-safe:animate-pulse motion-reduce:animate-none"
          : "border-slate-200 bg-white dark:border-white/10 dark:bg-slate-900"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-[14px] font-semibold text-slate-900 dark:text-white">
          3. Conecte seu WhatsApp (opcional)
        </h3>
        {onboardingWhatsappDone && (
          <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-emerald-500/15 px-1.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
            ✓
          </span>
        )}
      </div>
      <p className="mt-1.5 text-[13px] leading-6 text-slate-500 dark:text-slate-400">
        Você pode salvar agora ou fazer isso depois nas configurações.
      </p>
    </button>
  </div>
)}

{onboardingView === "nome" && (
  <div className="mt-6">
    <div className="rounded-[20px] border border-slate-200 bg-white px-4 py-4 dark:border-white/10 dark:bg-slate-900">
      <h3 className="text-[15px] font-semibold text-slate-900 dark:text-white">Defina seu nome</h3>

      <p className="mt-2 max-w-[500px] text-[13px] leading-6 text-slate-500 dark:text-slate-400">
        Antes de continuar, confirme como você quer ser chamado dentro do FluxMoney.
      </p>

      <div className="mt-4">
        <label className="block text-[14px] font-semibold text-slate-700 dark:text-slate-200">
          Como você quer ser chamado?
        </label>

        <input
          type="text"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          placeholder="Digite seu nome"
          className="mt-3 h-[48px] w-full max-w-[280px] rounded-2xl border border-violet-200 bg-white px-4 text-[14px] text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#40009c] focus:ring-4 focus:ring-[#40009c]/10 dark:border-white/10 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500"
        />
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-start gap-2.5">
        <button
          type="button"
          onClick={handleSaveOnboardingName}
          className="inline-flex h-9 min-w-[148px] items-center justify-center rounded-2xl bg-[#40009c] px-3.5 text-[13px] font-semibold text-white transition hover:brightness-110 sm:min-w-[156px]"
        >
          Salvar nome
        </button>

        <button
          type="button"
          onClick={() => setOnboardingView("panel")}
          className="inline-flex h-10 items-center justify-center rounded-2xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-white/10 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-white/5"
        >
          Voltar para etapas
        </button>

        <button
          type="button"
          onClick={handleOnboardingLater}
          className="inline-flex h-8 min-w-[148px] items-center justify-center rounded-2xl px-3 text-[13px] font-medium text-slate-400 transition hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300 sm:min-w-[156px]"
        >
          Cadastrar mais tarde
        </button>
      </div>
    </div>
  </div>
)}

{onboardingView === "conta" && (
  <div className="mt-6">
    <div className="rounded-[20px] border border-slate-200 bg-white px-4 py-4 dark:border-white/10 dark:bg-slate-900">
      <h3 className="text-[15px] font-semibold text-slate-900 dark:text-white">
        Sua primeira conta
      </h3>

      <p className="mt-2 max-w-[500px] text-[13px] leading-6 text-slate-500 dark:text-slate-400">
        Cadastre uma conta bancária para começar a lançar entradas, saídas e organizar seu financeiro.
      </p>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <button
          type="button"
          onClick={() => {
            openAddAccountModal();
          }}
          className="inline-flex h-11 items-center justify-center rounded-2xl bg-[#40009c] px-5 text-sm font-semibold text-white transition hover:brightness-110"
        >
          Cadastrar primeira conta
        </button>

        <button
          type="button"
          onClick={() => setOnboardingView("panel")}
          className="inline-flex h-10 items-center justify-center rounded-2xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-white/10 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-white/5"
        >
          Voltar para etapas
        </button>
      </div>
    </div>
  </div>
)}

{onboardingView === "whatsapp" && (
  <div className="mt-6">
    <div className="rounded-[20px] border border-slate-200 bg-white px-4 py-4 dark:border-white/10 dark:bg-slate-900">
      <div className="mt-4">
        <label className="block text-[14px] font-semibold text-slate-700 dark:text-slate-200">
          WhatsApp com DDD
        </label>

        <input
          type="tel"
          value={onboardingWhatsapp}
          onChange={(e) =>
            setOnboardingWhatsapp(formatWhatsappForDisplay(e.target.value))
          }
          placeholder="(41) 99999-9999"
          className="mt-3 h-[48px] w-full max-w-[280px] rounded-2xl border border-violet-200 bg-white px-4 text-[14px] text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#40009c] focus:ring-4 focus:ring-[#40009c]/10 dark:border-white/10 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500"
        />
      </div>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <button
          type="button"
          onClick={handleSaveOnboardingWhatsapp}
          disabled={onboardingWhatsappSaving}
          className="inline-flex h-10 items-center justify-center rounded-2xl bg-[#40009c] px-4 text-sm font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {onboardingWhatsappSaving ? "Salvando..." : "Salvar e começar"}
        </button>

        <button
          type="button"
          onClick={handleSkipOnboardingWhatsapp}
          disabled={onboardingWhatsappSaving}
          className="inline-flex h-10 items-center justify-center rounded-2xl px-2 text-sm font-medium text-slate-400 transition hover:text-slate-600 disabled:cursor-not-allowed disabled:opacity-60 dark:text-slate-500 dark:hover:text-slate-300"
        >
          Fazer isso depois
        </button>

        <button
          type="button"
          onClick={() => setOnboardingView("panel")}
          disabled={onboardingWhatsappSaving}
          className="inline-flex h-10 items-center justify-center rounded-2xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-white/10 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-white/5"
        >
          Voltar para etapas
        </button>
      </div>
    </div>
  </div>
)}
    </div>
  </div>
)}
    {checkoutSuccessBanner}
    {cancelScheduledBanner}
    {billingReturnBanner}
   
       {helpModalMode && (
      <div className="fixed inset-0 z-[9998] flex items-center justify-center bg-slate-950/45 px-4 py-6 backdrop-blur-sm">
<div className="relative w-full max-w-[680px] overflow-hidden rounded-[18px] border border-slate-200/80 bg-white shadow-[0_24px_70px_rgba(15,23,42,0.20)] dark:border-white/10 dark:bg-slate-900">          <button
            type="button"
            onClick={() => setHelpModalMode(null)}
            className="absolute right-4 top-4 z-10 inline-flex h-9 w-9 items-center justify-center rounded-2xl border border-slate-200/80 bg-white/85 text-slate-500 transition hover:bg-slate-50 hover:text-slate-900 dark:border-white/10 dark:bg-slate-950/70 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
            title="Fechar"
            aria-label="Fechar ajuda"
          >
            <X className="h-4 w-4" />
          </button>

{helpModalMode === "tutorial" && <HelpTutorialContent />}

          {helpModalMode === "support" && (
            <div className="flux-help-modal-scroll max-h-[84vh] overflow-y-auto px-5 py-4 md:px-7 md:py-5">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#40009c]/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#40009c] dark:bg-violet-500/15 dark:text-violet-200">
                <Headphones className="h-3.5 w-3.5" />
                Suporte
              </div>

              <h2 className="mt-4 pr-10 text-[28px] font-bold tracking-[-0.04em] text-slate-950 dark:text-white md:text-[34px]">
                Fale com nosso SAC
              </h2>

<div className="mt-3 max-w-[640px] space-y-2">
  <p className="text-[14px] leading-6 text-slate-600 dark:text-slate-300">
    Descreva sua dúvida, problema ou sugestão com o máximo de detalhes.
    <br />
    <strong className="font-semibold text-slate-800 dark:text-slate-100">
      Nosso prazo de resposta é de até 48h.
    </strong>
  </p>

  <div className="rounded-2xl border border-violet-200/80 bg-violet-50/70 px-3 py-2 text-[12.5px] font-medium leading-5 text-violet-900 dark:border-violet-400/20 dark:bg-violet-500/10 dark:text-violet-100">
    Caso não encontre nossa resposta após esse período, verifique também sua
    caixa de spam ou lixo eletrônico.
  </div>
</div>

             <form
className="mt-5 grid gap-3"
  onSubmit={(e) => {
    e.preventDefault();
    void handleSubmitSupportTicket();
  }}
>
<div className="mt-5 grid gap-3 md:grid-cols-[1fr_220px]">
  <div>
    <label className="block text-[11px] font-bold uppercase tracking-[0.22em] text-slate-400 dark:text-slate-500">
      Nome
    </label>

    <input
      type="text"
      value={supportForm.nome}
      onChange={(e) =>
        setSupportForm((prev) => ({
          ...prev,
          nome: e.target.value,
        }))
      }
      placeholder="Seu nome"
      className="mt-2 h-11 w-full rounded-[14px] border border-slate-200 bg-white px-4 text-[14px] font-medium text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#40009c] focus:ring-4 focus:ring-[#40009c]/10 dark:border-white/10 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500"
    />
  </div>

  <div>
    <label className="block text-[11px] font-bold uppercase tracking-[0.22em] text-slate-400 dark:text-slate-500">
      WhatsApp
    </label>

    <input
      type="text"
      value={supportForm.whatsapp}
      onChange={(e) =>
        setSupportForm((prev) => ({
          ...prev,
          whatsapp: e.target.value,
        }))
      }
      placeholder="(00) 00000-0000"
      className="mt-2 h-11 w-full rounded-[14px] border border-slate-200 bg-white px-4 text-[14px] font-medium text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#40009c] focus:ring-4 focus:ring-[#40009c]/10 dark:border-white/10 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500"
    />
  </div>
</div>

<label className="grid gap-1.5 text-[12px] font-bold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
  Email de acesso
  <input
    type="email"
    value={supportForm.email}
    readOnly
    tabIndex={-1}
    title="Este é o email de acesso da sua conta FluxMoney."
    className="h-11 cursor-not-allowed rounded-2xl border border-slate-200 bg-slate-50 px-3 text-[14px] font-semibold normal-case tracking-normal text-slate-500 outline-none opacity-80 dark:border-white/10 dark:bg-slate-950/60 dark:text-slate-400"
    placeholder="seu@email.com"
  />
</label>

                <label className="grid gap-1 text-[12px] font-bold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                  Descrição
                  <textarea
                    value={supportForm.mensagem}
                    onChange={(e) =>
                      setSupportForm((prev) => ({ ...prev, mensagem: e.target.value }))
                    }
                    rows={3}
className="mt-2 min-h-[92px] w-full resize-none rounded-[14px] border border-slate-200 bg-white px-4 py-3 text-[14px] font-medium normal-case leading-6 tracking-normal text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#40009c] focus:ring-4 focus:ring-[#40009c]/10 dark:border-white/10 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500"                    placeholder="Descreva sua dúvida ou problema..."
                  />
                </label>

                <label className="mt-3 flex h-11 cursor-pointer items-center justify-between gap-4 rounded-[14px] border border-dashed border-slate-200 bg-white px-4 text-[13px] font-semibold text-slate-500 transition hover:border-[#40009c]/40 hover:bg-violet-50/50 dark:border-white/10 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-white/5">
                  <span className="inline-flex items-center gap-2">
                    <Paperclip className="h-4 w-4" />
                    {supportForm.arquivo ? supportForm.arquivo.name : "Anexar print ou arquivo"}
                  </span>
                  <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#40009c] dark:text-violet-300">
                    Escolher
                  </span>
                  <input
                    type="file"
                    className="hidden"
                    accept="image/png,image/jpeg,image/webp,application/pdf"
                    onChange={(e) =>
                      setSupportForm((prev) => ({
                        ...prev,
                        arquivo: e.target.files?.[0] ?? null,
                      }))
                    }
                  />
                </label>

<button
  type="submit"
  disabled={supportSending}
className="mt-3 flex h-12 w-full items-center justify-center rounded-[14px] bg-[#40009c] px-5 text-[13px] font-bold uppercase tracking-[0.16em] text-white shadow-[0_14px_30px_rgba(64,0,156,0.22)] transition hover:-translate-y-0.5 hover:bg-[#360086] disabled:cursor-not-allowed disabled:opacity-60">
                  <Send className="h-4 w-4" />
                  {supportSending ? "Enviando..." : "Enviar solicitação"}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    )}

<Toaster
  position="bottom-center"
  gutter={8}
containerStyle={{
  bottom: 56,
  left: 0,
  right: 0,
  zIndex: 999999,
}}
  toastOptions={{
    duration: 2600,
    style: {
      maxWidth: "320px",
      minWidth: "260px",
      padding: "8px 12px",
      borderRadius: "14px",
      fontSize: "13px",
      lineHeight: "18px",
      background: "#eef2f7",
      color: "#0f172a",
      border: "1px solid #cbd5e1",
      boxShadow: "0 12px 28px rgba(15, 23, 42, 0.18)",
      zIndex: 999999,
    },
  }}
/>

<div className="w-full xl:[zoom:0.78]">
<div
  className="
    sticky top-0 z-50
    border-b border-slate-200/80 bg-white
    dark:border-white/10 dark:bg-slate-950
  "
  style={{ height: `${TOP_BAR_HEIGHT}px` }}
>
  <div className="pointer-events-none absolute bottom-0 left-0 hidden md:block w-4 border-b border-slate-200/70 dark:border-white/10" />
<div
  className="relative mx-auto grid h-[76px] w-full max-w-[1250px] translate-y-3 grid-cols-[auto_1fr_auto] items-center gap-4 px-3 lg:px-4"
>
  <div className="flex min-w-0 items-center justify-start pl-4 md:min-w-[190px] md:pl-6 lg:pl-4">
    <FluxMoneyLogo compact />
  </div>

  <div className="hidden md:block">
    <AppHeaderNav
      activeTab={activeTab}
      onTabChange={handleHeaderTabChange}
      onHomeClick={resetApplicationView}
    />
  </div>

  <div className="hidden min-w-[190px] md:block" />

  <div className="absolute right-3 top-1/2 z-[90] flex -translate-y-1/2 items-center md:hidden">
    <button
      type="button"
      onClick={() => setIsMobileHeaderMenuOpen((prev) => !prev)}
      className="
  inline-flex h-11 w-11 items-center justify-center rounded-2xl
  border border-violet-200/80
  bg-white/90 text-[#40009c]
  shadow-[0_14px_35px_rgba(15,23,42,0.12)]
  backdrop-blur-xl transition active:scale-[0.97]
  dark:border-white/10 dark:bg-white/5 dark:text-white
  dark:shadow-[0_14px_35px_rgba(0,0,0,0.18)]
"
      aria-label={isMobileHeaderMenuOpen ? "Fechar menu" : "Abrir menu"}
      aria-expanded={isMobileHeaderMenuOpen}
    >
      {isMobileHeaderMenuOpen ? (
        <X className="h-5 w-5" strokeWidth={2.2} />
      ) : (
        <Menu className="h-5 w-5" strokeWidth={2.2} />
      )}
    </button>

    {isMobileHeaderMenuOpen && (
      <div className="absolute right-0 top-14 z-[100] w-56 overflow-hidden rounded-3xl border border-white/10 bg-slate-950/95 p-2 shadow-[0_22px_60px_rgba(0,0,0,0.38)] backdrop-blur-2xl">
        {[
          { key: "transacoes", label: "Transações" },
          { key: "cartoes", label: "Cartões" },
          { key: "gastos", label: "Análise" },
          { key: "projecao", label: "Projeção" },
        ].map((item) => {
          const active = activeTab === item.key;

          return (
            <button
              key={item.key}
              type="button"
              onClick={() => handleHeaderTabChange(item.key as TabType)}
              className={[
                "flex h-11 w-full items-center justify-between rounded-2xl px-4 text-left text-sm font-bold transition",
                active
                  ? "bg-violet-600 text-white shadow-[0_14px_34px_rgba(109,40,217,0.28)]"
                  : "text-slate-300 hover:bg-white/8 hover:text-white",
              ].join(" ")}
            >
              <span>{item.label}</span>
              {active && <span className="h-2 w-2 rounded-full bg-white" />}
            </button>
          );
        })}
      </div>
    )}
  </div>

<div className="absolute right-3 hidden items-center gap-2 md:flex lg:right-4">
  <div ref={helpMenuRef} className="relative">
    <button
      type="button"
      onClick={() => setHelpMenuOpen((prev) => !prev)}
      className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-violet-200 bg-transparent text-[#40009c] transition hover:border-violet-300 hover:bg-violet-50/70 hover:text-[#360086] dark:border-violet-400/20 dark:bg-transparent dark:text-violet-100 dark:hover:bg-violet-500/10"
      title="Ajuda"
      aria-label="Abrir ajuda"
      aria-expanded={helpMenuOpen}
    >
      <HelpCircle className="h-4.5 w-4.5" />
    </button>

    {helpMenuOpen && (
      <div className="absolute right-0 top-12 z-[80] w-52 overflow-hidden rounded-2xl border border-slate-200/80 bg-white/95 p-1.5 shadow-[0_18px_45px_rgba(15,23,42,0.16)] backdrop-blur-xl dark:border-white/10 dark:bg-slate-900/95">
        <button
          type="button"
          onClick={() => {
            setHelpMenuOpen(false);
            setHelpModalMode("tutorial");
          }}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] font-semibold text-slate-700 transition hover:bg-violet-50 hover:text-[#40009c] dark:text-slate-200 dark:hover:bg-white/10 dark:hover:text-white"
        >
          <BookOpen className="h-4 w-4" />
          <span>Tutorial</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setHelpMenuOpen(false);
            setSupportForm((prev) => ({
              ...prev,
              email: String(session?.user?.email ?? prev.email ?? "").trim(),
            }));
            setHelpModalMode("support");
          }}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] font-semibold text-slate-700 transition hover:bg-violet-50 hover:text-[#40009c] dark:text-slate-200 dark:hover:bg-white/10 dark:hover:text-white"
        >
          <Headphones className="h-4 w-4" />
          <span>Suporte</span>
        </button>
      </div>
    )}
  </div>

  <button
    type="button"
    onClick={handleLogout}
className="inline-flex h-10 items-center gap-2 rounded-2xl border border-violet-200 bg-transparent px-4 text-[13px] font-semibold text-[#40009c] transition hover:border-violet-300 hover:bg-violet-50/70 hover:text-[#360086] dark:border-violet-400/20 dark:bg-transparent dark:text-violet-100 dark:hover:bg-violet-500/10"  >
    <LogOut className="h-4 w-4" />
    <span>Sair</span>
  </button>
</div>
</div>
</div>

<div className="mx-auto w-full max-w-[1250px] px-3 lg:px-4">
   <main className="w-full mt-0 grid grid-cols-1 lg:grid-cols-12 gap-4">

     {/* COLUNA DIREITA */}
      <div
className={`lg:col-span-12 space-y-6 ${
  modoCentro === "credito" ? "lg:-ml-2" : ""
} ${
  appBloqueado ? "opacity-35 pointer-events-none select-none transition-all duration-300" : "opacity-100 transition-all duration-300"
}`}
>

          <>



{/* Conteúdo */}
 <div className="bg-transparent rounded-3xl p-6 shadow-none border border-transparent transition-colors">
    {/* TRANSACOES */}

<div className="mt-8" />


<LazyPreservedTabPanel active={activeTab === "cartoes"} render={() => (
  <div className="space-y-4">
<div className="mx-auto flex w-full max-w-[1040px] flex-col gap-3">
{!isCcExpanded && !isCardsResumoOpen && (activeCreditCards ?? []).length > 0 && (
  <div className="w-[320px] flex justify-center">
    <button
      type="button"
onClick={() => {
  setCardsResumoMes(getHojeLocal().slice(0, 7));
  setCardsResumoCartao("todos");
  setCardsResumoCategoria("todas");
  setCardsResumoTag("todas");
  setCardsResumoBusca("");
  setIsCardsResumoOpen(true);
}}
      className="inline-flex h-11 items-center justify-center rounded-2xl border border-violet-300/70 dark:border-violet-400/20 bg-violet-100/85 dark:bg-violet-500/15 px-5 text-sm font-semibold text-violet-700 dark:text-violet-200 shadow-sm transition hover:bg-violet-200 dark:hover:bg-violet-500/20"
    >
      Abrir resumo dos cartões
    </button>
  </div>
)}

{!isCcExpanded && isCardsResumoOpen && (
  <>
      <div className="flex w-full flex-wrap items-end justify-start gap-3">
<div className="w-full sm:w-[180px]">
  <CustomDateInput
    type="month"
    value={cardsResumoMes}
    onChange={setCardsResumoMes}
    className="w-full"
  />
</div>

<div className="w-full sm:w-[240px]">
  <CustomDropdown
    placeholder="Cartão"
    value={
      cardsResumoCartoesOptions.find(
        (option) =>
          String(option.value ?? "").trim() ===
          String(cardsResumoCartao ?? "todos").trim()
      )?.label ?? "Todos os cartões"
    }
    options={cardsResumoCartoesOptions.map((option) => option.label)}
    onSelect={(val) => {
      const selectedLabel = String(val ?? "").trim();

      const selectedOption = cardsResumoCartoesOptions.find(
        (option) => String(option.label ?? "").trim() === selectedLabel
      );

      setCardsResumoCartao(String(selectedOption?.value ?? "todos"));
    }}
    className="w-full"
    renderValue={(value) => (
      <span className="inline-flex items-center whitespace-nowrap font-semibold text-slate-700 dark:text-slate-100">
        {String(value ?? "Todos os cartões")}
      </span>
    )}
  />
</div>

        <div className="w-full sm:w-[220px]">
          <CustomDropdown
            placeholder="Categoria"
            value={cardsResumoCategoria}
            options={["todas", ...cardsResumoCategorias]}
            onSelect={(val) => setCardsResumoCategoria(String(val))}
            className="w-full"
            renderValue={(value) => (
              <span className="font-semibold text-slate-700 dark:text-slate-100">
                {String(value ?? "todas") === "todas"
                  ? "Todas as categorias"
                  : String(value)}
              </span>
            )}
          />
        </div>

        <div className="w-full sm:w-[220px]">
          <CustomDropdown
            placeholder="Tag"
            value={cardsResumoTag}
            options={["todas", ...cardsResumoTags]}
            onSelect={(val) => setCardsResumoTag(String(val))}
            className="w-full"
            renderValue={(value) => (
              <span className="font-semibold text-slate-700 dark:text-slate-100">
                {String(value ?? "todas") === "todas"
                  ? "Todas as tags"
                  : String(value)}
              </span>
            )}
          />
        </div>

                <div className="relative w-full sm:w-[260px]">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />

          <input
            type="text"
            value={cardsResumoBusca}
            onChange={(e) => setCardsResumoBusca(e.target.value)}
            placeholder="Buscar lançamento..."
            className="h-11 w-full rounded-2xl border border-slate-200 bg-white pl-10 pr-9 text-sm font-semibold text-slate-800 outline-none shadow-sm transition placeholder:text-slate-400 hover:bg-slate-50 focus:border-[#4600ac]/35 focus:ring-4 focus:ring-violet-100/70 dark:border-white/10 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:hover:bg-slate-800 dark:focus:ring-violet-900/30"
          />

          {cardsResumoBusca.trim() ? (
            <button
              type="button"
              onClick={() => setCardsResumoBusca("")}
              className="absolute right-2.5 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-[#4600ac] dark:hover:bg-slate-800 dark:hover:text-violet-300"
              title="Limpar busca"
            >
              ×
            </button>
          ) : null}
        </div>

<div className="flex items-center gap-2">
<button
  type="button"
  onClick={handlePrintCardsResumo}
  title="Imprimir relatório"
  aria-label="Imprimir relatório"
  className="inline-flex h-11 w-11 items-center justify-center rounded-2xl !border-0 !border-transparent !bg-[#4600ac] text-white !shadow-none !outline-none !ring-0 transition-transform hover:scale-[1.06] active:scale-[0.97] focus:!outline-none focus:!ring-0 focus-visible:!outline-none focus-visible:!ring-0 dark:!border-0 dark:!border-transparent dark:!bg-[#4600ac] dark:!shadow-none dark:!outline-none dark:!ring-0"
>
  <Printer size={18} strokeWidth={2.2} />
</button>

  <button
    type="button"
    onClick={() => {
      setIsCardsResumoOpen(false);
      setCardsResumoMes(getHojeLocal().slice(0, 7));
      setCardsResumoCartao("todos");
      setCardsResumoCategoria("todas");
      setCardsResumoTag("todas");
      setCardsResumoBusca("");
    }}
    className="inline-flex h-11 items-center justify-center rounded-2xl border border-violet-300/70 dark:border-violet-400/20 bg-violet-100/85 dark:bg-violet-500/15 px-5 text-sm font-semibold text-violet-700 dark:text-violet-200 shadow-sm transition hover:bg-violet-200 dark:hover:bg-violet-500/20"
  >
    Fechar resumo
  </button>
</div>
      </div>
<div className="px-1 text-[12px] leading-5 text-slate-500 dark:text-slate-400">
  Veja seus gastos de cartão por mês de vencimento da fatura. O resumo considera o fechamento de cada cartão e mostra apenas cartões ativos.
</div>
      <div className="w-full rounded-[1.5rem] border border-slate-200/70 dark:border-white/10 bg-white/85 dark:bg-slate-900/70 p-4 shadow-sm">
<div className="mb-4 grid grid-cols-[minmax(0,1fr)_140px] items-start gap-3 px-4">
  <div>
    <div className="text-[11px] font-black uppercase tracking-[0.16em] text-slate-400 dark:text-slate-500">
      Resumo filtrado
    </div>
    <div className="mt-1 text-[22px] font-black text-slate-900 dark:text-white">
      {formatarMoeda(cardsResumoTotalGeral)}
    </div>
  </div>

<div className="w-[170px] pt-[2px] text-left text-[11px] font-semibold uppercase tracking-[0.1em] whitespace-nowrap text-slate-500 dark:text-slate-400">
  {cardsResumoFiltradas.length} itens filtrados
</div>
</div>

       <div
  className="space-y-4 max-h-[420px] overflow-y-auto pr-1"
  style={{
    scrollbarWidth: "thin",
    scrollbarColor: "rgba(148,163,184,0.45) transparent",
  }}
>
          {cardsResumoAgrupado.length > 0 ? (
            cardsResumoAgrupado.map((grupo) => (
              <div
                key={grupo.cartaoId}
                className="rounded-2xl border border-slate-200/70 dark:border-white/10 bg-slate-50/80 dark:bg-white/5 p-4"
              >
               <div className="mb-3 grid grid-cols-[minmax(0,1fr)_170px] items-center gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[16px] font-bold text-slate-900 dark:text-white">
                        {grupo.cartaoNome}
                      </span>
<span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-violet-100 text-violet-700 border border-violet-200 dark:bg-indigo-600/25 dark:text-indigo-300 dark:border-indigo-500/20">
  {grupo.perfil.toUpperCase()}
</span>
                      {grupo.cartaoCategoria ? (
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          {grupo.cartaoCategoria}
                        </span>
                      ) : null}
                    </div>
                  </div>

<div className="w-[170px] text-right">
  <span className="text-[15px] font-black text-violet-700 dark:text-violet-300">
    Total: {formatarMoeda(grupo.total)}
  </span>
</div>
                </div>

                <div className="space-y-2">
                  {grupo.itens.map((item: any) => (
<div
  key={String(item?.id ?? "")}
className="grid grid-cols-[minmax(0,1fr)_170px] items-center gap-3 rounded-xl bg-white dark:bg-slate-900 px-3 py-2 border border-slate-200/70 dark:border-white/10 shadow-[0_1px_0_rgba(15,23,42,0.02)] dark:shadow-none">
  <div className="min-w-0">
<div className="truncate text-[13px] font-semibold text-slate-900 dark:text-white">
  {removeParcelaSuffixFromDescricao(item?.descricao) || "Sem descrição"}
</div>

<div className="mt-1 flex items-center gap-2 flex-wrap overflow-hidden text-[11px] text-slate-500 dark:text-slate-400">
  <span className="shrink-0">{formatarData(String(item?.data ?? ""))}</span>

  {categoriaResumoCartoesLabel(item?.categoria) ? (
    <span className="shrink-0 truncate">
      • {categoriaResumoCartoesLabel(item?.categoria)}
    </span>
  ) : null}

  {String(item?.tag ?? "").trim() ? (
    <span className="min-w-0 truncate">
      • {String(item?.tag ?? "").trim()}
    </span>
  ) : null}

  {getResumoCartoesBadgeLabel(item) ? (
    <span
      className={[
        "shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-black",
        getResumoCartoesBadgeLabel(item)?.kind === "parcelado"
          ? "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-400/20 dark:bg-rose-500/15 dark:text-rose-300"
          : "border-slate-200 bg-slate-100 text-slate-700 dark:border-white/10 dark:bg-white/10 dark:text-slate-300",
      ].join(" ")}
    >
      {getResumoCartoesBadgeLabel(item)?.label}
    </span>
  ) : null}
</div>
  </div>

<div className="w-[170px] text-[13px] font-bold text-slate-900 dark:text-slate-100 tabular-nums text-right">
  {formatarMoeda(Math.abs(Number(item?.valor ?? 0)))}
</div>
</div>
                  ))}
                </div>
              </div>
            ))
          ) : (
            <div className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
              Nenhum lançamento encontrado para esses filtros.
            </div>
          )}
        </div>
      </div>
    </>
  )}

</div>

    {!isCcExpanded ? (
     <div
  className={[
    "mx-auto w-full max-w-[980px] gap-x-4 gap-y-4",
    creditCards.length === 0
      ? "flex justify-center"
      : "grid grid-cols-1 justify-items-center sm:grid-cols-2 lg:grid-cols-3",
  ].join(" ")}
>
        <button
          type="button"
          onClick={() => {
            openAddCardModal();
            setIsCcExpanded(false);
          }}
className={[
  "w-full max-w-[300px] rounded-2xl p-5 transition-all flex flex-col items-center justify-center gap-3",
  "bg-slate-100/70 dark:bg-slate-900/55 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900/70",
  "h-[187px]",
].join(" ")}
        >
          <div className="w-12 h-12 rounded-full bg-white/80 text-slate-900 dark:bg-slate-800/90 dark:text-slate-100 flex items-center justify-center font-bold">
            +
          </div>

          <p className="text-slate-900 font-extrabold dark:text-slate-200">
            Novo cartão
          </p>

          <p className="text-slate-500 text-sm dark:text-slate-400">
            Adicionar cartão de crédito
          </p>
        </button>

        {paginatedCreditCards.map((c) => {
          const isCardInactive = (c as any)?.is_active === false;
const cardLinks = getCardLinkStats(c.id);
          const roundMoney = (value: number) => {
            const n = Number(value || 0);
            return Math.round((n + Number.EPSILON) * 100) / 100;
          };

          const cicloBase = getCardCycleMonthFromDate(
            getHojeLocal(),
            Number(c.diaFechamento ?? 1),
            Number(c.diaVencimento ?? 1)
          );

          const diaFechamentoAtual = Math.max(
            1,
            Math.min(31, Number(c.diaFechamento ?? 1))
          );

          const diaVencimentoNum = Math.max(
            1,
            Math.min(31, Number(c.diaVencimento ?? 10))
          );

          const makeDateSafe = (year: number, month: number, day: number) => {
            const lastDay = new Date(year, month + 1, 0).getDate();
            return new Date(year, month, Math.min(day, lastDay), 12, 0, 0, 0);
          };

          const hojeRefRaw = String(getHojeLocal() ?? "").trim();
          const hojeRef = hojeRefRaw ? new Date(`${hojeRefRaw}T12:00:00`) : new Date();

          const anoRef = hojeRef.getFullYear();
          const mesRef = hojeRef.getMonth();

          const cicloFimReal =
            hojeRef.getDate() >= diaFechamentoAtual
              ? makeDateSafe(anoRef, mesRef + 1, diaFechamentoAtual)
              : makeDateSafe(anoRef, mesRef, diaFechamentoAtual);

          const cicloFimAnterior = makeDateSafe(
            cicloFimReal.getFullYear(),
            cicloFimReal.getMonth() - 1,
            diaFechamentoAtual
          );

          const cicloInicioReal = new Date(
            cicloFimAnterior.getFullYear(),
            cicloFimAnterior.getMonth(),
            cicloFimAnterior.getDate() + 1,
            0, 0, 0, 0
          );

          cicloFimReal.setHours(23, 59, 59, 999);

const inferirCicloDaTransacao = (t: any): string => {
  const dataRaw = String((t as any).data ?? "").trim();
  if (!dataRaw) return "";

  return getCardCycleMonthFromDate(
    dataRaw,
    Number(c.diaFechamento ?? 1),
    Number(c.diaVencimento ?? 1)
  );
};

const getCicloKeyDaFatura = (invoiceMonth: string) => {
  const cycleDates = getCardInvoiceCycleDatesFromMonth(
    String(invoiceMonth),
    diaFechamentoAtual,
    diaVencimentoNum
  );

  if (!cycleDates) return "";

  return `${String(c.id)}__${formatCardDateOnlyISO(cycleDates.cycleStart)}__${formatCardDateOnlyISO(
    cycleDates.cycleEnd
  )}`;
};

          const transacoesDoCartao = transacoes.filter((t: any) => {
            const cartaoTxId = getCreditTransactionCardRef(t);
            const tipo = String((t as any)?.tipo ?? "").toLowerCase();
            const parcelamentoFaturaId = String((t as any)?.parcelamentoFaturaId ?? "").trim();

            const pertenceAoCartaoDiretamente =
              cartaoTxId === String(c.id) && tipo === "cartao_credito";

            const pertenceAoCartaoViaParcelamento =
              Boolean(parcelamentoFaturaId) &&
              (parcelamentosFatura ?? []).some(
                (p: any) =>
                  String(p?.id ?? "") === parcelamentoFaturaId &&
                  String(p?.cartaoId ?? "") === String(c.id)
              );

            return pertenceAoCartaoDiretamente || pertenceAoCartaoViaParcelamento;
          });

const transacoesDaFaturaAtual = transacoesDoCartao.filter((t: any) => {
  const dataRaw = String((t as any)?.data ?? "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dataRaw)) return false;

  return (
    getInvoiceMonthKeyForTransaction({
      iso: dataRaw,
      diaFechamento: Number(c?.diaFechamento ?? 1),
      diaVencimento: Number(c?.diaVencimento ?? 1),
    }) === cicloBase
  );
});

          const pagamentosDaFaturaAtual = (pagamentosFatura ?? []).filter((p: any) => {
            if (String(p?.cartaoId ?? "") !== String(c.id)) return false;

            return String(p?.cicloKey ?? "").trim() === getCicloKeyDaFatura(cicloBase);
          });

          const totalFatura = roundMoney(
            transacoesDaFaturaAtual.reduce(
              (acc: number, t: any) => acc + Math.abs(Number(t.valor || 0)),
              0
            )
          );

          const totalPago = roundMoney(
            pagamentosDaFaturaAtual.reduce(
              (acc: number, p: any) => acc + Math.abs(Number(p.valor || 0)),
              0
            )
          );

          const emAberto = roundMoney(Math.max(0, totalFatura - totalPago));

const statusManualPorCiclo = new Map<string, string>();

(faturasStatusManual ?? []).forEach((item: any) => {
  if (String(item?.cartaoId ?? "").trim() !== String(c?.id ?? "").trim()) return;

  const status = String(item?.statusManual ?? "").trim().toLowerCase();
  if (!status) return;

  const cicloRaw = String(item?.cicloKey ?? "").trim();

  const cycleParts = cicloRaw.split("__");
  const cycleEndIso = String(cycleParts[2] ?? "").trim();

  if (/^\d{4}-\d{2}-\d{2}$/.test(cycleEndIso)) {
    const invoiceMonth = getCardCycleMonthFromDate(
      cycleEndIso,
      Number(c?.diaFechamento ?? 1),
      Number(c?.diaVencimento ?? 1)
    );

    if (invoiceMonth) statusManualPorCiclo.set(invoiceMonth, status);
  }
});

          const statusManualCicloAtual = String(
  statusManualPorCiclo.get(cicloBase) ?? ""
).trim().toLowerCase();

const isParceladaNoCicloAtual = statusManualCicloAtual === "parcelada";
const isPagaNoCicloAtual = statusManualCicloAtual === "paga";

          const totalComprometidoCartao = transacoesDoCartao.reduce((acc: number, t: any) => {
            const cicloTx = inferirCicloDaTransacao(t);
            const statusDoCiclo = String(statusManualPorCiclo.get(cicloTx) ?? "").toLowerCase();

            if (statusDoCiclo === "parcelada") return acc;

            return acc + Math.abs(Number((t as any)?.valor || 0));
          }, 0);

          const totalPagoNoCartao = roundMoney(
            (pagamentosFatura ?? [])
              .filter((p: any) => String(p?.cartaoId ?? "") === String(c.id))
              .reduce((acc: number, p: any) => acc + Math.abs(Number(p?.valor || 0)), 0)
          );

          const valorComprometidoReal = roundMoney(
            Math.max(0, totalComprometidoCartao - totalPagoNoCartao)
          );

          const limiteDisponivelReal = roundMoney(
            Math.max(0, Number(c.limite ?? 0) - valorComprometidoReal)
          );

          const totaisPorCiclo = new Map<string, { total: number; pago: number }>();
          const mesesFaturaDoCartao = new Set<string>();

          transacoesDoCartao.forEach((t: any) => {
            const ciclo = inferirCicloDaTransacao(t);
            if (!ciclo) return;
            mesesFaturaDoCartao.add(ciclo);
          });

          mesesFaturaDoCartao.forEach((ciclo) => {
            const txFaturaCiclo = getCreditCardTransactionsByInvoiceMonth({
              transactions: transacoes as any,
              cartaoId: String(c.id),
              monthKey: String(ciclo),
              diaFechamento: Number(c.diaFechamento ?? 1),
              diaVencimento: Number(c.diaVencimento ?? 1),
            });

            const atual = totaisPorCiclo.get(ciclo) ?? { total: 0, pago: 0 };
            atual.total = sumCreditTransactionsAbs(txFaturaCiclo as any);
            totaisPorCiclo.set(ciclo, atual);
          });

          (pagamentosFatura ?? []).forEach((p: any) => {
            const idsPagamento = [p?.cartaoId]
              .map((value) => String(value ?? "").trim())
              .filter(Boolean);

            if (!idsPagamento.includes(String(c.id).trim())) return;

            const cycleParts = String(p?.cicloKey ?? "").trim().split("__");
            const cycleEndIso = String(cycleParts[2] ?? "").trim();
            const ciclo = /^\d{4}-\d{2}-\d{2}$/.test(cycleEndIso)
              ? getCardCycleMonthFromDate(
                  cycleEndIso,
                  Number(c?.diaFechamento ?? 1),
                  Number(c?.diaVencimento ?? 1)
                )
              : "";

            if (!ciclo) return;

            const atual = totaisPorCiclo.get(ciclo) ?? { total: 0, pago: 0 };
            atual.pago += Math.abs(Number(p?.valor || 0));
            totaisPorCiclo.set(ciclo, atual);
          });

          const hojeNoCicloAtual = new Date(`${getHojeLocal()}T12:00:00`);
hojeNoCicloAtual.setHours(0, 0, 0, 0);

const faturaDoCicloAtual = Array.from(totaisPorCiclo.entries())
  .map(([ciclo, info]) => {
    if (String(ciclo) !== String(cicloBase)) return null;
    if (!/^\d{4}-\d{2}$/.test(String(ciclo))) return null;
    if ((info?.total ?? 0) <= 0) return null;

    const saldo = roundMoney(
      Math.max(0, Number(info.total || 0) - Number(info.pago || 0))
    );

    const cycleDates = getCardInvoiceCycleDatesFromMonth(
      String(ciclo),
      diaFechamentoAtual,
      diaVencimentoNum
    );
    if (!cycleDates) return null;

    return {
      ciclo: String(ciclo),
      total: roundMoney(Math.max(0, Number(info.total || 0))),
      saldo,
      vencimento: cycleDates.dueDate,
      cycleEnd: cycleDates.cycleEnd,
    };
  })
  .filter(Boolean)[0] as
  | {
      ciclo: string;
      total: number;
      saldo: number;
      vencimento: Date;
      cycleEnd: Date;
    }
  | undefined;

const existeSaldoNoCicloAtual =
  Math.max(0, Number(faturaDoCicloAtual?.saldo || 0)) > 0;

const cicloAtualEstaAtrasado =
  !!faturaDoCicloAtual &&
  existeSaldoNoCicloAtual &&
  faturaDoCicloAtual.vencimento.getTime() < hojeNoCicloAtual.getTime();

const cicloAtualFechadoAguardandoPagamento =
  !!faturaDoCicloAtual &&
  existeSaldoNoCicloAtual &&
  !cicloAtualEstaAtrasado &&
  faturaDoCicloAtual.cycleEnd.getTime() < hojeNoCicloAtual.getTime();

          const ciclosFechadosPendentes = Array.from(totaisPorCiclo.entries())
            .map(([ciclo, info]) => {
              if (!/^\d{4}-\d{2}$/.test(String(ciclo))) return null;
              if ((info?.total ?? 0) <= 0) return null;

              const statusManualDoCiclo = String(
                statusManualPorCiclo.get(ciclo) ?? ""
              ).toLowerCase();

              if (statusManualDoCiclo === "parcelada") {
                return null;
              }

              const saldo = roundMoney(
                Math.max(0, Number(info.total || 0) - Number(info.pago || 0))
              );

              if (saldo <= 0) return null;

              if (String(ciclo) > String(cicloBase)) return null;

              const cycleDates = getCardInvoiceCycleDatesFromMonth(
                String(ciclo),
                diaFechamentoAtual,
                diaVencimentoNum
              );
              if (!cycleDates) return null;
              if (cycleDates.cycleEnd.getTime() >= hojeNoCicloAtual.getTime()) return null;

              return {
                ciclo: String(ciclo),
                total: roundMoney(Math.max(0, Number(info.total || 0))),
                saldo,
                vencimento: cycleDates.dueDate,
              };
            })
            .filter(Boolean)
            .sort((a: any, b: any) => String(b.ciclo).localeCompare(String(a.ciclo))) as Array<{
              ciclo: string;
              total: number;
              saldo: number;
              vencimento: Date;
            }>;

const faturasFechadasAtrasadas = ciclosFechadosPendentes.filter((item: any) => {
  const vencimentoTime = item?.vencimento instanceof Date ? item.vencimento.getTime() : Number.NaN;
  return Number.isFinite(vencimentoTime) && vencimentoTime < hojeNoCicloAtual.getTime();
});

const faturasFechadasAguardandoPagamento = ciclosFechadosPendentes.filter((item: any) => {
  const vencimentoTime = item?.vencimento instanceof Date ? item.vencimento.getTime() : Number.NaN;
  return Number.isFinite(vencimentoTime) && vencimentoTime >= hojeNoCicloAtual.getTime();
});

const faturaFechadaMaisRecente =
  ciclosFechadosPendentes.length > 0 ? ciclosFechadosPendentes[0] : undefined;

const existeFaturaAtrasada = faturasFechadasAtrasadas.length > 0;

const valorEmAtraso = faturasFechadasAtrasadas.reduce(
  (acc: number, item: any) => acc + Math.max(0, Number(item?.saldo || 0)),
  0
);

const faturaFechadaAguardandoPagamento =
  faturasFechadasAguardandoPagamento.length > 0
    ? faturasFechadasAguardandoPagamento[0]
    : undefined;

const faturaPendentePrioritaria =
  ciclosFechadosPendentes.length > 0 ? ciclosFechadosPendentes[0] : undefined;

const faturaPendentePrioritariaEstaAtrasada =
  !!faturaPendentePrioritaria &&
  faturaPendentePrioritaria.vencimento instanceof Date &&
  faturaPendentePrioritaria.vencimento.getTime() < hojeNoCicloAtual.getTime();

const existeFaturaFechadaPendente =
  Boolean(faturaPendentePrioritaria) &&
  !faturaPendentePrioritariaEstaAtrasada &&
  Math.max(0, Number(faturaPendentePrioritaria?.saldo || 0)) > 0;

const statusResumoFaturaAtual: "paga" | "parcelada" | "atrasada" | "fechada" | "aberta" =
  isPagaNoCicloAtual
    ? "paga"
    : isParceladaNoCicloAtual
    ? "parcelada"
    : cicloAtualEstaAtrasado
    ? "atrasada"
    : cicloAtualFechadoAguardandoPagamento
    ? "fechada"
    : "aberta";

const cardFaturaAtualPaga =
  (statusResumoFaturaAtual === "paga" || isPagaNoCicloAtual) &&
  !existeSaldoNoCicloAtual;

const statusMiniCard: "normal" | "atrasada" | "zerada" =
  cardFaturaAtualPaga
    ? "normal"
    : faturaPendentePrioritariaEstaAtrasada
    ? "atrasada"
    : existeFaturaFechadaPendente
    ? "zerada"
    : "normal";

const miniCardValor =
  cardFaturaAtualPaga
    ? 0
    : statusMiniCard === "atrasada"
    ? Math.max(0, Number(faturaPendentePrioritaria?.saldo || 0))
    : statusMiniCard === "zerada"
    ? Math.max(0, Number(faturaPendentePrioritaria?.saldo || 0))
    : Math.max(0, Number(emAberto || 0));

const miniCardDueLabel =
  cardFaturaAtualPaga
    ? undefined
    : statusMiniCard === "zerada" && faturaPendentePrioritaria
    ? `${String(faturaPendentePrioritaria.vencimento.getDate()).padStart(2, "0")}/${String(
        faturaPendentePrioritaria.vencimento.getMonth() + 1
      ).padStart(2, "0")}`
    : undefined;

          return (
           <div key={c.id} className="relative group w-full max-w-[300px]">
<button
  type="button"
onClick={() => {
  if (isCardInactive) {
    return;
  }

  const cardIdToTouch = String(c.id ?? "").trim();

  if (cardIdToTouch) {
    const agoraIso = new Date().toISOString();

    requestAnimationFrame(() => {
      startTransition(() => {
        setCreditCards((prev) =>
          (prev ?? []).map((card: any) =>
            String(card?.id ?? "").trim() === cardIdToTouch
              ? {
                  ...card,
                  updatedAt: agoraIso,
                  updated_at: agoraIso,
                }
              : card
          )
        );
      });

      void touchCardAndRefreshInState(cardIdToTouch);
    });
  }

  const cicloCorreto = getCardCycleMonthOnOpen(c);
  setCreditJumpMonth(cicloCorreto);

  if (c.id === selectedCreditCardId) {
    toggleCcExpanded();
    return;
  }

  setSelectedCreditCardId(c.id);
  setIsCcExpanded(true);
}}
  className={[
    "w-full block text-left rounded-2xl transition-all overflow-hidden",
    isCardInactive ? "cursor-default opacity-45 saturate-50" : "cursor-pointer",
  ].join(" ")}
>
                <CreditCardVisual
                  nome={(c as any).name || (c as any).nome || "Cartão"}
                  emissor={c.emissor || "Banco"}
                  categoria={c.categoria ?? ""}
                  perfil={c.perfil?.toUpperCase?.() ?? "PF"}
                  limite={c.limite ?? 0}
                  limiteDisponivel={limiteDisponivelReal}
                  fechamentoDia={c.diaFechamento ?? 1}
                  vencimentoDia={c.diaVencimento ?? 10}
                  emAberto={miniCardValor}
                  statusMiniCard={statusMiniCard}
                  miniCardDueLabel={miniCardDueLabel}
                  design={{
                    from: c.gradientFrom ?? "#220055",
                    to: c.gradientTo ?? "#4600ac",
                  }}
                />
              </button>

              {isCardInactive && (
  <div className="mt-2 flex justify-end">
    <span className="inline-flex items-center rounded-full border border-[#4600ac]/25 bg-[#4600ac]/10 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#4600ac] dark:border-white/10 dark:bg-white/10 dark:text-white/80">
      Desativado
    </span>
  </div>
)}

              <div
                className="
                  absolute top-1/2 right-3 -translate-y-1/2 z-10 flex gap-2
                  opacity-0 pointer-events-none
                  group-hover:opacity-100 group-hover:pointer-events-auto
                  transition-opacity
                "
              >
                <button
                  type="button"
                  title="Editar"
                  className="h-8 w-8 rounded-lg bg-slate-900/45 hover:bg-slate-900/65 border border-white/10 text-white backdrop-blur-sm flex items-center justify-center transition shadow-sm"
                  onMouseDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();

                    setCcNome((c as any).name ?? (c as any).nome ?? "");
                    setCcEmissor((c as any).emissor ?? "");
                    setCcCategoria((c as any).categoria ?? "");
                    setCcValidade((c as any).validade ?? "");
                    setCcFechamento(String((c as any).diaFechamento ?? 1));
                    setCcVencimento(String((c as any).diaVencimento ?? 10));
                    setCcLimite(String((c as any).limite ?? 0));
                    setCcLimiteRaw(String((c as any).limite ?? 0));

                    const perfil = String((c as any).perfil ?? "pf").toLowerCase();
                    setCcPerfil(perfil === "pj" ? "pj" : "pf");

                    setIsEditingLimite(true);
                    setSelectedCreditCardId(c.id);
                    setIsAddCardModalOpen(true);
                  }}
                >
                  <Pencil className="h-4 w-4" />
                </button>

<button
  type="button"
  title={
    (c as any)?.is_active === false
      ? "Reativar"
      : cardLinks.hasAny
      ? "Desativar"
      : "Excluir"
  }
  className={
    (c as any)?.is_active === false
      ? "h-8 w-8 rounded-lg bg-emerald-500/30 hover:bg-emerald-500/40 border border-emerald-300/20 text-white backdrop-blur-sm flex items-center justify-center transition shadow-sm"
      : cardLinks.hasAny
      ? "h-8 w-8 rounded-lg bg-amber-500/30 hover:bg-amber-500/40 border border-amber-300/20 text-white backdrop-blur-sm flex items-center justify-center transition shadow-sm"
      : "h-8 w-8 rounded-lg bg-red-500/30 hover:bg-red-500/40 border border-red-300/20 text-white backdrop-blur-sm flex items-center justify-center transition shadow-sm"
  }
  onMouseDown={(e) => e.stopPropagation()}
  onClick={async (e) => {
    e.stopPropagation();

    if ((c as any)?.is_active === false) {
      await handleReactivateCreditCard(c);
      return;
    }

    if (cardLinks.hasAny) {
      await handleDeactivateCreditCard(c);
      return;
    }

    const ok = await confirm({
      title: "Excluir cartão",
      message: "Tem certeza que deseja excluir este cartão?",
      confirmText: "Excluir",
      cancelText: "Cancelar",
    });

    if (!ok) return;

    try {
      const userId = session?.user?.id;
      if (!userId) return;

      await deleteCreditCardById(c.id, userId);

      setCreditCards((prev) => {
        const next = prev.filter((x) => x.id !== c.id);

if (selectedCreditCardId === c.id) {
  const primeiroAtivo = next.find((x: any) => (x as any)?.is_active !== false);
  const nextCardId = String(primeiroAtivo?.id ?? "").trim();

  setSelectedCreditCardId(nextCardId);
  setFormQualCartao(nextCardId);
  setIsCcExpanded(false);
  setIsEditingLimite(false);
}

        return next;
      });

      toastCompact("Cartão excluído.", "success");
} catch (err: any) {
  console.error("ERRO AO EXCLUIR CARTÃO:", err);

  const errCode = String(err?.code ?? "").trim();
  const errDetails = String(err?.details ?? err?.message ?? "").toLowerCase();

  const hasImportHistoryBlock =
    errCode === "23503" &&
    errDetails.includes("statement_import_batches");

  if (hasImportHistoryBlock) {
    const userId = String(session?.user?.id ?? "").trim();
    if (!userId) {
      toastCompact("Sessão inválida para excluir cartão.", "error");
      return;
    }

    const cardLinksNow = getCardLinkStats(c.id);
    const onlyImportHistoryLeft =
      cardLinksNow.transacoes === 0 &&
      cardLinksNow.pagamentos === 0 &&
      cardLinksNow.status === 0 &&
      cardLinksNow.parcelamentos === 0 &&
      cardLinksNow.importacoes > 0;

    if (!onlyImportHistoryLeft) {
      toastCompact(
        "Este cartão ainda possui vínculos e não pode ser excluído em definitivo.",
        "error"
      );
      return;
    }

    try {
      await clearCardImportHistory(String(c.id), userId);
      await deleteCreditCardById(c.id, userId);

      setCardsWithImportHistory((prev) => {
        const next = new Set(prev);
        next.delete(String(c.id));
        return next;
      });

      setCreditCards((prev) => {
        const next = prev.filter((x) => x.id !== c.id);

        if (selectedCreditCardId === c.id) {
          const primeiroAtivo = next.find((x: any) => (x as any)?.is_active !== false);
          const nextCardId = String(primeiroAtivo?.id ?? "").trim();

          setSelectedCreditCardId(nextCardId);
          setFormQualCartao(nextCardId);
          setIsCcExpanded(false);
          setIsEditingLimite(false);
        }

        return next;
      });

      toastCompact("Cartão excluído.", "success");
      return;
    } catch (cleanupErr) {
      console.error("ERRO AO LIMPAR HISTÓRICO DE IMPORTAÇÃO DO CARTÃO:", cleanupErr);
      toastCompact(
        "Não foi possível limpar o histórico de importação deste cartão para concluir a exclusão.",
        "error"
      );
      return;
    }
  }

  toastCompact("Erro ao excluir cartão no banco.", "error");
}
  }}
>
  {(c as any)?.is_active === false ? (
    <Archive className="h-4 w-4" />
  ) : cardLinks.hasAny ? (
    <Archive className="h-4 w-4" />
  ) : (
    <Trash2 className="h-4 w-4" />
  )}
</button>
              </div>
            </div>
          );
        })}

        {orderedCreditCards.length > CREDIT_CARDS_PER_PAGE && (
          <div className="col-span-full mt-3 flex items-center justify-center gap-3 px-1 py-1 text-sm">
            <button
              type="button"
              onClick={() => setCreditCardsPage((p) => Math.max(1, p - 1))}
              disabled={creditCardsPage === 1}
              className="rounded-xl border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 transition disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-200"
            >
              Anterior
            </button>

            <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">
              Página {creditCardsPage} de {totalCreditCardsPages}
            </span>

            <button
              type="button"
              onClick={() =>
                setCreditCardsPage((p) => Math.min(totalCreditCardsPages, p + 1))
              }
              disabled={creditCardsPage === totalCreditCardsPages}
              className="rounded-xl border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 transition disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-200"
            >
              Próxima
            </button>
          </div>
        )}
      </div>
    ) : (
      
      <div className="space-y-4">
        {selectedCcCard ? (
          <div className={isCcExpanded ? "" : "hidden"}>
            <CreditDashboard
              initialMonth={creditJumpMonth}
              cartao={{
                id: selectedCcCard.id ?? "",
                nome: selectedCcCard.name ?? "",
                titular: "Fulano da Silva",
                limiteTotal: selectedCcCard.limite ?? 0,
                diaFechamento: selectedCcCard.diaFechamento ?? 10,
                diaVencimento: selectedCcCard.diaVencimento ?? 10,
                bankText: selectedCcCard.emissor ?? "",
                brand: "Mastercard",
                perfil:
                  String((selectedCcCard as any)?.perfil ?? (selectedCcCard as any)?.brand ?? "pf").toLowerCase() === "pj"
                    ? "pj"
                    : "pf",
                last4: "1234",
                gradientFrom: selectedCcCard.gradientFrom ?? "#220055",
                gradientTo: selectedCcCard.gradientTo ?? "#4600ac",
                categoria: selectedCcCard.categoria ?? "",
              }}
              limiteDisponivelReal={Math.max(
                0,
                Number(selectedCcCard.limite ?? 0) -
                  Math.max(
                    0,
                    creditItSelecionado.reduce((acc: number, t: Transaction) => {
                      const ciclo = /^\d{4}-\d{2}$/.test(String((t as any)?.faturaMes ?? "").trim())
                        ? String((t as any).faturaMes).trim()
                        : (() => {
                            const dataRaw = String((t as any)?.data ?? "").trim();
                            const dataTx = dataRaw ? new Date(`${dataRaw}T12:00:00`) : null;
                            if (!dataTx || Number.isNaN(dataTx.getTime())) return "";

return getCardCycleMonthFromDate(
  dataRaw,
  Number(selectedCcCard.diaFechamento ?? 1),
  Number(selectedCcCard.diaVencimento ?? 1)
);
                          })();

                      const statusDoCiclo = String(
                        (faturasStatusManual ?? []).find(
                          (item: any) =>
                            String(item?.cartaoId ?? "") === String(selectedCcCard.id) &&
                            (() => {
                              const value = String(item?.cicloKey ?? "").trim();
                              if (!value) return "";

                              if (/^\d{4}-\d{2}$/.test(value)) return value;

                              if (value.includes("__")) {
                                const parts = value.split("__");
                                const endIso = String(parts[2] ?? "").trim();

                                if (/^\d{4}-\d{2}-\d{2}$/.test(endIso)) {
                                  const endDate = new Date(`${endIso}T12:00:00`);
                                  if (!Number.isNaN(endDate.getTime())) {
                                    endDate.setMonth(endDate.getMonth() + 1);
                                    return `${endDate.getFullYear()}-${String(endDate.getMonth() + 1).padStart(2, "0")}`;
                                  }
                                }
                              }

                              return value;
                            })() === ciclo
                        )?.statusManual ?? ""
                      ).toLowerCase();

                      if (statusDoCiclo === "parcelada") return acc;

                      return acc + Math.abs(Number(t.valor || 0));
                    }, 0) -
                      (pagamentosFatura ?? [])
                        .filter((p: any) => String(p?.cartaoId ?? "") === String(selectedCcCard.id))
                        .reduce((acc: number, p: any) => acc + Math.abs(Number(p?.valor || 0)), 0)
                  )
              )}
              transacoes={(transacoes as Transaction[]).map((t: Transaction) => ({ ...t, id: String(t.id) }))}
              contaPagamentoOptions={(profiles ?? []).map((p) => {
                const banco = String(p.banco ?? "").trim();
                const nome = String(p.name ?? "").trim();
                const perfil = String(p.perfilConta ?? "").trim();

                const labelBase = banco || nome || "Conta";
                const label = perfil ? `${labelBase} (${perfil})` : labelBase;

                return {
                  value: String(p.id),
                  label,
                };
              })}
              faturasStatusManual={faturasStatusManual}
              parcelamentosFatura={parcelamentosFatura}
              onCancelarParcelamentoFatura={({ cartaoId, cicloKey, parcelamentoFaturaId }) =>
                handleCancelarParcelamentoFatura({
                  cartaoId,
                  cicloKey,
                  parcelamentoFaturaId,
                })
              }
              onPickOtherCard={toggleCcExpanded}
              onSaldoRestanteChange={setSaldoRestanteAtual}
              onOpenInvoiceModal={() => setIsInvoiceModalOpen(true)}
              onOpenStatementImport={() => {
  const cardIdAtual = String(selectedCreditCardId ?? "").trim();

  if (isCcExpanded && cardIdAtual) {
    setStatementImportCreditCardId(cardIdAtual);
    setStatementImportCreditCardLocked(true);
  } else {
    setStatementImportCreditCardLocked(false);
  }

  setIsCreditCardStatementImportOpen(true);
}}
              isInvoiceModalOpen={isInvoiceModalOpen}
              onCloseInvoiceModal={() => setIsInvoiceModalOpen(false)}
              pagamentosFatura={pagamentosFatura}
              onRegistrarPagamentoFatura={handleRegistrarPagamentoFatura}
              onRegistrarParcelamentoFatura={handleRegistrarParcelamentoFatura}
              onRemoverPagamentoFatura={handleRemoverPagamentoFatura}
              onEditTransacao={(id: string) => {
  const alvo = (transacoes ?? []).find(
    (tx: any) => String((tx as any)?.id ?? "").trim() === String(id ?? "").trim()
  ) as Transaction | undefined;

  if (!alvo) return;

  const origemLancamento = String(
    (alvo as any)?.origemLancamento ?? (alvo as any)?.payload?.origemLancamento ?? ""
  ).trim().toLowerCase();

  const isParcelaDeAcordoFatura =
    origemLancamento === "parcelamento_fatura" ||
    !!String((alvo as any)?.parcelamentoFaturaId ?? "").trim();

  if (isParcelaDeAcordoFatura) {
    return;
  }

  handleEditClick(alvo);
}}
              onDeleteTransacao={async (id: string) => {
                const sourceList = [
                  ...((creditItSelecionado ?? []) as any[]),
                  ...((transacoes ?? []) as any[]),
                ];

                const target = sourceList.find(
                  (t: any) => String(t?.id ?? "").trim() === String(id).trim()
                );

                if (!target) {
                  console.warn("[DELETE PARCELA] transação não encontrada", { id });
                  toastCompact("Não foi possível localizar a transação.", "error");
                  return;
                }

                const parcelamentoId = String(
                  (target as any)?.parcelamentoFaturaId ??
                    (target as any)?.payload?.parcelamentoFaturaId ??
                    ""
                ).trim();

                if (parcelamentoId) {
                  const acordo = (parcelamentosFatura ?? []).find(
                    (p: any) => String(p?.id ?? "").trim() === parcelamentoId
                  );

                  const cartaoId = String(
                    (target as any)?.cartaoId ??
                      (target as any)?.payload?.cartaoId ??
                      (acordo as any)?.cartaoId ??
                      String(selectedCcCard?.id ?? "") ??
                      ""
                  ).trim();

                  const cicloKey = String(
                    (target as any)?.faturaOrigemCicloKey ??
                      (target as any)?.payload?.faturaOrigemCicloKey ??
                      (acordo as any)?.cicloKeyOrigem ??
                      String(creditJumpMonth ?? "") ??
                      ""
                  ).trim();

                  await handleCancelarParcelamentoFatura({
                    cartaoId,
                    cicloKey,
                    parcelamentoFaturaId: parcelamentoId,
                  });

                  return;
                }

                const isTransfer =
                  !!(target as any)?.transferId ||
                  String((target as any)?.categoria ?? "").toLowerCase().includes("transfer");

                if (isTransfer) {
                  const ok = window.confirm(
                    "Tem certeza que deseja excluir esta transferência?\n\nIsso vai apagar a ENTRADA e a SAÍDA vinculadas."
                  );
                  if (!ok) return;
                }

                const parcelaAtualTarget = Number(
                  (target as any)?.parcelaAtual ?? (target as any)?.payload?.parcelaAtual ?? 0
                );

                const totalParcelasTarget = Number(
                  (target as any)?.totalParcelas ?? (target as any)?.payload?.totalParcelas ?? 0
                );

                const recorrenciaIdTarget = String(
                  (target as any)?.recorrenciaId ?? (target as any)?.payload?.recorrenciaId ?? ""
                ).trim();

                const isCartaoParceladoComumTarget =
                  String((target as any)?.tipo ?? "") === "cartao_credito" &&
                  !!recorrenciaIdTarget &&
                  totalParcelasTarget > 1 &&
                  parcelaAtualTarget > 0;

                const isRecorrenciaComumTarget =
                  !!recorrenciaIdTarget && !isCartaoParceladoComumTarget;

                if (isCartaoParceladoComumTarget || isRecorrenciaComumTarget) {
                  setDeletingTransaction(target as any);
                  return;
                }

const ok = await confirm({
  title: "Excluir transação",
  message: "Tem certeza que deseja excluir esta transação?",
  confirmText: "Excluir",
  cancelText: "Cancelar",
  tone: "danger",
});

if (!ok) return;

const txAlvoAtual = (transacoes ?? []).find(
  (t: any) => String((t as any)?.id ?? "") === String(id)
);

const cardIdToTouch = String(
  (txAlvoAtual as any)?.tipo === "cartao_credito"
    ? (txAlvoAtual as any)?.cartaoId ??
      (txAlvoAtual as any)?.qualCartao ??
      (txAlvoAtual as any)?.payload?.cartaoId ??
      (txAlvoAtual as any)?.payload?.qualCartao ??
      ""
    : ""
).trim();

const alvoPagamento = (pagamentosFatura ?? []).find(
  (p: any) => String(p?.transacaoId ?? "") === String(id)
);

try {
  if (alvoPagamento) {
    const userId = session?.user?.id;
    if (!userId) return;

    await deleteInvoicePaymentById(String(alvoPagamento.id), userId);

    const alvoCartaoId = String((alvoPagamento as any)?.cartaoId ?? "").trim();
    const alvoCicloKey = String((alvoPagamento as any)?.cicloKey ?? "").trim();
    const statusManualPagoDoCiclo = (faturasStatusManual ?? []).some(
      (item: any) =>
        String(item?.cartaoId ?? "").trim() === alvoCartaoId &&
        String(item?.cicloKey ?? "").trim() === alvoCicloKey &&
        String(item?.statusManual ?? "").trim().toLowerCase() === "paga"
    );

    if (alvoCartaoId && alvoCicloKey && statusManualPagoDoCiclo) {
      await deleteInvoiceManualStatusByCycle(alvoCartaoId, alvoCicloKey, userId);
    }

    setPagamentosFatura((prev) =>
      (prev ?? []).filter(
        (p: any) => String(p?.id ?? "") !== String(alvoPagamento.id)
      )
    );

    if (alvoCartaoId && alvoCicloKey && statusManualPagoDoCiclo) {
      setFaturasStatusManual((prev: any[]) =>
        (Array.isArray(prev) ? prev : []).filter(
          (item: any) =>
            !(
              String(item?.cartaoId ?? "").trim() === alvoCartaoId &&
              String(item?.cicloKey ?? "").trim() === alvoCicloKey &&
              String(item?.statusManual ?? "").trim().toLowerCase() === "paga"
            )
        )
      );
    }
  }

if (isUuid(String(id))) {
  const userId = session?.user?.id;
  if (!userId) return;

  const txIdToDelete = String(id);

  await deleteTransactionById(txIdToDelete, userId);
  await clearStatementImportEntryTransactionLink(userId, txIdToDelete);
}

  setTransacoes((prev) => {
    const current = prev.find((t) => String(t.id) === String(id));
    if (!current) return prev;

    const transferId = (current as any)?.transferId;

    if (transferId) {
      return prev.filter(
        (t) => String((t as any)?.transferId) !== String(transferId)
      );
    }

    const isCC = current.tipo === "cartao_credito";
    const rid = (current as any).recorrenciaId;
    const cardId = (current as any).qualCartao;

    if (isCC && rid) {
      return prev.filter(
        (t) =>
          !(
            t.tipo === "cartao_credito" &&
            String((t as any).qualCartao) === String(cardId) &&
            String((t as any).recorrenciaId) === String(rid)
          )
      );
    }

    return prev.filter((t) => String(t.id) !== String(id));
  });

  if (cardIdToTouch) {
  await touchCardAndRefreshInState(cardIdToTouch);
}

  toastCompact("Transação excluída.", "success");
} catch (err) {
  console.error("ERRO AO EXCLUIR TRANSAÇÃO:", err);
  toastCompact("Erro ao excluir transação.", "error");
}
              }}
            />
          </div>
        ) : null}
      </div>
    )}
  </div>
)} />

<PreservedTabPanel active={activeTab === "transacoes"}>
  <TransacoesTab
    filtroMes={filtroMesTransacoes}
    setFiltroMes={setFiltroMesTransacoes}
    filtroLancamento={filtroLancamento}
    setFiltroLancamento={setFiltroLancamento}
    filtroConta={filtroConta}
    transacoesCardsPerfilView={transacoesCardsPerfilView}
    setTransacoesCardsPerfilView={setTransacoesCardsPerfilView}
    setFiltroConta={setFiltroConta}
    filtroCategoria={filtroCategoria}
    setFiltroCategoria={setFiltroCategoria}
    categoriasFiltradasTransacoes={categoriasFiltradasTransacoes}
    filtroTipoGasto={filtroTipoGasto}
    setFiltroTipoGasto={setFiltroTipoGasto}
    handleLimparFiltros={handleLimparFiltros}
profiles={profiles}
renderContaOptionLabel={renderContaOptionLabel}
favoriteAccountId={favoriteAccountId}
handleToggleFavoriteAccount={handleToggleFavoriteAccount}
shouldShowAccountEyes={shouldShowAccountEyes}
hiddenAccountIds={hiddenAccountIds}
handleToggleHiddenAccount={handleToggleHiddenAccount}
accountOrderIds={accountOrderIds}
handleSetAccountOrder={handleSetAccountOrder}
mostrarReceitasResumo={mostrarReceitasResumo}
    mostrarDespesasResumo={mostrarDespesasResumo}
    totalFiltradoReceitas={totalFiltradoReceitas}
    totalFiltradoDespesas={totalFiltradoDespesas}
    anoRef={anoRef}
    totalAnualReceitas={totalAnualReceitas}
    totalAnualDespesas={totalAnualDespesas}
    itemsFiltrados={getFilteredTransactions}
    transactions={transacoes}
    hojeStr={hojeStr}
    togglePago={togglePago}
    isTogglePagoLocked={isTogglePagoLocked}
    handleEditClick={handleEditClick}
    confirmDelete={confirmDelete}
stats={stats}
    resetPaginationSignal={transacoesResetPageSignal}
  />
</PreservedTabPanel>

<PreservedTabPanel active={activeTab === "gastos"}>
<GastosTab
  spendingByCategoryData={spendingByCategoryData}
  spendingByCardData={spendingByCardData}
  filtroMes={filtroMesAnalise}
  setFiltroMes={setFiltroMesAnalise}
  perfilView={analisePerfilView}
  setPerfilView={setAnalisePerfilView}
  fonteView={analiseFonteView}
  setFonteView={setAnaliseFonteView}
  isDarkMode={isDarkMode}
/>
</PreservedTabPanel>

<PreservedTabPanel active={activeTab === "projecao"}>
<ProjecaoTab
  projection12Months={projection12Months}
  projectionMode={projectionMode}
  setProjectionMode={setProjectionMode}
  saldoInicial={saldoInicialProjecao}
  perfilView={projecaoPerfilView}
  setPerfilView={setProjecaoPerfilView}
  profiles={profiles}
  creditCards={activeCreditCards}
  transactions={transacoes}
  preferencesByProfile={effectiveProjectionPreferencesByProfile}
  onApplyPreferences={handleApplyProjectionPreferences}
  onClearPreferences={handleClearProjectionPreferences}
  onReloadPreferences={loadProjectionPreferencesForProfile}
  preferencesLoadingByProfile={projectionPreferencesLoadingByProfile}
  preferencesErrorByProfile={projectionPreferencesErrorByProfile}
  viewResetSignal={applicationViewResetSignal}
/>
</PreservedTabPanel>
  </div>

          </>
        </div>

{isAddCardModalOpen &&
  createPortal(
    <div className="fixed inset-0 z-[9999]">
      {/* backdrop */}
      <button
        type="button"
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
        onClick={closeAddCardModal}
        aria-label="Fechar modal"
      />

{/* modal */}
<div className="absolute inset-0 overflow-y-auto">
  <div className="min-h-full flex items-start justify-center p-2 pt-3 md:items-center md:pt-2">
    <div className="w-full max-w-[430px] max-h-[calc(100vh-16px)] overflow-y-auto rounded-lg border border-slate-200/70 dark:border-slate-700/60 bg-white/95 dark:bg-slate-900/90 shadow-2xl p-3">
      <div className="flex items-start justify-between gap-2 mb-2">
        <h3 className="text-[15px] font-black text-slate-900 dark:text-white">
          Novo cartão de crédito
        </h3>

        <button
          type="button"
          onClick={closeAddCardModal}
          aria-label="Fechar modal"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
        >
          <span className="text-lg leading-none">&times;</span>
        </button>
      </div>

      <div className="space-y-2">
        <div>
<label className="block text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase mb-1">
  Nome impresso no cartão <span className="text-violet-600 dark:text-violet-400">*</span>
</label>
          <input
            value={ccNome}
            onChange={(e) => setCcNome(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 font-bold outline-none"
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase mb-1">
            Perfil do cartão
          </label>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setCcPerfil("pf")}
              className={`h-9 rounded-lg border transition text-sm font-semibold ${
                ccPerfil === "pf"
                  ? "bg-purple-600 text-white border-purple-500 shadow-[0_10px_25px_rgba(88,28,135,0.35)]"
                  : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
              }`}
            >
              PF
            </button>

            <button
              type="button"
              onClick={() => setCcPerfil("pj")}
              className={`h-9 rounded-lg border transition text-sm font-semibold ${
                ccPerfil === "pj"
                  ? "bg-purple-600 text-white border-purple-500 shadow-[0_10px_25px_rgba(88,28,135,0.35)]"
                  : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
              }`}
            >
              PJ
            </button>
          </div>
        </div>

        <div className="mt-2">
          <button
            type="button"
            onClick={() => setCcDesignOpen((v) => !v)}
            className="w-full flex items-center justify-between rounded-lg border border-slate-200/70 dark:border-slate-700/60 bg-white/60 dark:bg-slate-900/40 px-3 py-2 hover:bg-white/80 dark:hover:bg-slate-800/40 transition"
          >
            <div className="text-left">
              <p className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase">
                Escolha o design do cartão
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div
                className="h-8 w-12 rounded-lg"
                style={{
                  backgroundImage: `linear-gradient(90deg, ${
                    (CC_DESIGNS.find((d) => d.id === ccDesignId) ?? CC_DESIGNS[0]).from
                  }, ${(CC_DESIGNS.find((d) => d.id === ccDesignId) ?? CC_DESIGNS[0]).to})`,
                }}
                title="Preview"
              />
              <span className="text-[11px] font-extrabold text-slate-800 dark:text-slate-100">
                {CC_DESIGNS.find((d) => d.id === ccDesignId)?.label || "Selecionar"}
              </span>
            </div>
          </button>

          {ccDesignOpen && (
            <div className="mt-2 grid grid-cols-3 gap-2">
              {CC_DESIGNS.map((d) => {
                const active = ccDesignId === d.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      setCcDesignId(d.id);
                      setCcDesignOpen(false);
                    }}
                    className={`h-10 rounded-xl transition-all flex items-center justify-center ring-1 ring-inset ring-white/15 hover:ring-white/25 ${
                      active ? "ring-2 ring-inset ring-white/60" : ""
                    }`}
                    style={{ backgroundImage: `linear-gradient(90deg, ${d.from}, ${d.to})` }}
                    title={d.label}
                  >
                    <span className={`text-[11px] font-black ${active ? "text-white" : "text-white/90"}`}>
                      {d.label}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          <div>
<label className="block text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase mb-1">
  Banco emissor <span className="text-violet-600 dark:text-violet-400">*</span>
</label>
            <input
              value={ccEmissor}
              onChange={(e) => setCcEmissor(e.target.value)}
              placeholder="Ex.: Nubank, Itaú, Inter..."
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 font-bold outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase mb-1">
              Validade
            </label>
            <input
              value={ccValidade}
              onChange={(e) => setCcValidade(maskValidadeMMYY(e.target.value))}
              placeholder="00/00"
              inputMode="numeric"
              maxLength={5}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 font-bold outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase mb-1">
            Categoria
          </label>
          <input
            value={ccCategoria}
            onChange={(e) => setCcCategoria(e.target.value)}
            placeholder="Ex.: Platinum, Uniclass, Visa..."
            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 font-bold outline-none"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          <div>
<label className="block text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase mb-1">
  Dia de fechamento <span className="text-violet-600 dark:text-violet-400">*</span>
</label>
            <input
              type="text"
              value={ccFechamento}
              onChange={(e) => setCcFechamento(maskDiaMes(e.target.value))}
              onBlur={() => ccFechamento && setCcFechamento(maskDiaMes(ccFechamento))}
              inputMode="numeric"
              maxLength={2}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 font-bold outline-none"
            />
          </div>

          <div>
<label className="block text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase mb-1">
  Dia de vencimento <span className="text-violet-600 dark:text-violet-400">*</span>
</label>
            <input
              type="text"
              value={ccVencimento}
              onChange={(e) => setCcVencimento(maskDiaMes(e.target.value))}
              onBlur={() => ccVencimento && setCcVencimento(maskDiaMes(ccVencimento))}
              inputMode="numeric"
              maxLength={2}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 font-bold outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase mb-1">
            Limite do cartão
          </label>

          <input
            type="text"
            inputMode="numeric"
            value={ccLimiteRaw ? formatBRLFromIntegers(ccLimiteRaw) : ""}
            placeholder="R$ 0,00"
            onFocus={(e) => {
              const el = e.target as HTMLInputElement;
              requestAnimationFrame(() => {
                const len = el.value.length;
                el.setSelectionRange(len, len);
              });
            }}
            onKeyDown={(e) => {
              const key = e.key;

              if (
                e.ctrlKey ||
                e.metaKey ||
                key === "Tab" ||
                key === "ArrowLeft" ||
                key === "ArrowRight"
              ) {
                return;
              }

              if (key === "Backspace") {
                e.preventDefault();
                setCcLimiteRaw((prev) => prev.slice(0, -1));
                return;
              }

              if (key === "Delete") {
                e.preventDefault();
                setCcLimiteRaw("");
                return;
              }

              if (/^\d$/.test(key)) {
                e.preventDefault();
                setCcLimiteRaw((prev) => {
                  const next = (prev + key).replace(/\D/g, "").slice(0, 12);
                  return next;
                });
                return;
              }

              e.preventDefault();
            }}
            onPaste={(e) => {
              e.preventDefault();
              const text = e.clipboardData.getData("text");
              const digits = (text || "").replace(/\D/g, "").slice(0, 12);
              setCcLimiteRaw(digits);
            }}
            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 font-bold outline-none"
          />
        </div>
      </div>

      <div className="mt-3 flex gap-2 justify-end">
        <button
          type="button"
          onClick={closeAddCardModal}
          className="px-4 py-2 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-slate-100 text-sm font-bold"
        >
          Cancelar
        </button>

<button
  type="button"
  disabled={isSavingCreditCard}
  onClick={() => {
    if (isSavingCreditCard) return;
    handleSaveNewCreditCard();
  }}
  className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-bold"
>
  {isSavingCreditCard ? "Salvando..." : "Salvar"}
</button>
      </div>
    </div>
  </div>
</div>
    </div>,
    document.body
  )}
      </main>
    </div>
  </div>
      {settingsOpen && (
        <div
          className="fixed inset-0 z-[95] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSettingsOpen(false);
            }
          }}
        >
<div
  data-theme={isDarkMode ? "dark" : "light"}
  className="settings-modal flux-help-modal-scroll max-h-[88vh] w-full max-w-5xl overflow-y-auto rounded-3xl border p-5 shadow-2xl sm:p-7"
>              <div className="mb-6 flex items-center justify-between">
                <h3 className="text-2xl font-black text-slate-900 dark:text-white">Configurações</h3>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  className="settings-close p-2 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50 transition"
                  title="Fechar"
                >
                  ✕
                </button>
              </div>

              <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2 lg:gap-5">
                <div className="space-y-3">
                <div className="settings-card rounded-2xl border px-4 py-3 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-[13px] font-semibold text-slate-800 dark:text-slate-100">Tema</p>
                    <p className="text-[12px] text-slate-500 dark:text-slate-400">Alternar entre claro e escuro</p>
                  </div>

<button
  type="button"
  onClick={() => setIsDarkMode((prev) => !prev)}
  aria-label={isDarkMode ? "Ativar modo claro" : "Ativar modo escuro"}
  title={isDarkMode ? "Ativar modo claro" : "Ativar modo escuro"}
  className={`relative flex h-10 w-[86px] items-center rounded-full border px-1.5 transition-all duration-300 focus:outline-none focus:ring-2 ${
    isDarkMode
      ? "border-violet-400/20 bg-[linear-gradient(135deg,rgba(34,0,85,0.95)_0%,rgba(70,0,172,0.95)_100%)] focus:ring-violet-500/30"
      : "border-violet-200 bg-violet-50 focus:ring-violet-200/70"
  }`}
>
  <span
    className={`absolute left-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full shadow-sm transition-all duration-300 ${
      isDarkMode
        ? "translate-x-[40px] bg-white text-violet-700"
        : "translate-x-0 bg-white text-amber-500"
    }`}
  >
    {isDarkMode ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
  </span>

  <span className="flex w-full items-center justify-between px-1 text-[12px]">
    <Sun
      className={`h-4 w-4 transition ${
        isDarkMode ? "text-white/35" : "text-amber-500"
      }`}
    />
    <Moon
      className={`h-4 w-4 transition ${
        isDarkMode ? "text-white" : "text-violet-300"
      }`}
    />
  </span>
</button>
                </div>

                <div className="settings-card rounded-2xl border px-4 py-3 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-[13px] font-semibold text-slate-800 dark:text-slate-100">Dados do app</p>
                    <p className="text-[12px] text-slate-500 dark:text-slate-400">Apaga tudo e volta ao padrão inicial</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setSettingsOpen(false);
                      handleLimparDados();
                    }}
                    className="h-9 px-3 rounded-xl text-[13px] font-semibold whitespace-nowrap
                      bg-rose-600 text-white hover:bg-rose-700 transition
                      focus:outline-none focus:ring-2 focus:ring-rose-200/70 dark:focus:ring-rose-900/60"
                  >
                    Limpar dados
                  </button>
                </div>

                <div className="settings-card rounded-2xl border px-4 py-3 flex items-center justify-between gap-4">
  <div>
    <p className="text-[13px] font-semibold text-slate-800 dark:text-slate-100">Assinatura</p>
    <p className="text-[12px] text-slate-500 dark:text-slate-400">
      Atualize cartão, veja cobranças ou cancele seu plano
    </p>
  </div>

  <button
    type="button"
    onClick={() => {
      setSettingsOpen(false);
      void handleGerenciarAssinatura();
    }}
    className="h-9 px-3 rounded-xl text-[13px] font-semibold whitespace-nowrap
      text-white shadow-lg transition hover:opacity-95
      focus:outline-none focus:ring-2 focus:ring-violet-200/70 dark:focus:ring-violet-900/60"
    style={{
      background: "linear-gradient(135deg, #220055 0%, #4600ac 100%)",
    }}
  >
    Gerenciar assinatura
  </button>
</div>

                </div>
<div className="space-y-3">
  {/* CONTA DE ACESSO */}
  <div className="settings-card overflow-hidden rounded-2xl border">
    <button
      type="button"
      onClick={() => setSettingsAccessOpen((prev) => !prev)}
      className="flex w-full items-center justify-between gap-4 px-4 py-4 text-left transition hover:bg-slate-100/70 dark:hover:bg-white/5"
    >
      <div>
        <p className="text-[13px] font-semibold text-slate-800 dark:text-slate-100">
          Conta de acesso
        </p>
        <p className="mt-1 text-[12px] text-slate-500 dark:text-slate-400">
          Deseja alterar seu e-mail de acesso?
        </p>
      </div>

      <span
        className={`text-[18px] font-semibold text-[#40009c] transition-transform dark:text-violet-300 ${
          settingsAccessOpen ? "rotate-90" : ""
        }`}
      >
        ›
      </span>
    </button>

    {settingsAccessOpen && (
      <div className="border-t border-slate-200/70 px-4 py-4 dark:border-slate-700/60">
        <div>
          <label className="mb-1.5 block text-[11px] font-black uppercase tracking-[0.16em] text-slate-400 dark:text-slate-500">
            E-mail atual
          </label>

          <input
            type="email"
            value={String(session?.user?.email ?? "").trim()}
            disabled
            className="h-11 w-full rounded-2xl border border-slate-200 bg-white/70 px-4 text-[13px] font-semibold text-slate-500 outline-none dark:border-slate-700 dark:bg-slate-950/40 dark:text-slate-400"
          />
        </div>

        <div className="mt-4">
          <label className="mb-1.5 block text-[11px] font-black uppercase tracking-[0.16em] text-slate-400 dark:text-slate-500">
            Novo e-mail de acesso
          </label>

          <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
            <input
              type="email"
              value={settingsNewEmail}
              onChange={(e) => setSettingsNewEmail(e.target.value)}
              placeholder="novo@email.com"
              className="h-11 w-full rounded-2xl border border-slate-200 bg-white px-4 text-[13px] font-semibold text-slate-900 outline-none transition focus:border-[#40009c] focus:ring-4 focus:ring-violet-100 dark:border-slate-700 dark:bg-slate-950/50 dark:text-slate-100 dark:focus:ring-violet-950/40"
            />

            <button
              type="button"
              onClick={handleRequestEmailChange}
              disabled={settingsEmailSaving}
              className="h-11 rounded-2xl px-4 text-[13px] font-semibold text-white shadow-lg transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
              style={{
                background: "linear-gradient(135deg, #220055 0%, #4600ac 100%)",
              }}
            >
              {settingsEmailSaving ? "Enviando..." : "Trocar e-mail"}
            </button>
          </div>

          <p className="mt-2 text-[11px] leading-5 text-slate-500 dark:text-slate-400">
            Enviaremos uma confirmação para o novo e-mail. Por segurança, você será desconectado após solicitar a troca.
          </p>
        </div>
      </div>
    )}
  </div>

{/* SENHA DE ACESSO */}
<div className="settings-card overflow-hidden rounded-2xl border">
  <button
    type="button"
    onClick={() => setSettingsPasswordOpen((prev) => !prev)}
    className="flex w-full items-center justify-between gap-4 px-4 py-4 text-left transition hover:bg-slate-100/70 dark:hover:bg-white/5"
  >
    <div>
      <p className="text-[13px] font-semibold text-slate-800 dark:text-slate-100">
        Senha de acesso
      </p>
      <p className="mt-1 text-[12px] text-slate-500 dark:text-slate-400">
        Alterar senha usada para entrar no FluxMoney
      </p>
    </div>

    <span
      className={`text-[18px] font-semibold text-[#40009c] transition-transform dark:text-violet-300 ${
        settingsPasswordOpen ? "rotate-90" : ""
      }`}
    >
      ›
    </span>
  </button>

  {settingsPasswordOpen && (
    <div className="border-t border-slate-200/70 px-4 py-4 dark:border-slate-700/60">
      <div>
        <label className="mb-1.5 block text-[11px] font-black uppercase tracking-[0.16em] text-slate-400 dark:text-slate-500">
          Senha atual
        </label>

        <input
          type="password"
          value={settingsCurrentPassword}
          onChange={(e) => setSettingsCurrentPassword(e.target.value)}
          placeholder="Digite sua senha atual"
          autoComplete="current-password"
          className="h-11 w-full rounded-2xl border border-slate-200 bg-white px-4 text-[13px] font-semibold text-slate-900 outline-none transition focus:border-[#40009c] focus:ring-4 focus:ring-violet-100 dark:border-slate-700 dark:bg-slate-950/50 dark:text-slate-100 dark:focus:ring-violet-950/40"
        />
      </div>

      <div className="mt-4">
        <label className="mb-1.5 block text-[11px] font-black uppercase tracking-[0.16em] text-slate-400 dark:text-slate-500">
          Nova senha
        </label>

        <input
          type="password"
          value={settingsNewPassword}
          onChange={(e) => setSettingsNewPassword(e.target.value)}
          placeholder="Mínimo 8 caracteres"
          autoComplete="new-password"
          className="h-11 w-full rounded-2xl border border-slate-200 bg-white px-4 text-[13px] font-semibold text-slate-900 outline-none transition focus:border-[#40009c] focus:ring-4 focus:ring-violet-100 dark:border-slate-700 dark:bg-slate-950/50 dark:text-slate-100 dark:focus:ring-violet-950/40"
        />
      </div>

      <div className="mt-4">
        <label className="mb-1.5 block text-[11px] font-black uppercase tracking-[0.16em] text-slate-400 dark:text-slate-500">
          Confirmar nova senha
        </label>

        <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
          <input
            type="password"
            value={settingsConfirmPassword}
            onChange={(e) => setSettingsConfirmPassword(e.target.value)}
            placeholder="Repita a nova senha"
            autoComplete="new-password"
            className="h-11 w-full rounded-2xl border border-slate-200 bg-white px-4 text-[13px] font-semibold text-slate-900 outline-none transition focus:border-[#40009c] focus:ring-4 focus:ring-violet-100 dark:border-slate-700 dark:bg-slate-950/50 dark:text-slate-100 dark:focus:ring-violet-950/40"
          />

          <button
            type="button"
            onClick={handleRequestPasswordChange}
            disabled={settingsPasswordSaving}
            className="h-11 rounded-2xl px-4 text-[13px] font-semibold text-white shadow-lg transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
            style={{
              background: "linear-gradient(135deg, #220055 0%, #4600ac 100%)",
            }}
          >
            {settingsPasswordSaving ? "Alterando..." : "Alterar senha"}
          </button>
        </div>
      </div>
    </div>
  )}
</div>

  {/* WHATSAPP */}
  <div className="settings-card overflow-hidden rounded-2xl border">
    <button
      type="button"
      onClick={() => setSettingsWhatsappOpen((prev) => !prev)}
      className="flex w-full items-center justify-between gap-4 px-4 py-4 text-left transition hover:bg-slate-100/70 dark:hover:bg-white/5"
    >
      <div>
        <p className="text-[13px] font-semibold text-slate-800 dark:text-slate-100">
          WhatsApp
        </p>
        <p className="mt-1 text-[12px] text-slate-500 dark:text-slate-400">
          {String(userWhatsapp ?? "").trim()
            ? formatWhatsappForDisplay(userWhatsapp)
            : "Cadastrar ou alterar número"}
        </p>
      </div>

      <span
        className={`text-[18px] font-semibold text-[#40009c] transition-transform dark:text-violet-300 ${
          settingsWhatsappOpen ? "rotate-90" : ""
        }`}
      >
        ›
      </span>
    </button>

    {settingsWhatsappOpen && (
      <div className="border-t border-slate-200/70 px-4 py-4 dark:border-slate-700/60">
        <label className="mb-1.5 block text-[11px] font-black uppercase tracking-[0.16em] text-slate-400 dark:text-slate-500">
          WhatsApp
        </label>

        <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
          <input
            type="tel"
            value={settingsWhatsapp}
            onChange={(e) =>
              setSettingsWhatsapp(formatWhatsappForDisplay(e.target.value))
            }
            placeholder="(00) 00000-0000"
            className="h-11 w-full rounded-2xl border border-slate-200 bg-white px-4 text-[13px] font-semibold text-slate-900 outline-none transition focus:border-[#40009c] focus:ring-4 focus:ring-violet-100 dark:border-slate-700 dark:bg-slate-950/50 dark:text-slate-100 dark:focus:ring-violet-950/40"
          />

          <button
            type="button"
            onClick={handleSaveSettingsWhatsapp}
            disabled={settingsWhatsappSaving}
            className="h-11 rounded-2xl px-4 text-[13px] font-semibold text-white shadow-lg transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
            style={{
              background: "linear-gradient(135deg, #220055 0%, #4600ac 100%)",
            }}
          >
            {settingsWhatsappSaving ? "Salvando..." : "Salvar WhatsApp"}
          </button>
        </div>
      </div>
    )}
  </div>
</div>

</div>

<div className="rounded-2xl border border-slate-200/70 dark:border-slate-700/60 bg-slate-50/80 dark:bg-slate-800/40 px-4 py-3 flex md:hidden items-center justify-between gap-4">
  <div>
    <p className="text-[13px] font-semibold text-slate-800 dark:text-slate-100">Conta</p>
    <p className="text-[12px] text-slate-500 dark:text-slate-400">Encerrar sessão deste usuário</p>
  </div>

  <button
    type="button"
    onClick={handleLogout}
    className="h-9 px-3 rounded-xl text-[13px] font-semibold whitespace-nowrap
      bg-rose-100 text-rose-700 hover:bg-rose-200 transition
      dark:bg-rose-950/40 dark:text-rose-200 dark:hover:bg-rose-950/60
      focus:outline-none focus:ring-2 focus:ring-rose-200/70 dark:focus:ring-rose-900/60"
  >
    Sair da conta
  </button>
</div>
            </div>
          </div>
      )}

            {/* RESET APP MODAL (digitado) */}
      {resetAppOpen && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-8 max-w-lg w-full shadow-2xl animate-in zoom-in-95 border border-slate-200/60 dark:border-slate-700/60">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-2xl font-black text-slate-900 dark:text-white">
                  Voltar ao padrão inicial
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  Isso vai apagar <b>todas</b> as contas, lançamentos, categorias e configurações salvas neste dispositivo.
                  <br />
                  Para confirmar, digite <b>{RESET_APP_PHRASE}</b> abaixo.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setResetAppOpen(false)}
                className="h-10 w-10 rounded-xl border border-slate-200/60 dark:border-slate-700/60
                           bg-white/60 dark:bg-slate-900/60 text-slate-600 dark:text-slate-300
                           hover:bg-slate-50 dark:hover:bg-slate-800 transition"
                title="Fechar"
              >
                ✕
              </button>
            </div>

            <div className="mt-6 space-y-2">
              <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Confirmação
              </label>

              <input
                value={resetAppText}
                onChange={(e) => setResetAppText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") confirmarResetApp();
                  if (e.key === "Escape") setResetAppOpen(false);
                }}
                placeholder={`Digite ${RESET_APP_PHRASE}`}
                className="w-full h-12 px-4 rounded-xl
                           border border-slate-200 dark:border-slate-700
                           bg-white dark:bg-slate-950/30
                           text-slate-900 dark:text-slate-100
                           outline-none focus:ring-2 focus:ring-violet-500/40"
                autoFocus
              />
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setResetAppOpen(false)}
                className="h-11 px-5 rounded-xl
                           border border-slate-200 dark:border-slate-700
                           bg-white dark:bg-slate-900
                           text-slate-700 dark:text-slate-200 text-sm font-semibold
                           hover:bg-slate-50 dark:hover:bg-slate-800 transition"
              >
                Cancelar
              </button>

              <button
                type="button"
                onClick={confirmarResetApp}
                disabled={resetAppText.trim().toUpperCase() !== RESET_APP_PHRASE}
                className="h-11 px-5 rounded-xl text-sm font-extrabold
                           bg-rose-600 text-white
                           hover:bg-rose-700 transition
                           disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Apagar tudo
              </button>
            </div>
          </div>
        </div>
      )}


{/* EDIT MODAL */}
{editingTransaction && (
  <div
    className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm px-4 py-3"
    onMouseDown={(e) => {
      if (isSavingEditingTransaction) return;
      if (e.target === e.currentTarget) {
        setEditingTransaction(null);
        setEditTagInput("");
      }
    }}
    onKeyDown={(e) => {
      if (e.key === "Escape" && !isSavingEditingTransaction) {
        setEditingTransaction(null);
        setEditTagInput("");
      }
    }}
    tabIndex={-1}
  >
    <div className="w-full max-w-[460px] rounded-[28px] bg-white dark:bg-slate-900 shadow-2xl animate-in zoom-in-95 border border-slate-200/70 dark:border-white/10 overflow-hidden">
      <div className="px-5 pt-5 pb-4 border-b border-slate-200/70 dark:border-white/10">
        <h3 className="text-[20px] leading-tight font-bold text-slate-800 dark:text-white">
          Editar Lançamento
        </h3>
      </div>

      <div className="flux-help-modal-scroll max-h-[70vh] space-y-4 overflow-y-auto px-5 py-4">
        <BufferedEditTransactionFields
          key={String((editingTransaction as any)?.id ?? "editing-transaction")}
          initialDescription={editDescInputRef.current}
          initialValueDigits={editValueInputRef.current}
          descriptionSuggestions={descriptionSuggestions}
          disabled={isSavingEditingTransaction}
          inputClassName={inputModalClass}
          onDraftChange={(draft) => {
            editDescInputRef.current = draft.description;
            editValueInputRef.current = draft.valueDigits;
          }}
          onSubmit={() => {
            if (!isSavingEditingTransaction) salvarEdicao();
          }}
          onCancel={() => {
            if (isSavingEditingTransaction) return;
            setEditingTransaction(null);
            setEditTagInput("");
          }}
        />

{(() => {
  const tipoEditando = String((editingTransaction as any)?.tipo ?? "")
    .trim()
    .toLowerCase();

  const categoriaOriginalNorm = String((editingTransaction as any)?.categoria ?? "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  const isTransferencia =
    !!String((editingTransaction as any)?.transferId ?? "").trim() ||
    categoriaOriginalNorm === "transferencia" ||
    categoriaOriginalNorm.includes("transfer");

  const isReceitaOuDespesaComum =
    (tipoEditando === "receita" || tipoEditando === "despesa") &&
    !isTransferencia;

  const isCartaoCredito = tipoEditando === "cartao_credito";
  const isPfPjEditing = isPfPjTransaction(editingTransaction);

  if (isPfPjEditing) {
    return (
      <div className="space-y-3">
        <div className="rounded-2xl border border-violet-200/70 bg-violet-50/70 p-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-violet-700 dark:border-violet-500/20 dark:bg-violet-500/10 dark:text-violet-300">
          Você vai editar as duas pernas do movimento PF/PJ.
        </div>

        <div>
          <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase mb-1.5">
            Data
          </label>

          <input
            type="date"
            value={editDataInput}
            onChange={(e) => setEditDataInput(e.target.value)}
            className={inputModalClass}
          />
        </div>

        <div className="text-xs">
          <CustomDropdown
            label="Categoria saída"
            value={editCategoriaSaidaInput || ""}
            options={[
              { label: "Sem categoria", value: "" },
              ...((categorias.despesa ?? []).map((c) => ({
                label: c,
                value: c,
              }))),
            ]}
            onSelect={(v: any) => setEditCategoriaSaidaInput(String(v))}
            renderMenuInPortal={true}
            menuMaxHeightPx={220}
            menuMinHeightPx={180}
          />
        </div>

        <div className="text-xs">
          <CustomDropdown
            label="Categoria entrada"
            value={editCategoriaEntradaInput || ""}
            options={[
              { label: "Sem categoria", value: "" },
              ...((categorias.receita ?? []).map((c) => ({
                label: c,
                value: c,
              }))),
            ]}
            onSelect={(v: any) => setEditCategoriaEntradaInput(String(v))}
            renderMenuInPortal={true}
            menuMaxHeightPx={220}
            menuMinHeightPx={180}
          />
        </div>
      </div>
    );
  }

  if (!isReceitaOuDespesaComum && !isCartaoCredito) {
    return null;
  }

  const categoriasDoTipo =
    tipoEditando === "receita" ? categorias.receita : categorias.despesa;
  const isCardInstallment =
    isCartaoCredito &&
    isCreditCardInstallmentTransaction(editingTransaction);
  const canEditCardDate =
    isCartaoCredito &&
    canEditCreditCardTransactionDate(editingTransaction);

  return (
    <div className="space-y-3">
      {isReceitaOuDespesaComum && (
        <>
          <div>
            <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase mb-1.5">
              Data
            </label>

            <input
              type="date"
              value={editDataInput}
              onChange={(e) => setEditDataInput(e.target.value)}
              className={inputModalClass}
            />
          </div>

          <div className="text-xs">
            <CustomDropdown
              label="Categoria"
              value={editCategoriaInput || ""}
              options={[
                { label: "Sem categoria", value: "" },
                ...(categoriasDoTipo ?? []).map((c) => ({
                  label: c,
                  value: c,
                })),
              ]}
              onSelect={(v: any) => setEditCategoriaInput(String(v))}
              renderMenuInPortal={true}
              menuMaxHeightPx={220}
              menuMinHeightPx={180}
            />
          </div>
        </>
      )}

      {isCartaoCredito && (
        <>
          <div>
            <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase mb-1.5">
              Data
            </label>

            <input
              type="date"
              value={editDataInput}
              onChange={(e) => setEditDataInput(e.target.value)}
              disabled={!canEditCardDate}
              className={`${inputModalClass} disabled:cursor-not-allowed disabled:opacity-55`}
            />

            {isCardInstallment && canEditCardDate && (
              <p className="mt-2 rounded-xl border border-violet-200/70 bg-violet-50/70 px-3 py-2 text-[11px] font-semibold leading-relaxed text-violet-700 dark:border-violet-500/20 dark:bg-violet-500/10 dark:text-violet-300">
                Ao alterar a data da primeira parcela, todas as parcelas serão
                reposicionadas nas faturas corretas.
              </p>
            )}

            {isCardInstallment && !canEditCardDate && (
              <p className="mt-2 rounded-xl border border-amber-200/80 bg-amber-50/80 px-3 py-2 text-[11px] font-semibold leading-relaxed text-amber-700 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300">
                Para corrigir a data, edite a parcela 1.
              </p>
            )}
          </div>

          <div className="text-xs">
            <CustomDropdown
              label="Categoria"
              value={editCategoriaInput || ""}
              options={[
                { label: "Sem categoria", value: "" },
                ...(categorias.despesa ?? []).map((c) => ({
                  label: c,
                  value: c,
                })),
              ]}
              onSelect={(v: any) => setEditCategoriaInput(String(v))}
              renderMenuInPortal={true}
              menuMaxHeightPx={220}
              menuMinHeightPx={180}
            />
          </div>

          <div className="text-xs">
            <CustomDropdown
              label="Tag"
              value={editTagInput || ""}
              options={[
                { label: "Sem tag", value: "" },
                ...(ccTags ?? []).map((tag) => ({
                  label: tag,
                  value: tag,
                })),
              ]}
              onSelect={(v: any) => setEditTagInput(String(v))}
              renderMenuInPortal={true}
              menuMaxHeightPx={220}
              menuMinHeightPx={140}
            />
          </div>
        </>
      )}
    </div>
  );
})()}

        {getTransactionRecurrenceId(editingTransaction) && (
          <label className="flex items-center gap-3 p-3 rounded-2xl border border-indigo-100 bg-indigo-50 dark:border-indigo-900/40 dark:bg-indigo-900/20 cursor-pointer hover:bg-indigo-100/60 dark:hover:bg-indigo-900/30 transition-colors">
            <input
              type="checkbox"
              checked={applyToAllRelated}
              onChange={(e) => setApplyToAllRelated(e.target.checked)}
              className="w-5 h-5 rounded-lg text-indigo-600 dark:bg-slate-800"
            />
            <div className="flex flex-col leading-tight">
              <span className="text-[15px] font-bold text-indigo-900 dark:text-indigo-300">
                {String((editingTransaction as any)?.tipo ?? "").toLowerCase() ===
                  "cartao_credito" &&
                getTransactionInstallmentNumber(editingTransaction) > 0 &&
                getTransactionInstallmentTotal(editingTransaction) > 1
                  ? "Atualizar esta parcela e as próximas"
                  : "Atualizar todas as mensalidades futuras"}
              </span>
              <span className="mt-1 text-[10px] font-bold uppercase text-indigo-400 dark:text-indigo-500">
                Parcelas anteriores não serão alteradas
              </span>
            </div>
          </label>
        )}
      </div>

      <div className="px-5 py-4 border-t border-slate-200/70 dark:border-white/10 flex gap-3">
        <button
          type="button"
          disabled={isSavingEditingTransaction}
          onClick={() => {
  if (isSavingEditingTransaction) return;
  setEditingTransaction(null);
  setEditTagInput("");
}}
          className="flex-1 h-12 bg-slate-100 dark:bg-slate-800 rounded-2xl font-bold text-slate-600 dark:text-slate-300 transition-colors hover:bg-slate-200 dark:hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Cancelar
        </button>

        <button
          type="button"
          disabled={isSavingEditingTransaction}
          onClick={() => salvarEdicao()}
          className="flex-1 h-12 bg-indigo-600 text-white rounded-2xl font-bold shadow-lg shadow-indigo-200 dark:shadow-none transition-all hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSavingEditingTransaction ? (
            <span className="inline-flex items-center gap-2">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/60 border-t-white" />
              Editando...
            </span>
          ) : (
            "Salvar Alteração"
          )}
        </button>
      </div>
    </div>
  </div>
)}

{/* DELETE MODAL */}
{deletingTransaction && (
  <div
    className="fixed inset-0 z-[70] bg-slate-900/30 backdrop-blur-[8px] dark:bg-[rgba(2,6,23,0.68)]"
    onClick={() => setDeletingTransaction(null)}
  >
    <div
      className="absolute left-1/2 top-1/2 w-full max-w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-[22px] border border-slate-300/70 bg-[linear-gradient(180deg,rgba(255,255,255,0.98)_0%,rgba(248,250,252,0.98)_100%)] px-[34px] pb-[30px] pt-[34px] text-slate-900 shadow-[0_24px_70px_rgba(15,23,42,0.16),inset_0_1px_0_rgba(255,255,255,0.65)] dark:border-slate-400/10 dark:bg-[linear-gradient(180deg,rgba(8,15,34,0.98)_0%,rgba(5,10,24,0.98)_100%)] dark:text-white dark:shadow-[0_24px_70px_rgba(0,0,0,0.42),inset_0_1px_0_rgba(255,255,255,0.03)]"
      onClick={(e) => e.stopPropagation()}
    >
      <h3 className="text-[18px] leading-[1.2] font-semibold tracking-[-0.02em] text-slate-900 dark:text-slate-50">
        Confirmar exclusão
      </h3>

<div className="mt-3 min-w-0 overflow-hidden break-words text-[14px] leading-[1.75] text-slate-600 dark:text-slate-300">
        {(() => {
          const tx: any = deletingTransaction;

          const catNorm = String(tx?.categoria ?? "")
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "");

          const isTransfer =
            catNorm === "transferencia" || catNorm.includes("transfer");

          const parcelaAtualNum = Number(
            tx?.parcelaAtual ?? tx?.payload?.parcelaAtual ?? 0
          );

          const totalParcelasNum = Number(
            tx?.totalParcelas ?? tx?.payload?.totalParcelas ?? 0
          );

          const recorrenciaIdTx = String(
            tx?.recorrenciaId ?? tx?.payload?.recorrenciaId ?? ""
          ).trim();

          const isCartaoParceladoComum =
            String(tx?.tipo ?? "") === "cartao_credito" &&
            !!recorrenciaIdTx &&
            totalParcelasNum > 1 &&
            parcelaAtualNum > 0;

          const isPagamentoFatura =
            /(pagamento\s*fatura|^fatura\s*:)/i.test(
              String(tx?.descricao ?? "")
            ) ||
            !!tx?.pagamentoFaturaId ||
            !!tx?.faturaPaymentId ||
            !!tx?.meta?.pagamentoFaturaId ||
            !!tx?.meta?.faturaPaymentId;

          if (isCartaoParceladoComum) {
            return (
              <>
                Tem certeza que deseja excluir esta parcela e as próximas?
                As parcelas anteriores serão mantidas. Você está apagando{" "}
<span className="font-semibold break-all whitespace-normal text-slate-900 dark:text-slate-50">
  "{deletingTransaction.descricao}"
</span>
                .
              </>
            );
          }

          if (isTransfer) {
            return (
              <>
                Tem certeza que quer excluir esta transferência? Você está
                apagando{" "}
                <span className="font-semibold text-slate-900 dark:text-slate-50">
                  "{deletingTransaction.descricao}"
                </span>
                .
              </>
            );
          }

          if (recorrenciaIdTx) {
            return (
              <>
                Você está apagando{" "}
<span className="font-semibold break-all whitespace-normal text-slate-900 dark:text-slate-50">
  "{deletingTransaction.descricao}"
</span>
                .
                {isPagamentoFatura ? (
                  <span className="mt-3 block text-sm leading-7 text-slate-600 dark:text-slate-300">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      Atenção:
                    </span>{" "}
                    isso também apagará o{" "}
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      registro do pagamento
                    </span>{" "}
                    da fatura.
                  </span>
                ) : null}{" "}
                Como deseja prosseguir?
              </>
            );
          }

          return (
            <>
              Tem certeza que quer excluir este lançamento? Você está apagando{" "}
<span className="font-semibold break-all whitespace-normal text-slate-900 dark:text-slate-50">
  "{deletingTransaction.descricao}"
</span>
              .
              {/^fatura\s*:/i.test(
                String(deletingTransaction?.descricao ?? "")
              ) && (
                <span className="mt-3 block text-sm leading-7 text-slate-600 dark:text-slate-300">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    Atenção:
                  </span>{" "}
                  ao excluir esta fatura, o registro de pagamento do cartão
                  relacionado a ela também será apagado.
                </span>
              )}
            </>
          );
        })()}
      </div>

      <div className="mt-[26px] space-y-2">
        {(() => {
          const txBtn: any = deletingTransaction;
          const parcelaAtualBtn = Number(
            txBtn?.parcelaAtual ?? txBtn?.payload?.parcelaAtual ?? 0
          );
          const totalParcelasBtn = Number(
            txBtn?.totalParcelas ?? txBtn?.payload?.totalParcelas ?? 0
          );

          const recorrenciaIdBtn = String(
            txBtn?.recorrenciaId ?? txBtn?.payload?.recorrenciaId ?? ""
          ).trim();

          const isCartaoParceladoComumBtn =
            String(txBtn?.tipo ?? "") === "cartao_credito" &&
            !!recorrenciaIdBtn &&
            totalParcelasBtn > 1 &&
            parcelaAtualBtn > 0;

          const isRecorrenciaComumBtn =
            !!recorrenciaIdBtn && !isCartaoParceladoComumBtn;

          return (
            <>
              <button
                type="button"
                onClick={() => confirmarExclusao(false)}
                className="h-11 w-full rounded-[14px] border border-violet-400/20 bg-[linear-gradient(135deg,#7c3aed_0%,#8b5cf6_100%)] px-4 text-sm font-semibold text-white shadow-[0_12px_28px_rgba(124,58,237,0.35)] transition hover:brightness-105"
              >
                {deletingTransaction.categoria === "Transferência"
                  ? "Excluir transferência"
                  : isCartaoParceladoComumBtn
                  ? "Excluir esta parcela em diante"
                  : isRecorrenciaComumBtn
                  ? "Excluir apenas este lançamento"
                  : "Sim, excluir lançamento"}
              </button>

              {isRecorrenciaComumBtn &&
              deletingTransaction.categoria !== "Transferência" ? (
                <button
                  type="button"
                  onClick={() => confirmarExclusao(true)}
                  className="h-11 w-full rounded-[14px] border border-violet-400/20 bg-[linear-gradient(135deg,#7c3aed_0%,#8b5cf6_100%)] px-4 text-sm font-semibold text-white shadow-[0_12px_28px_rgba(124,58,237,0.35)] transition hover:brightness-105"
                >
                  Excluir este e os próximos
                </button>
              ) : null}

              <button
                type="button"
                onClick={() => setDeletingTransaction(null)}
                className="h-11 w-full rounded-[14px] border border-slate-300/80 bg-white/80 px-4 text-sm font-medium text-slate-900 transition hover:bg-slate-50 dark:border-slate-400/15 dark:bg-slate-900/50 dark:text-slate-50 dark:hover:bg-slate-800/70"
              >
                Cancelar
              </button>
            </>
          );
        })()}
      </div>
    </div>
  </div>
)}

      {/* MODAL NOVO BANCO/CARTAO */}
      {showModalMetodo && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 max-w-md w-full shadow-2xl animate-in zoom-in-95">
            <h3 className="text-2xl font-black mb-6 text-slate-800 dark:text-white">Novo Banco/Cartão</h3>
            <input
              type="text"
              autoFocus
              value={inputNovoCartao}
              onChange={(e) => setInputNovoCartao(e.target.value)}
              className="w-full p-4 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl mb-8 outline-none focus:ring-4 focus:ring-indigo-50 dark:focus:ring-indigo-900 font-bold text-slate-800 dark:text-slate-100 transition-all"
              placeholder="Digite o nome..."
              onKeyDown={(e) => e.key === "Enter" && adicionarCartao()}
            />
            <div className="flex gap-4">
              <button
                onClick={() => {
                  setShowModalMetodo(false);
                }}
                className="flex-1 py-4 bg-slate-100 dark:bg-slate-800 rounded-2xl font-black text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={adicionarCartao}
                className="flex-1 py-4 bg-indigo-600 text-white rounded-2xl font-black shadow-lg shadow-indigo-100 dark:shadow-none hover:scale-[1.02] active:scale-95 transition-all"
              >
                Salvar Banco
              </button>
            </div>
          </div>
        </div>
      )}



      {/* MODAL NOVA CATEGORIA */}
      {showModalCategoria && (
       <div className="fixed inset-0 z-[10090] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 max-w-md w-full shadow-2xl animate-in zoom-in-95">
            <h3 className="text-2xl font-black mb-6 text-slate-800 dark:text-white">Nova Categoria</h3>
            <p className="text-xs font-bold text-slate-400 uppercase mb-4">
              Adicionando para:{" "}
              {(() => {
                const targetTipo =
                  formTipo === "transferencia"
                    ? modalCategoriaTargetTipo ?? "despesa"
                    : formTipo === "receita"
                    ? "receita"
                    : "despesa";

                return (
                  <span className={targetTipo === "receita" ? "text-emerald-600" : "text-rose-600"}>
                    {targetTipo === "receita" ? "Entradas" : "Saídas"}
                  </span>
                );
              })()}
            </p>
            <input
              type="text"
              autoFocus
              value={inputNovaCat}
              onChange={(e) => setInputNovaCat(e.target.value)}
              className="w-full p-4 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl mb-8 outline-none focus:ring-4 focus:ring-indigo-50 dark:focus:ring-indigo-900 font-bold text-slate-800 dark:text-slate-100 transition-all"
              placeholder="Digite o nome da categoria..."
              onKeyDown={(e) => e.key === "Enter" && adicionarCategoria()}
            />
            <div className="flex gap-4">
              <button
                onClick={() => {
                  setShowModalCategoria(false);
                  setInputNovaCat("");
                }}
                className="flex-1 py-4 bg-slate-100 dark:bg-slate-800 rounded-2xl font-black text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={adicionarCategoria}
                className="flex-1 py-4 bg-indigo-600 text-white rounded-2xl font-black shadow-lg shadow-indigo-100 dark:shadow-none hover:scale-[1.02] active:scale-95 transition-all"
              >
                Salvar Categoria
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL NOVA TAG */}
{showModalTag && (
  <div className="fixed inset-0 z-[10090] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
    <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 max-w-md w-full shadow-2xl animate-in zoom-in-95">
      <h3 className="text-2xl font-black mb-6 text-slate-800 dark:text-white">
        Nova Tag
      </h3>

      <p className="text-xs font-bold text-slate-400 uppercase mb-4">
        Adicionando para:{" "}
        <span className="text-violet-600 dark:text-violet-400">
          Cartões
        </span>
      </p>

      <input
        type="text"
        autoFocus
        value={novaTag}
        onChange={(e) => setNovaTag(e.target.value)}
        className="w-full p-4 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl mb-8 outline-none focus:ring-4 focus:ring-indigo-50 dark:focus:ring-indigo-900 font-bold text-slate-800 dark:text-slate-100 transition-all"
        placeholder="Digite o nome da tag."
        onKeyDown={(e) => e.key === "Enter" && adicionarTag()}
      />

      <div className="flex gap-4">
        <button
          type="button"
          onClick={() => {
            setShowModalTag(false);
            setNovaTag("");
          }}
          className="flex-1 py-4 bg-slate-100 dark:bg-slate-800 rounded-2xl font-black text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
        >
          Cancelar
        </button>

        <button
          type="button"
          onClick={adicionarTag}
          className="flex-1 py-4 bg-indigo-600 text-white rounded-2xl font-black shadow-lg shadow-indigo-100 dark:shadow-none hover:scale-[1.02] active:scale-95 transition-all"
        >
          Salvar Tag
        </button>
      </div>
    </div>
  </div>
)}

        {accountPickerOpen && typeof document !== "undefined"
  ? createPortal(
      <>
    <button
      type="button"
      className="fixed inset-0 z-[10200] bg-slate-900/60 backdrop-blur-sm"
      onClick={() => setAccountPickerOpen(null)}
      aria-label="Fechar seleção de conta"
    />
    <div className="fixed inset-0 z-[10210] flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-3xl border border-slate-200/70 dark:border-slate-700/60 bg-white/90 dark:bg-slate-900/85 backdrop-blur shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
              Selecionar
            </p>
            <h4 className="text-lg font-black text-slate-900 dark:text-white">
              {accountPickerOpen === "origem" ? "Conta origem" : "Conta destino"}
            </h4>
          </div>

          <button
            type="button"
            onClick={() => setAccountPickerOpen(null)}
            className="h-9 w-9 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
            title="Fechar"
          >
            ✕
          </button>
        </div>

       <div className="sidebar-panel-scroll p-2 max-h-[320px] overflow-auto">
          {profiles
            .filter((p) => {
  const origemVal = String(formContaOrigem || "");
  const destinoVal = String(formContaDestino || "");

  const origemMatch = String(p.id) === origemVal || String(p.name) === origemVal;
  const destinoMatch = String(p.id) === destinoVal || String(p.name) === destinoVal;

  if (accountPickerOpen === "origem") {
    // ao escolher ORIGEM, não pode mostrar a conta que já está no DESTINO
    return !destinoMatch;
  }

  // ao escolher DESTINO, não pode mostrar a conta que já está na ORIGEM
  return !origemMatch;
})

            .map((p) => {
              const selected =
                accountPickerOpen === "origem" ? p.id === formContaOrigem : p.id === formContaDestino;

              return (
<button
  key={p.id}
  type="button"
  onClick={() => {
    if (accountPickerOpen === "origem") setFormContaOrigem(p.id);
    else setFormContaDestino(p.id);
    setAccountPickerOpen(null);
  }}
  className={`w-full text-left px-4 py-3 rounded-2xl transition flex items-center justify-between
    ${selected
      ? "bg-indigo-50 dark:bg-indigo-900/25 border border-indigo-200/60 dark:border-indigo-700/30"
      : "hover:bg-slate-50 dark:hover:bg-slate-800/60"
    }`}
>
  <div className="flex items-center gap-3 min-w-0">
    {/* badge PF/PJ */}
<span
  data-profile={String((p as any)?.perfilConta ?? "").trim().toUpperCase() === "PJ" ? "PJ" : "PF"}
  className="profile-badge inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-[10px] font-bold"
>
  {String((p as any)?.perfilConta ?? "")
    .trim()
    .toUpperCase() === "PJ"
    ? "PJ"
    : "PF"}
</span>

    {/* texto */}
    <div className="min-w-0">
      <div
        className={`text-sm font-semibold truncate ${
          selected
            ? "text-indigo-700 dark:text-indigo-300"
            : "text-slate-800 dark:text-slate-100"
        }`}
      >
{`${String((p as any)?.name ?? (p as any)?.nome ?? "Conta").trim()} • ${String((p as any)?.tipoConta ?? "Corrente").trim().replace(/^Conta\s+/i, "C/ ")}`}
      </div>
    </div>
  </div>

  {selected ? (
    <span className="shrink-0 text-indigo-600 dark:text-indigo-300 text-xs font-bold">✓</span>
  ) : null}
</button>

              );
            })}
        </div>
      </div>
    </div>
      </>,
      document.body
    )
  : null}

{/* ===== Modal: Adicionar Conta ===== */}
{isAddAccountOpen && (
  <div className="fixed inset-0 z-[999]">
    {/* backdrop */}
    <div
      className="absolute inset-0 bg-black/60 backdrop-blur-sm"
      onClick={() => setIsAddAccountOpen(false)}
    />

{/* modal */}
<div className="absolute inset-0 flex items-center justify-center p-4">
  <div className="w-full max-w-[460px] rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-200/10 dark:bg-slate-900/90">
<div className="px-5 py-4 border-b border-[#4600ac]/10 dark:border-white/10 flex items-start justify-between gap-3">
  <div>
    <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.18em] dark:text-slate-400">
      {editingProfileId ? "Editar conta" : "Nova conta"}
    </p>
   <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
      {editingProfileId ? "Editar Conta" : "Adicionar Conta"}
    </h3>
  </div>

  <button
    type="button"
    onClick={() => setIsAddAccountOpen(false)}
    aria-label="Fechar modal"
    className="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
  >
    <span className="text-lg leading-none">&times;</span>
  </button>
</div>

    <div className="mt-4 px-4">
      <div className="flex items-end gap-2 border-b border-slate-200 dark:border-white/10">
        <button
          type="button"
          onClick={() => setAccTab("novo")}
          className={`relative -mb-px px-3 py-1.5 text-sm font-semibold transition ${
            accTab === "novo"
              ? "text-slate-900 border-b-2 border-indigo-500 dark:text-white"
              : "text-slate-500 hover:text-slate-900 dark:text-white/60 dark:hover:text-white"
          }`}
        >
          Nova conta
        </button>

        <button
          type="button"
          onClick={() => setAccTab("gerenciar")}
          className={`relative -mb-px px-3 py-1.5 text-sm font-semibold transition ${
            accTab === "gerenciar"
              ? "text-slate-900 border-b-2 border-indigo-500 dark:text-white"
              : "text-slate-500 hover:text-slate-900 dark:text-white/60 dark:hover:text-white"
          }`}
        >
          Minhas contas
        </button>
      </div>
    </div>

    {accTab === "novo" && (
      <div className="p-3 space-y-3">
        {/* Perfil PF/PJ */}
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase mb-2 dark:text-slate-400">
            Perfil de conta
          </label>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setAccPerfilConta("PF")}
              className={`py-1.5 rounded-lg border text-sm font-bold transition ${
                accPerfilConta === "PF"
  ? "border-[#4600ac] bg-gradient-to-r from-[#220055] to-[#4600ac] text-white shadow-[0_12px_28px_-18px_rgba(70,0,172,0.65)]"
  : "bg-slate-100 border-slate-300 text-slate-700 hover:bg-[#4600ac]/[0.06] hover:border-[#4600ac]/25 dark:bg-slate-800/60 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-white/10"
              }`}
            >
              PF
            </button>

            <button
              type="button"
              onClick={() => setAccPerfilConta("PJ")}
              className={`py-1.5 rounded-lg border text-sm font-bold transition ${
accPerfilConta === "PJ"
  ? "border-[#4600ac] bg-gradient-to-r from-[#220055] to-[#4600ac] text-white shadow-[0_12px_28px_-18px_rgba(70,0,172,0.65)]"
  : "bg-slate-100 border-slate-300 text-slate-700 hover:bg-[#4600ac]/[0.06] hover:border-[#4600ac]/25 dark:bg-slate-800/60 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-white/10"
              }`}
            >
              PJ
            </button>
          </div>
        </div>

        {/* Tipo de conta */}
        <div>
          <CustomDropdown
            label="Tipo de conta"
            placeholder="Selecione"
            value={accTipoConta}
            options={TIPOS_CONTA.map((t) => ({
              value: t,
              label: (
                <div className="flex items-center justify-between gap-3">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {t}
                  </span>
                </div>
              ),
            }))}
            onSelect={(val) => setAccTipoConta(String(val))}
            className="w-full"
          />
        </div>

        {/* Banco / Conta / Agência */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
          <div className="md:col-span-1">
<label className="block text-xs font-bold text-slate-500 uppercase mb-1.5 dark:text-slate-400">
  Banco <span className="text-violet-600 dark:text-violet-400">*</span>
</label>
            <input
              value={accBanco}
              onChange={(e) =>
                setAccBanco(e.target.value.replace(/[^a-zA-Z0-9À-ÿ\s]/g, ""))
              }
              placeholder="Ex: Nubank"
              className="w-full px-3 py-2 rounded-lg text-sm border border-slate-300 bg-slate-50 text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500 dark:bg-slate-800/60 dark:border-slate-700 dark:text-slate-100"
            />
          </div>

          <div className="md:col-span-1">
            <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5 dark:text-slate-400">
              Nº Conta
            </label>
            <input
              value={accNumeroConta}
              onChange={(e) => setAccNumeroConta(e.target.value.replace(/\D/g, ""))}
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="12345-6"
              className="w-full px-3 py-2 rounded-lg text-sm border border-slate-300 bg-slate-50 text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500 dark:bg-slate-800/60 dark:border-slate-700 dark:text-slate-100"
            />
          </div>

          <div className="md:col-span-1 max-w-[170px]">
            <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5 dark:text-slate-400">
              Nº Agência
            </label>
            <input
              value={accNumeroAgencia}
              onChange={(e) => setAccNumeroAgencia(e.target.value.replace(/\D/g, ""))}
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="0001"
              className="w-full px-3 py-2 rounded-lg text-sm border border-slate-300 bg-slate-50 text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500 dark:bg-slate-800/60 dark:border-slate-700 dark:text-slate-100"
            />
          </div>

          {/* Saldo inicial */}
          <div className="mt-2 md:col-span-1 max-w-[160px]">
            <label className="block text-xs font-bold text-slate-500 uppercase mb-2 dark:text-slate-400">
              Saldo inicial
            </label>

            <input
              value={accSaldoInicial}
              onChange={(e) =>
                setAccSaldoInicial(formatBRLFromAnyInput(e.target.value))
              }
              onFocus={(e) => !!!editingProfileId && e.currentTarget.select()}
              onClick={(e) => !!!editingProfileId && e.currentTarget.select()}
              placeholder="R$ 0,00"
              inputMode="numeric"
              readOnly={!!editingProfileId}
className={`w-full px-3 py-2 rounded-lg text-sm border border-slate-300 bg-slate-50 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500 dark:bg-slate-900/40 dark:border-slate-700 ${
  !!editingProfileId ? "opacity-80 cursor-not-allowed" : ""
}`}
            />

{!!!editingProfileId && (
  <p className="mt-1.5 text-[12px] leading-4 text-rose-500 whitespace-nowrap">
    Este "Saldo Inicial" não poderá ser editado depois.
  </p>
)}
          </div>
        </div>
      </div>
    )}

    {accTab === "gerenciar" && (
      <div className="p-4 space-y-3">
        <div className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400">
          Contas cadastradas
        </div>

        <div className="flux-help-modal-scroll max-h-[320px] overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-900/40">
          {profiles.length === 0 ? (
            <div className="p-4 text-sm text-slate-600 dark:text-slate-300">
              Nenhuma conta cadastrada.
            </div>
          ) : (
profiles.map((p) => {
  const isFavorite = String(favoriteAccountId ?? "").trim() === String(p.id ?? "").trim();

  return (
    <div
      key={p.id}
      className="px-3 py-2 flex items-center justify-between gap-3 border-b border-slate-200 last:border-b-0 dark:border-slate-700"
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 min-w-0">

          <div className="text-sm font-semibold truncate text-slate-900 dark:text-slate-100">
            {p.banco || p.name || "Conta"}
          </div>
        </div>

                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {String(p.perfilConta || "").toUpperCase()}
                    {" • "}
                    {String(p.tipoConta || "")}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                                    <button
                    type="button"
                    onClick={() => handleToggleFavoriteAccount(p.id)}
                    className={`p-1.5 transition ${
                      isFavorite
                        ? "text-amber-400 hover:text-amber-500"
                        : "text-slate-400 hover:text-amber-400 dark:text-slate-500 dark:hover:text-amber-300"
                    }`}
                    title={isFavorite ? "Remover dos favoritos" : "Favoritar conta"}
                  >
                    <Star
                      size={17}
                      className={isFavorite ? "fill-current" : ""}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditAccountModal(p.id)}
                    className="p-1.5 text-slate-500 hover:text-indigo-500 dark:text-slate-300 dark:hover:text-indigo-400 transition"
                    title="Editar conta"
                  >
                    <EditIcon />
                  </button>

                  <button
                    type="button"
                    onClick={() => confirmDeleteAccount(p.id)}
                    className="p-1.5 text-rose-600 hover:text-rose-700 dark:text-rose-500 dark:hover:text-rose-400"
                    title="Excluir conta"
                  >
                    <TrashIcon />
                  </button>
                </div>
     </div>
  );
})
            
          )}
        </div>
      </div>
    )}

    {accTab === "novo" && (
      <div className="p-3 border-t border-slate-200 flex gap-2 dark:border-slate-200/10">
        <button
          type="button"
          onClick={() => {
            setIsAddAccountOpen(false);
            setEditingProfileId(null);
          }}
    className="flex-1 h-11 rounded-2xl border border-[#4600ac]/12 bg-[#4600ac]/[0.04] text-sm text-[#220055] font-extrabold transition hover:bg-[#4600ac]/[0.08] dark:border-white/10 dark:bg-white/5 dark:text-white"
        >
          Cancelar
        </button>

<button
  type="button"
  disabled={isSavingAccount}
  onClick={() => {
    if (isSavingAccount) return;
    handleConfirmAddAccount();
  }}
className="flex-1 h-11 rounded-2xl bg-gradient-to-r from-[#220055] to-[#4600ac] text-sm text-white font-extrabold shadow-[0_18px_35px_-20px_rgba(70,0,172,0.75)] transition-all hover:brightness-110 active:scale-[0.99]"
>
  {isSavingAccount
    ? "Salvando..."
    : editingProfileId
      ? "Editar"
      : "Adicionar"}
</button>
      </div>
    )}
  </div>
</div>
  </div>
)}

{confirmState && (
  <div
    className="fixed inset-0 z-[10120] bg-slate-900/30 backdrop-blur-[8px] dark:bg-[rgba(2,6,23,0.68)]"
    onClick={() => {
      confirmState.onCancel?.();
      fecharConfirmacao();
    }}
  >
    <div
      className="absolute left-1/2 top-1/2 w-full max-w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-[22px] border border-slate-300/70 bg-[linear-gradient(180deg,rgba(255,255,255,0.98)_0%,rgba(248,250,252,0.98)_100%)] px-[34px] pb-[30px] pt-[34px] text-slate-900 shadow-[0_24px_70px_rgba(15,23,42,0.16),inset_0_1px_0_rgba(255,255,255,0.65)] dark:border-slate-400/10 dark:bg-[linear-gradient(180deg,rgba(8,15,34,0.98)_0%,rgba(5,10,24,0.98)_100%)] dark:text-white dark:shadow-[0_24px_70px_rgba(0,0,0,0.42),inset_0_1px_0_rgba(255,255,255,0.03)]"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="text-[18px] leading-[1.2] font-semibold tracking-[-0.02em] text-slate-900 dark:text-slate-50">
        {confirmState.title}
      </div>

      <div className="mt-3 space-y-3">
        {String(confirmState.message ?? "")
          .split("\n\n")
          .filter(Boolean)
          .map((paragraph, index, arr) => {
            const isLast = index === arr.length - 1;

            return (
              <p
                key={`${index}-${paragraph.slice(0, 20)}`}
                className={
                  isLast
                    ? "text-[13px] leading-6 text-slate-500 dark:text-slate-400"
                    : "text-[14px] leading-[1.75] text-slate-600 dark:text-slate-300"
                }
              >
                {paragraph}
              </p>
            );
          })}
      </div>

      <div className="mt-[26px] flex items-center justify-end gap-3">
        <button
          className="h-11 rounded-[14px] border border-slate-300/80 bg-white/80 px-5 text-sm font-medium text-slate-900 transition hover:bg-slate-50 dark:border-slate-400/15 dark:bg-slate-900/50 dark:text-slate-50 dark:hover:bg-slate-800/70"
          onClick={() => {
            confirmState.onCancel?.();
            fecharConfirmacao();
          }}
        >
          {confirmState.cancelText}
        </button>

        <button
          className="h-11 rounded-[14px] border border-violet-400/20 bg-[linear-gradient(135deg,#7c3aed_0%,#8b5cf6_100%)] px-5 text-sm font-semibold text-white shadow-[0_12px_28px_rgba(124,58,237,0.35)] transition hover:brightness-105"
          onClick={() => {
            confirmState.onConfirm();
            fecharConfirmacao();
          }}
        >
          {confirmState.confirmText}
        </button>
      </div>
    </div>
  </div>
)}

    </div>
    {isEditNameModalOpen && (
  <div className="fixed inset-0 z-[260] flex items-center justify-center px-4">
    <button
      type="button"
      aria-label="Fechar modal"
      onClick={() => setIsEditNameModalOpen(false)}
      className="absolute inset-0 bg-slate-900/30 backdrop-blur-[2px]"
    />

    <div className="relative z-[261] w-full max-w-[420px] rounded-[24px] border border-slate-200 bg-white p-5 shadow-[0_18px_48px_rgba(15,23,42,0.18)] dark:border-white/10 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
            Editar nome
          </h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Escolha como o FluxMoney deve te chamar.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsEditNameModalOpen(false)}
          className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-white/10 dark:hover:text-white"
          aria-label="Fechar"
        >
          <X size={18} />
        </button>
      </div>

      <div className="mt-5">
        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
          Seu nome
        </label>

        <input
          type="text"
          value={editDisplayNameInput}
          onChange={(e) => setEditDisplayNameInput(e.target.value)}
          placeholder="Digite seu nome"
          className="mt-2 h-[48px] w-full max-w-[280px] rounded-2xl border border-violet-200 bg-white px-4 text-[14px] text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#40009c] focus:ring-4 focus:ring-[#40009c]/10 dark:border-white/10 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500"
        />
      </div>

      <div className="mt-5 flex items-center gap-3">
        <button
          type="button"
          onClick={handleSaveEditedDisplayName}
          disabled={isSavingDisplayName}
          className="inline-flex h-10 items-center justify-center rounded-2xl bg-[#40009c] px-4 text-sm font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSavingDisplayName ? "Salvando..." : "Salvar"}
        </button>

        <button
          type="button"
          onClick={() => setIsEditNameModalOpen(false)}
          className="inline-flex h-10 items-center justify-center rounded-2xl px-2 text-sm font-medium text-slate-400 transition hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300"
        >
          Cancelar
        </button>
      </div>
    </div>
  </div>
)}
<StatementImportModal
  open={isAccountStatementImportOpen}
  mode="account"
  options={statementImportAccountOptions}
  selectedTargetId={statementImportAccountId}
  onChangeTargetId={setStatementImportAccountId}
  onClose={() => setIsAccountStatementImportOpen(false)}
onContinue={async ({ mode, format, file, targetId }) => {
  try {
    validateStatementImportFile(file, format);

    const rawContent = await readStatementImportFileAsText(file);
    const preview = parseStatementImportPreview({
      format,
      rawContent,
    });

    console.log("IMPORT_ACCOUNT_V1", {
      mode,
      format,
      fileName: file.name,
      targetId,
      rawLength: rawContent.length,
      summary: preview.summary,
      rawPreview: rawContent.split(/\r?\n/).slice(0, 12),
rows: preview.rows.slice(0, 10),
    });

setStatementImportPreview({
  open: true,
  mode,
  format,
  fileName: file.name,
  targetId,
  targetLabel:
    statementImportAccountOptions.find((item) => item.value === targetId)?.label ??
    targetId,
  rows: preview.rows,
  summary: preview.summary,
});

setIsAccountStatementImportOpen(false);

  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Erro ao gerar prévia da conta.";
    toastCompact(message, "error");
  }
}}
/>

<StatementImportModal
  open={isCreditCardStatementImportOpen}
  mode="credit_card"
options={
  statementImportCreditCardLocked
    ? statementImportCreditCardOptions.filter(
        (item) => String(item.value) === String(statementImportCreditCardId)
      )
    : statementImportCreditCardOptions
}
selectedTargetId={statementImportCreditCardId}
isTargetLocked={statementImportCreditCardLocked}
onChangeTargetId={(value) => {
  if (statementImportCreditCardLocked) return;
  setStatementImportCreditCardId(value);
}}
onClose={() => {
  setIsCreditCardStatementImportOpen(false);
  setStatementImportCreditCardLocked(false);
}}
onContinue={async ({ mode, format, file, targetId }) => {
  try {
    validateStatementImportFile(file, format);

    const rawContent = await readStatementImportFileAsText(file);
    const preview = parseStatementImportPreview({
      format,
      rawContent,
    });

    console.log("IMPORT_CREDIT_CARD_V1", {
      mode,
      format,
      fileName: file.name,
      targetId,
      rawLength: rawContent.length,
      summary: preview.summary,
     rawPreview: rawContent.split(/\r?\n/).slice(0, 20),
rows: preview.rows.slice(0, 10),
    });

setStatementImportPreview({
  open: true,
  mode,
  format,
  fileName: file.name,
  targetId,
  targetLabel:
    statementImportCreditCardOptions.find((item) => item.value === targetId)?.label ??
    targetId,
  rows: preview.rows,
  summary: preview.summary,
});

setIsCreditCardStatementImportOpen(false);

  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Erro ao gerar prévia do cartão.";
    toastCompact(message, "error");
  }
}}
/>

<StatementImportPreviewModal
  preview={statementImportPreview}
  categorias={categorias}
  ccTags={ccTags}
  onClose={() => setStatementImportPreview(null)}
  onPrepareImport={handlePrepareStatementImport}
  onToggleRowSelection={handleToggleStatementImportRowSelection}
  onEditRowDescription={handleUpdateStatementImportRowDescription}
  onChangeRowCategory={handleUpdateStatementImportRowCategory}
  removerCategoria={removerCategoria}
  onOpenCategoriaModal={(tipo?: "despesa" | "receita") => {
    setModalCategoriaTargetTipo(tipo ?? null);
    setShowModalCategoria(true);
  }}
  onChangeRowTag={handleUpdateStatementImportRowTag}
  onRemoveTag={removeCCTag}
  onOpenTagModal={() => setShowModalTag(true)}
  onChangeRowPlanningType={handleUpdateStatementImportRowPlanningType}
  onSetRowPlanningEndDate={handleUpdateStatementImportRowPlanningEndDate}
  onSetRowInstallmentConfig={handleUpdateStatementImportRowInstallmentConfig}
  isImporting={isStatementImporting}
/>
    </SidebarShell>
  );
};

export default App;
