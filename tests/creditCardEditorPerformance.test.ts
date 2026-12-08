import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const appSource = readFileSync("src/App.tsx", "utf8");
const editorSource = readFileSync(
  "src/app/credit/CreditCardEditorFields.tsx",
  "utf8"
);

test("campos do cartão atualizam localmente sem renderizar o App inteiro", () => {
  assert.match(appSource, /<CreditCardEditorFields/);
  assert.match(appSource, /onSave=\{handleSaveNewCreditCard\}/);
  assert.doesNotMatch(appSource, /const \[ccNome, setCcNome\]/);
  assert.doesNotMatch(appSource, /onChange=\{\(e\) => setCcNome/);

  assert.match(
    editorSource,
    /const \[draft, setDraft\] = useState\(initialDraft\)/
  );
  assert.match(editorSource, /void onSave\(draft\)/);
  assert.match(editorSource, /memo\(CreditCardEditorFieldsComponent\)/);
});

test("edição preserva campos, perfil, limite e design atuais do cartão", () => {
  assert.match(appSource, /creditCardEditorInitialDraftRef\.current = \{/);
  assert.match(appSource, /limiteRaw: String\(\(c as any\)\.limite \?\? 0\)/);
  assert.match(appSource, /designId: currentDesign\.id/);
  assert.match(appSource, /CREDIT_CARD_DESIGNS\.find/);
  assert.match(appSource, /handleSaveNewCreditCard = async \(draft: CreditCardEditorDraft\)/);
});
