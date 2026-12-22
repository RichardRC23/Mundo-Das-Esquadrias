(() => {
  const target = document.getElementById("public-prices-list");
  if (!target) return;
  const names = { porta: "Portas", janela: "Janelas", box: "Box", fachada: "Fachadas", guarda_corpo: "Guarda-corpos", fechamento: "Fechamentos", espelho: "Espelhos e vidros", cobertura: "Coberturas", manutencao: "Manutenção", outro: "Outros projetos" };
  const money = (cents) => (Number(cents) / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const line = (label, value) => {
    const span = document.createElement("span");
    span.textContent = `${label} ${money(value)}`;
    return span;
  };
  ContaAPI.request("/api/catalogo/precos").then(({ precos, configuracoes = [] }) => {
    const groups = new Map();
    for (const price of precos) {
      if (!groups.has(price.categoria)) groups.set(price.categoria, []);
      groups.get(price.categoria).push(price);
    }
    target.replaceChildren();
    for (const [category, prices] of groups) {
      const details = document.createElement("details");
      details.className = "public-price-group";
      const summary = document.createElement("summary");
      summary.textContent = `${names[category] || category} · ${prices.length} modelos`;
      details.append(summary);
      const list = document.createElement("div");
      list.className = "public-price-grid";
      for (const price of prices) {
        const card = document.createElement("article");
        card.className = "public-price-card";
        const title = document.createElement("h3");
        title.textContent = price.modelo;
        const values = document.createElement("div");
        values.className = "public-price-values";
        values.append(line("Por m²", price.preco_m2_centavos), line("Mínimo", price.preco_minimo_centavos), line("Instalação/unidade", price.instalacao_centavos));
        card.append(title, values);
        for (const config of configuracoes.filter((item) => item.categoria === price.categoria && item.modelo === price.modelo)) {
          const special = document.createElement("p");
          special.className = "public-price-special";
          special.textContent = `${config.linha_aluminio} · ${config.numero_folhas} folhas · vidro ${config.composicao_vidro.toLowerCase()} ${config.tipo_vidro.toLowerCase()}: ${money(config.preco_m2_centavos)}/m² · mínimo ${money(config.preco_minimo_centavos)} · instalação ${money(config.instalacao_centavos)}`;
          card.append(special);
        }
        list.append(card);
      }
      details.append(list);
      target.append(details);
    }
    if (!precos.length) target.textContent = "Nenhum preço está disponível no momento.";
  }).catch(() => { target.textContent = "Preços temporariamente indisponíveis. Solicite um orçamento para receber uma estimativa."; });
})();
