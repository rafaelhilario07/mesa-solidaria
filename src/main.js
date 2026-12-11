const app = document.querySelector("#app");
const hoje = new Date().toISOString().split("T")[0];

app.innerHTML = `
  <main style="max-width: 820px; margin: 2rem auto; font-family: system-ui, sans-serif; padding: 0 1rem;">
    <h1>Mesa Solidária</h1>
    <p id="status-api" style="color: #555;">Verificando conexão com a API...</p>

    <div style="display: grid; gap: 2rem; margin-top: 1.5rem;">
      <!-- CADASTRO DE DOADOR -->
      <section style="padding: 1.25rem; border: 1px solid #ddd; border-radius: 8px;">
        <h2 style="margin-top: 0;">Cadastrar Doador</h2>
        <form id="form-doador" style="display: grid; gap: 0.75rem;">
          <div>
            <label for="nome" style="display: block; font-weight: 600;">Nome *</label>
            <input id="nome" name="nome" type="text" required placeholder="Ex: Maria Oliveira" style="width: 100%; padding: 0.5rem; box-sizing: border-box;" />
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
            <div>
              <label for="email" style="display: block; font-weight: 600;">E-mail</label>
              <input id="email" name="email" type="email" placeholder="maria@email.com" style="width: 100%; padding: 0.5rem; box-sizing: border-box;" />
            </div>
            <div>
              <label for="telefone" style="display: block; font-weight: 600;">Telefone</label>
              <input id="telefone" name="telefone" type="text" placeholder="(14) 99999-9999" style="width: 100%; padding: 0.5rem; box-sizing: border-box;" />
            </div>
          </div>
          <button type="submit" style="padding: 0.6rem 1rem; background: #16a34a; color: #fff; border: none; border-radius: 6px; cursor: pointer; font-weight: 600;">
            Salvar Doador
          </button>
        </form>
        <p id="mensagem-doador" style="margin-bottom: 0; font-weight: 500;"></p>
      </section>

      <!-- REGISTRO DE DOAÇÃO -->
      <section style="padding: 1.25rem; border: 1px solid #ddd; border-radius: 8px;">
        <h2 style="margin-top: 0;">Registrar Doação</h2>
        <form id="form-doacao" style="display: grid; gap: 0.75rem;">
          <div style="display: grid; grid-template-columns: 2fr 1fr; gap: 0.75rem;">
            <div>
              <label for="select-doador" style="display: block; font-weight: 600;">Doador *</label>
              <select id="select-doador" required style="width: 100%; padding: 0.5rem; box-sizing: border-box;">
                <option value="">Carregando doadores...</option>
              </select>
            </div>
            <div>
              <label for="data-doacao" style="display: block; font-weight: 600;">Data *</label>
              <input id="data-doacao" type="date" value="${hoje}" required style="width: 100%; padding: 0.5rem; box-sizing: border-box;" />
            </div>
          </div>

          <div>
            <label for="observacao" style="display: block; font-weight: 600;">Observação</label>
            <input id="observacao" type="text" placeholder="Ex: Entrega na recepção" style="width: 100%; padding: 0.5rem; box-sizing: border-box;" />
          </div>

          <div>
            <label style="display: block; font-weight: 600; margin-bottom: 0.4rem;">Itens Doados *</label>
            <div id="container-itens" style="display: grid; gap: 0.5rem;"></div>
            <button type="button" id="btn-add-item" style="margin-top: 0.5rem; padding: 0.4rem 0.75rem; background: #e5e7eb; border: 1px solid #ccc; border-radius: 6px; cursor: pointer;">
              + Adicionar outro item
            </button>
          </div>

          <button type="submit" style="padding: 0.6rem 1rem; background: #2563eb; color: #fff; border: none; border-radius: 6px; cursor: pointer; font-weight: 600;">
            Registrar Doação
          </button>
        </form>
        <p id="mensagem-doacao" style="margin-bottom: 0; font-weight: 500;"></p>
      </section>
    </div>

    <!-- LISTAGEM DE DOAÇÕES -->
    <section style="margin-top: 2rem;">
      <h2>Doações Registradas</h2>
      <div id="lista-doacoes">Carregando...</div>
    </section>

    <!-- LISTAGEM DE DOADORES -->
    <section style="margin-top: 2rem;">
      <h2>Doadores Cadastrados</h2>
      <div id="lista-doadores">Carregando...</div>
    </section>
  </main>
`;

const statusEl = document.querySelector("#status-api");
const formDoador = document.querySelector("#form-doador");
const msgDoador = document.querySelector("#mensagem-doador");
const listaDoadoresEl = document.querySelector("#lista-doadores");

const formDoacao = document.querySelector("#form-doacao");
const selectDoador = document.querySelector("#select-doador");
const containerItens = document.querySelector("#container-itens");
const btnAddItem = document.querySelector("#btn-add-item");
const msgDoacao = document.querySelector("#mensagem-doacao");
const listaDoacoesEl = document.querySelector("#lista-doacoes");

let itensDisponiveis = [];

async function verificarApi() {
  try {
    const res = await fetch("/api/health");
    const data = await res.json();
    statusEl.textContent = `Status da API: ${data.status} (${data.dataHora})`;
  } catch {
    statusEl.textContent = "Status da API: offline";
    statusEl.style.color = "#dc2626";
  }
}

async function carregarDoadores() {
  try {
    const res = await fetch("/api/doadores");
    const doadores = await res.json();

    if (!doadores.length) {
      selectDoador.innerHTML = '<option value="">Cadastre um doador primeiro</option>';
      listaDoadoresEl.innerHTML = "<p>Nenhum doador cadastrado ainda.</p>";
      return;
    }

    selectDoador.innerHTML =
      '<option value="">Selecione um doador...</option>' +
      doadores.map((d) => `<option value="${d.id_doador}">${d.nome}</option>`).join("");

    listaDoadoresEl.innerHTML = `
      <table style="width: 100%; border-collapse: collapse;">
        <thead>
          <tr style="text-align: left; border-bottom: 2px solid #ddd;">
            <th style="padding: 0.5rem;">Nome</th>
            <th style="padding: 0.5rem;">E-mail</th>
            <th style="padding: 0.5rem;">Telefone</th>
          </tr>
        </thead>
        <tbody>
          ${doadores
            .map(
              (d) => `
            <tr style="border-bottom: 1px solid #eee;">
              <td style="padding: 0.5rem;">${d.nome}</td>
              <td style="padding: 0.5rem;">${d.email || "—"}</td>
              <td style="padding: 0.5rem;">${d.telefone || "—"}</td>
            </tr>
          `
            )
            .join("")}
        </tbody>
      </table>
    `;
  } catch {
    listaDoadoresEl.innerHTML = "<p style='color: #dc2626;'>Erro ao carregar doadores.</p>";
  }
}

function adicionarLinhaItem() {
  const row = document.createElement("div");
  row.className = "item-row";
  row.style.cssText = "display: grid; grid-template-columns: 2fr 1fr auto; gap: 0.5rem; align-items: center;";

  const options = itensDisponiveis
    .map((i) => `<option value="${i.id_item}">${i.nome} (${i.unidade})</option>`)
    .join("");

  row.innerHTML = `
    <select class="item-select" required style="padding: 0.5rem;">
      <option value="">Selecione o item...</option>
      ${options}
    </select>
    <input class="item-qtd" type="number" min="1" value="1" required style="padding: 0.5rem;" />
    <button type="button" class="btn-remover" style="padding: 0.45rem 0.7rem; background: #fee2e2; color: #b91c1c; border: 1px solid #fca5a5; border-radius: 6px; cursor: pointer;">
      X
    </button>
  `;

  row.querySelector(".btn-remover").addEventListener("click", () => {
    if (containerItens.querySelectorAll(".item-row").length > 1) {
      row.remove();
    }
  });

  containerItens.appendChild(row);
}

async function carregarItens() {
  try {
    const res = await fetch("/api/itens");
    itensDisponiveis = await res.json();
    containerItens.innerHTML = "";
    adicionarLinhaItem();
  } catch {
    containerItens.innerHTML = "<p style='color: #dc2626;'>Erro ao carregar itens.</p>";
  }
}

async function carregarDoacoes() {
  try {
    const res = await fetch("/api/doacoes");
    const doacoes = await res.json();

    if (!doacoes.length) {
      listaDoacoesEl.innerHTML = "<p>Nenhuma doação registrada ainda.</p>";
      return;
    }

    listaDoacoesEl.innerHTML = doacoes
      .map((d) => {
        const dataFormatada = new Date(d.data_doacao).toLocaleDateString("pt-BR", { timeZone: "UTC" });
        const itensHtml = d.itens
          .map((i) => `<li>${i.quantidade} ${i.unidade} de <strong>${i.nome}</strong></li>`)
          .join("");

        return `
          <div style="padding: 1rem; border: 1px solid #e5e7eb; border-radius: 8px; margin-bottom: 0.75rem;">
            <div style="display: flex; justify-content: space-between; font-weight: 600;">
              <span>Doador: ${d.doador_nome}</span>
              <span>${dataFormatada}</span>
            </div>
            ${d.observacao ? `<p style="margin: 0.25rem 0; color: #555; font-size: 0.9rem;">Obs: ${d.observacao}</p>` : ""}
            <ul style="margin: 0.5rem 0 0 1.25rem; padding: 0;">
              ${itensHtml}
            </ul>
          </div>
        `;
      })
      .join("");
  } catch {
    listaDoacoesEl.innerHTML = "<p style='color: #dc2626;'>Erro ao carregar doações.</p>";
  }
}

formDoador.addEventListener("submit", async (e) => {
  e.preventDefault();
  msgDoador.textContent = "";

  const payload = {
    nome: formDoador.nome.value.trim(),
    email: formDoador.email.value.trim() || null,
    telefone: formDoador.telefone.value.trim() || null,
  };

  try {
    const res = await fetch("/api/doadores", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await res.json();

    if (!res.ok) {
      msgDoador.textContent = data.erro || "Erro ao cadastrar.";
      msgDoador.style.color = "#dc2626";
      return;
    }

    msgDoador.textContent = `Doador "${data.nome}" cadastrado com sucesso!`;
    msgDoador.style.color = "#16a34a";
    formDoador.reset();
    carregarDoadores();
  } catch {
    msgDoador.textContent = "Falha de comunicação com a API.";
    msgDoador.style.color = "#dc2626";
  }
});

btnAddItem.addEventListener("click", adicionarLinhaItem);

formDoacao.addEventListener("submit", async (e) => {
  e.preventDefault();
  msgDoacao.textContent = "";

  const rows = containerItens.querySelectorAll(".item-row");
  const itens = Array.from(rows).map((row) => ({
    id_item: Number(row.querySelector(".item-select").value),
    quantidade: Number(row.querySelector(".item-qtd").value),
  }));

  const payload = {
    id_doador: Number(selectDoador.value),
    data_doacao: document.querySelector("#data-doacao").value,
    observacao: document.querySelector("#observacao").value.trim() || null,
    itens,
  };

  try {
    const res = await fetch("/api/doacoes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await res.json();

    if (!res.ok) {
      msgDoacao.textContent = data.erro || "Erro ao registrar doação.";
      msgDoacao.style.color = "#dc2626";
      return;
    }

    msgDoacao.textContent = "Doação registrada com sucesso!";
    msgDoacao.style.color = "#16a34a";
    formDoacao.reset();
    document.querySelector("#data-doacao").value = hoje;
    containerItens.innerHTML = "";
    adicionarLinhaItem();
    carregarDoacoes();
  } catch {
    msgDoacao.textContent = "Falha de comunicação com a API.";
    msgDoacao.style.color = "#dc2626";
  }
});

verificarApi();
carregarDoadores();
carregarItens();
carregarDoacoes();