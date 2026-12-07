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

test("abas inativas preservam estado sem rerenderizar conteúdo oculto", () => {
  const source = readFileSync("src/App.tsx", "utf8");
  const panels = source.match(
    /<PreservedTabPanel tab="(?:transacoes|gastos|projecao)">/g
  );

  assert.equal(panels?.length, 3);
  assert.match(
    source,
    /previous\.tab === next\.tab && getActiveTab\(\) !== next\.tab/
  );
  assert.match(source, /const active = useActiveTab\(\) === tab/);
  assert.match(source, /aria-hidden=\{!active\}/);
  assert.doesNotMatch(
    source,
    /<div className=\{activeTab === "(?:transacoes|gastos|projecao)" \? "block" : "hidden"\}>/
  );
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
  assert.match(sidebarSource, /transition-\[width\] duration-150 ease-out/);
  assert.match(
    sidebarSource,
    /transition-transform duration-150 ease-out will-change-transform/
  );
  assert.doesNotMatch(sidebarSource, /startTransition/);
  assert.match(headerSource, /transition-colors duration-100/);
});

test("cartões montam sob demanda e permanecem preservados após a primeira abertura", () => {
  const source = readFileSync("src/App.tsx", "utf8");

  assert.match(source, /const LazyPreservedTabPanel = memo/);
  assert.match(source, /const hasOpenedRef = useRef\(active\)/);
  assert.match(
    source,
    /<LazyPreservedTabPanel tab="cartoes" render=\{\(\) => \(/
  );
  assert.doesNotMatch(source, /\{activeTab === "cartoes" && \(/);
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

test("gráficos, cartões detalhados e PDF ficam fora do bundle inicial", () => {
  const appSource = readFileSync("src/App.tsx", "utf8");
  const transactionPdfSource = readFileSync(
    "src/app/transactions/reports/transacoesPdfReport.ts",
    "utf8"
  );
  const cardsPdfSource = readFileSync(
    "src/app/credit/reports/cardsResumoPdfReport.ts",
    "utf8"
  );

  assert.match(appSource, /const loadGastosTab = \(\) => import\(/);
  assert.match(appSource, /const loadProjecaoTab = \(\) => import\(/);
  assert.match(appSource, /const loadCreditDashboard = \(\) => import\(/);
  assert.doesNotMatch(appSource, /import GastosTab from/);
  assert.doesNotMatch(appSource, /import ProjecaoTab from/);
  assert.match(transactionPdfSource, /await import\("html2pdf\.js"\)/);
  assert.match(cardsPdfSource, /await import\("html2pdf\.js"\)/);
});
