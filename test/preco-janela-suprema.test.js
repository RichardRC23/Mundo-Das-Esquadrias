const test = require("node:test");
const assert = require("node:assert/strict");
const { calcularJanelaSuprema4Folhas } = require("../lib/catalogo-precos");

const janela = {
  categoria: "janela", modelo: "De correr", linha_aluminio: "Suprema",
  numero_folhas: "4", composicao_vidro: "Temperado", tipo_vidro: "Incolor",
};

test("janela Suprema de quatro folhas usa o preço combinado e a instalação", () => {
  assert.deepEqual(calcularJanelaSuprema4Folhas(janela, 2, true),
    { produtoUnitario: 98000, instalacaoUnitaria: 15000 });
  assert.deepEqual(calcularJanelaSuprema4Folhas(janela, 0.5, false),
    { produtoUnitario: 45000, instalacaoUnitaria: 0 });
});

test("a regra não altera outras configurações", () => {
  for (const [field, value] of [["numero_folhas", "2"], ["linha_aluminio", "Gold"],
    ["composicao_vidro", "Laminado"], ["tipo_vidro", "Fumê"], ["modelo", "Fixa"]]) {
    assert.equal(calcularJanelaSuprema4Folhas({ ...janela, [field]: value }, 2, true), null);
  }
});
