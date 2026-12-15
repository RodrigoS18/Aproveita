(function () {
  "use strict";

  const form = document.getElementById("formBusca");
  const input = document.getElementById("inputBusca");
  const lista = document.getElementById("listaOfertas");
  const dropdown = document.getElementById("resultadosBusca");
  const backdrop = document.getElementById("buscaBackdrop");

  if (!form || !input || !lista || !dropdown) return;

  const cards = Array.from(lista.querySelectorAll("[data-nome]"));
  const MAX_RESULTADOS = 5;

  const CLASSES_DESTAQUE = ["outline-2", "outline-offset-2", "outline-marca"];
  const CLASSES_ITEM =
    "flex cursor-pointer items-center gap-2 px-4 py-2 transition-colors duration-150 hover:bg-creme focus:bg-creme focus:outline-none";
  const CLASSES_IMG_ITEM = "size-10 shrink-0 rounded-lg object-cover";
  const CLASSES_NOME_ITEM = "truncate text-sm text-ink";
  const CLASSES_VAZIO = "px-4 py-2 text-sm text-muted";
  const LIMIAR_MINIMO = 60; 

  function normalizar(texto) {
    return texto
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .trim();
  }

 
  function distanciaLevenshtein(a, b) {
    const linhas = a.length + 1;
    const colunas = b.length + 1;
    const matriz = Array.from({ length: linhas }, () => new Array(colunas).fill(0));

    for (let i = 0; i < linhas; i++) matriz[i][0] = i;
    for (let j = 0; j < colunas; j++) matriz[0][j] = j;

    for (let i = 1; i < linhas; i++) {
      for (let j = 1; j < colunas; j++) {
        const custo = a[i - 1] === b[j - 1] ? 0 : 1;
        matriz[i][j] = Math.min(
          matriz[i - 1][j] + 1,
          matriz[i][j - 1] + 1,
          matriz[i - 1][j - 1] + custo
        );
      }
    }
    return matriz[linhas - 1][colunas - 1];
  }


  function calcularPontuacao(nomeProduto, termoBuscado) {
    const nome = normalizar(nomeProduto);
    const termo = normalizar(termoBuscado);

    if (!termo) return 0;

    if (nome.startsWith(termo)) return 1000 - nome.length;
    if (nome.includes(termo)) return 500 - nome.length;

    const palavras = nome.split(/\s+/).filter((p) => p.length >= 3);
    let melhorSimilaridade = 0;

    palavras.forEach((palavra) => {
      const distancia = distanciaLevenshtein(termo, palavra);
      const tamanhoMaior = Math.max(termo.length, palavra.length);
      const similaridade = 1 - distancia / tamanhoMaior;
      if (similaridade > melhorSimilaridade) melhorSimilaridade = similaridade;
    });

    return melhorSimilaridade * 100;
  }

  function buscarMaisParecidos(termo) {
    return cards
      .map((card) => ({
        card,
        pontuacao: calcularPontuacao(card.dataset.nome || "", termo),
      }))
      .filter((resultado) => resultado.pontuacao >= LIMIAR_MINIMO)
      .sort((a, b) => b.pontuacao - a.pontuacao)
      .slice(0, MAX_RESULTADOS);
  }

  function fecharDropdown() {
    dropdown.classList.add("hidden");
    dropdown.innerHTML = "";
    input.setAttribute("aria-expanded", "false");
  }

  function mostrarDropdown(resultados) {
    dropdown.innerHTML = "";

    if (resultados.length === 0) {
      const item = document.createElement("li");
      item.className = CLASSES_VAZIO;
      item.textContent = "Nenhum alimento encontrado com esse nome.";
      dropdown.appendChild(item);
    } else {
      resultados.forEach((resultado) => {
        const { card } = resultado;
        const nome = card.dataset.nome || "";
        const imagem = card.dataset.imagem || "";

        const item = document.createElement("li");
        item.className = CLASSES_ITEM;
        item.setAttribute("role", "option");
        item.tabIndex = 0;

        item.innerHTML = `
          <img src="${imagem}" alt="" class="${CLASSES_IMG_ITEM}">
          <span class="${CLASSES_NOME_ITEM}">${nome}</span>
        `;

        const escolher = () => {
          input.value = nome;
          fecharDropdown();
          card.scrollIntoView({ behavior: "smooth", block: "center", inline: "center" });
          card.classList.add(...CLASSES_DESTAQUE);
          setTimeout(() => card.classList.remove(...CLASSES_DESTAQUE), 1500);
        };

        item.addEventListener("click", escolher);
        item.addEventListener("keydown", (evento) => {
          if (evento.key === "Enter" || evento.key === " ") {
            evento.preventDefault();
            escolher();
          }
        });

        dropdown.appendChild(item);
      });
    }

    dropdown.classList.remove("hidden");
    input.setAttribute("aria-expanded", "true");
    if (backdrop) backdrop.classList.add("ativo");
  }

  function atualizarBusca() {
    const termo = input.value.trim();

    if (!termo) {
      fecharDropdown();
      return;
    }

    mostrarDropdown(buscarMaisParecidos(termo));
  }

  input.addEventListener("input", atualizarBusca);

  input.addEventListener("focus", () => {
    if (input.value.trim()) atualizarBusca();
  });

  form.addEventListener("submit", (evento) => {
    evento.preventDefault();
    atualizarBusca();
  });

  document.addEventListener("click", (evento) => {
    if (!form.contains(evento.target) && !dropdown.contains(evento.target)) {
      fecharDropdown();
    }
  });

  input.addEventListener("keydown", (evento) => {
    if (evento.key === "Escape") fecharDropdown();
  });
})();