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

// Exercita os eventos reais do formulário, sem DOM externo, conta ou rede.
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { PRECOS_INICIAIS, AJUSTES_PRECO, PRECO_JANELA_SUPREMA_4_FOLHAS, ajustarProduto } = require("../lib/catalogo-precos");
const script = fs.readFileSync(path.join(__dirname, "../site/orcamento.js"), "utf8");
const moeda = (centavos) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(centavos / 100);

async function preencherFormulario({ largura = 150, altura = 100, quantidade = 1, folhas = "4", instalacao = false } = {}) {
  const elements = new Map();
  const node = () => ({
    value: "", innerHTML: "", style: {}, dataset: {},
    classList: { add() {}, remove() {}, toggle() {} },
    addEventListener(event, listener) { this[event] = listener; },
    scrollIntoView() {}, replaceChildren() {},
  });
  const get = (id) => {
    if (!elements.has(id)) elements.set(id, node());
    return elements.get(id);
  };
  const product = { ...node(), dataset: { category: "janela", material: "aluminio_vidro" } };
  const next = node();
  const document = {
    addEventListener(event, listener) { assert.equal(event, "DOMContentLoaded"); listener(); },
    getElementById: get,
    querySelectorAll(selector) {
      if (selector === ".product-card") return [product];
      if (selector === "[data-next]") return [next];
      return [];
    },
    querySelector(selector) {
      if (selector === 'input[name="cor"]:checked') return { value: "Branco" };
      if (selector === 'input[name="instalacao"]:checked') return { value: instalacao ? "sim" : "nao" };
      return get(selector);
    },
  };
  const base = PRECOS_INICIAIS.find((preco) => preco.categoria === "janela" && preco.modelo === "De correr");
  const precos = [{ ...base, precos_vidros: { Incolor: { ...base } } }];
  let preview;
  const ContaAPI = {
    async request(route, options) {
      if (route === "/api/catalogo/precos") return { precos, ajustes: AJUSTES_PRECO, configuracoes: [PRECO_JANELA_SUPREMA_4_FOLHAS] };
      if (route === "/api/perfil") return { usuario: {} };
      if (route === "/api/orcamentos/acesso") return { acesso: { restantes: 1 } };
      if (route === "/api/pagamentos/mercadopago/compras") return { compras: [] };
      assert.equal(route, "/api/orcamentos/previa");
      assert.equal(options.body.instalacao, instalacao);
      const [item] = options.body.itens;
      assert.equal(item.numero_folhas, folhas);
      const area = largura * altura / 10000;
      const special = calcularJanelaSuprema4Folhas(item, area, instalacao);
      const produtoUnitario = special?.produtoUnitario ?? ajustarProduto(Math.max(Math.round(area * base.preco_m2_centavos), base.preco_minimo_centavos), { ...item, tipo_vidro: "" });
      const instalacaoUnitaria = special?.instalacaoUnitaria ?? (instalacao ? base.instalacao_centavos : 0);
      const subtotal = (produtoUnitario + instalacaoUnitaria) * item.quantidade;
      preview = { total_centavos: subtotal, detalhes: [{ subtotal_centavos: subtotal }], tipo_calculo: "estimativa" };
      return preview;
    },
  };
  vm.runInNewContext(script, { document, ContaAPI, location: { search: "" }, URLSearchParams });
  await new Promise(setImmediate);
  product.click();
  next.click();
  const values = {
    "item-modelo": "De correr", "item-linha-aluminio": "Suprema", "item-vidro": "Incolor",
    "item-composicao-vidro": "Temperado", "item-espessura": "6 mm", "item-numero-folhas-janela": folhas,
    "item-largura": String(largura), "item-altura": String(altura), "item-quantidade": String(quantidade),
    "contact-name": "Cliente de Teste", "contact-phone": "21999990001", "contact-city": "Rio de Janeiro",
  };
  for (const [id, value] of Object.entries(values)) get(id).value = value;
  get("add-item").click();
  const lista = get("items-list").innerHTML;
  next.click();
  next.click();
  await new Promise(setImmediate);
  assert.ok(preview, "A revisão deve consultar a API");
  return { lista, revisao: get("review-content").innerHTML, total: preview.total_centavos, aviso: get("price-notice").innerHTML };
}

test("formulário mantém preço da Suprema entre lista e revisão", async () => {
  const casos = [
    [{}, 73500, 73500],
    [{ instalacao: true }, 73500, 88500],
    [{ largura: 100, altura: 50 }, 45000, 45000],
    [{ quantidade: 2, instalacao: true }, 147000, 177000],
    [{ folhas: "2" }, 162000, 162000],
  ];
  for (const [opcoes, produto, total] of casos) {
    const resultado = await preencherFormulario(opcoes);
    assert.ok(resultado.lista.includes(moeda(produto)), resultado.lista);
    assert.ok(resultado.lista.includes("sem instalação"));
    assert.equal(resultado.total, total);
    assert.ok(resultado.revisao.includes(moeda(total)), resultado.revisao);
    assert.ok(resultado.aviso.includes(moeda(total)));
  }
});
