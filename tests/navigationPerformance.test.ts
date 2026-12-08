import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("resumo não adiciona hooks depois do retorno condicional de acesso", () => {
  const source = readFileSync("src/App.tsx", "utf8");
  const accessReturnIndex = source.indexOf(
    'if (accessRole !== "admin" && !hasSubscriptionAccess)'
  );

  assert.notEqual(accessReturnIndex, -1);
  assert.doesNotMatch(
    source.slice(accessReturnIndex),
    /\buse(?:Memo|State|Effect|Ref|Callback|Reducer|Context|LayoutEffect)\s*\(/
  );
  assert.match(source, /const computeCardSummary = \(\) => \{/);
});

test("painel lateral monta conteúdo pesado somente para o viewport ativo", () => {
  const source = readFileSync("src/components/layout/SidebarShell.tsx", "utf8");

  assert.match(source, /window\.matchMedia\("\(min-width: 768px\)"\)/);
  assert.match(source, /\{isDesktopViewport\s*\?/);
  assert.match(source, /\{!isDesktopViewport\s*\?/);
});

test("navegação aplica imediatamente o estado visual solicitado", () => {
  const appSource = readFileSync("src/App.tsx", "utf8");
  const sidebarSource = readFileSync(
    "src/components/layout/SidebarShell.tsx",
    "utf8"
  );

  assert.match(appSource, /setActiveTab\(tab\);\s*};/);
  assert.doesNotMatch(
    appSource,
    /startTransition\(\(\) => setActiveTab\(tab\)\)/
  );
  assert.doesNotMatch(sidebarSource, /startTransition/);
  assert.doesNotMatch(sidebarSource, /requestAnimationFrame/);
});

test("resumo reutiliza cálculos bancários e de cartões em rerenders visuais", () => {
  const source = readFileSync("src/App.tsx", "utf8");

  assert.match(source, /dashboardPerformanceCacheRef/);
  assert.match(source, /canReuseBankSummary/);
  assert.match(source, /canReuseCardSummary/);
  assert.match(
    source,
    /cachedCardSummary\?\.payments === pagamentosFatura/
  );
  assert.match(
    source,
    /cachedCardSummary\?\.manualStatuses === faturasStatusManual/
  );
});

test("transações permanece aquecida e as demais abas montam sob demanda", () => {
  const source = readFileSync("src/App.tsx", "utf8");
  const panels = source.match(
    /<ActiveTabPanel tab="(?:cartoes|gastos|projecao)">/g
  );

  assert.equal(panels?.length, 3);
  assert.match(source, /return activeTab === tab \? <>\{children\}<\/> : null/);
  assert.match(source, /<TransactionsTabPanel>/);
  assert.match(source, /className=\{active \? "block" : "hidden"\}/);
  assert.match(source, /aria-hidden=\{!active\}/);
  assert.doesNotMatch(source, /PreservedTabPanel/);
});

test("navegação visual responde imediatamente e evita animações amplas", () => {
  const appSource = readFileSync("src/App.tsx", "utf8");
  const sidebarSource = readFileSync(
    "src/components/layout/SidebarShell.tsx",
    "utf8"
  );
  const headerSource = readFileSync(
    "src/components/layout/AppHeaderNav.tsx",
    "utf8"
  );

  assert.match(appSource, /setActiveTab\(tab\);\s*};/);
  assert.doesNotMatch(
    appSource,
    /startTransition\(\(\) => setActiveTab\(tab\)\)/
  );
  assert.doesNotMatch(sidebarSource, /transition-\[width\]/);
  assert.match(sidebarSource, /\[contain:layout_paint\]/);
  assert.match(sidebarSource, /w-24[\s\S]*hover:w-72/);
  assert.doesNotMatch(sidebarSource, /clip-path/);
  assert.doesNotMatch(sidebarSource, /setIsHovered|setIsPinnedOpen/);
  assert.match(sidebarSource, /text-left transition-none/);
  assert.match(sidebarSource, /hidden whitespace-nowrap[\s\S]*group-hover\/sidebar:inline/);
  assert.match(sidebarSource, /left-\[38px\] top-\[7px\]/);
  assert.doesNotMatch(
    sidebarSource,
    /opacity-0 group-hover\/sidebar:opacity-100/
  );
  assert.match(
    sidebarSource,
    /transition-transform duration-75 ease-out will-change-transform/
  );
  assert.doesNotMatch(sidebarSource, /startTransition/);
  assert.match(headerSource, /transition-colors duration-100/);
});

test("cartões e transações do cartão não dependem de chunk tardio", () => {
  const source = readFileSync("src/App.tsx", "utf8");

  assert.match(source, /import \{ CreditDashboard \} from "\.\/app\/credit\/CreditDashboard"/);
  assert.match(source, /<ActiveTabPanel tab="cartoes">/);
  assert.doesNotMatch(source, /loadCreditDashboard/);
  assert.doesNotMatch(source, /LazyPreservedTabPanel/);
});

test("troca de aba usa store externo e não invalida o App inteiro", () => {
  const appSource = readFileSync("src/App.tsx", "utf8");
  const storeSource = readFileSync(
    "src/app/navigation/tabNavigationStore.ts",
    "utf8"
  );
  const headerSource = readFileSync(
    "src/components/layout/AppHeaderNav.tsx",
    "utf8"
  );

  assert.doesNotMatch(appSource, /useState<TabType>\("transacoes"\)/);
  assert.match(storeSource, /useSyncExternalStore/);
  assert.match(storeSource, /if \(nextTab === activeTab\) return/);
  assert.match(headerSource, /const activeTab = useActiveTab\(\)/);
});

test("campos da conta mantêm digitação fora do estado do App", () => {
  const appSource = readFileSync("src/App.tsx", "utf8");
  const fieldsSource = readFileSync(
    "src/components/BufferedAccountFields.tsx",
    "utf8"
  );

  assert.match(appSource, /<BufferedAccountFields/);
  assert.match(appSource, /const accountDraft = accountFieldsDraftRef\.current/);
  assert.doesNotMatch(appSource, /onChange=\{\(e\) => setAccBanco/);
  assert.match(fieldsSource, /const \[draft, setDraft\] = useState\(initialDraft\)/);
});

test("troca de cartão reutiliza listas e cálculo mensal estável", () => {
  const appSource = readFileSync("src/App.tsx", "utf8");
  const dashboardSource = readFileSync(
    "src/app/credit/CreditDashboard.tsx",
    "utf8"
  );

  assert.match(appSource, /const creditDashboardTransactions = useMemo/);
  assert.match(appSource, /const creditDashboardAccountOptions = useMemo/);
  assert.match(appSource, /transacoes=\{creditDashboardTransactions\}/);
  assert.match(appSource, /contaPagamentoOptions=\{creditDashboardAccountOptions\}/);
  assert.match(
    dashboardSource,
    /const txMes = useMemo\(/
  );
  assert.doesNotMatch(dashboardSource, /console\.log\("CREDIT_DASHBOARD/);
});

test("abas de uso frequente são imediatas e somente PDF fica sob demanda", () => {
  const appSource = readFileSync("src/App.tsx", "utf8");
  const transactionPdfSource = readFileSync(
    "src/app/transactions/reports/transacoesPdfReport.ts",
    "utf8"
  );
  const cardsPdfSource = readFileSync(
    "src/app/credit/reports/cardsResumoPdfReport.ts",
    "utf8"
  );

  assert.match(appSource, /import GastosTab from/);
  assert.match(appSource, /import ProjecaoTab from/);
  assert.match(appSource, /import \{ CreditDashboard \} from/);
  assert.doesNotMatch(appSource, /const loadGastosTab/);
  assert.doesNotMatch(appSource, /const loadProjecaoTab/);
  assert.doesNotMatch(appSource, /const loadCreditDashboard/);
  assert.match(transactionPdfSource, /await import\("html2pdf\.js"\)/);
  assert.match(cardsPdfSource, /await import\("html2pdf\.js"\)/);
});
