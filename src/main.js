const app = document.querySelector("#app");
const hoje = new Date().toISOString().split("T")[0];

let itensDisponiveis = [];
let doadoresCache = [];
let doacoesCache = [];
let doadorEditandoId = null;
let doacaoEditandoId = null;

function getToken() {
  return localStorage.getItem("mesa_token");
}

function getUsuario() {
  try {
    return JSON.parse(localStorage.getItem("mesa_usuario"));
  } catch {
    return null;
  }
}

function sair() {
  localStorage.removeItem("mesa_token");
  localStorage.removeItem("mesa_usuario");
  renderizarLogin();
}

async function apiFetch(url, options = {}) {
  const token = getToken();
  const headers = {
    ...(options.headers || {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const res = await fetch(url, { ...options, headers });

  if (res.status === 401 && url !== "/api/login") {
    sair();
    throw new Error("Sessão expirada");
  }

  return res;
}

function renderizarLogin(mensagemErro = "") {
  app.innerHTML = `
    <main style="max-width: 420px; margin: 4rem auto; font-family: system-ui, sans-serif; padding: 1.5rem; border: 1px solid #ddd; border-radius: 8px;">
      <h1 style="margin-top: 0;">Mesa Solidária</h1>
      <p style="color: #555; margin-bottom: 1.5rem;">Faça login para acessar o sistema.</p>

      <form id="form-login" style="display: grid; gap: 0.75rem;">
        <div>
          <label for="login-email" style="display: block; font-weight: 600;">E-mail</label>
          <input id="login-email" type="email" value="voluntario@mesa.org" required style="width: 100%; padding: 0.5rem; box-sizing: border-box;" />
        </div>
        <div>
          <label for="login-senha" style="display: block; font-weight: 600;">Senha</label>
          <input id="login-senha" type="password" value="mesa123" required style="width: 100%; padding: 0.5rem; box-sizing: border-box;" />
        </div>
        <button type="submit" style="padding: 0.65rem 1rem; background: #16a34a; color: #fff; border: none; border-radius: 6px; cursor: pointer; font-weight: 600;">
          Entrar
        </button>
      </form>

      <p id="erro-login" style="color: #dc2626; font-weight: 500; margin-bottom: 0;">${mensagemErro}</p>
      <p style="margin-top: 1.25rem; font-size: 0.85rem; color: #666; background: #f9fafb; padding: 0.6rem; border-radius: 6px;">
        <strong>Demo:</strong> voluntario@mesa.org / mesa123
      </p>
    </main>
  `;

  document.querySelector("#form-login").addEventListener("submit", async (e) => {
    e.preventDefault();
    const erroEl = document.querySelector("#erro-login");
    erroEl.textContent = "";

    const email = document.querySelector("#login-email").value.trim();
    const senha = document.querySelector("#login-senha").value;

    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, senha }),
      });

      const data = await res.json();

      if (!res.ok) {
        erroEl.textContent = data.erro || "Erro ao entrar.";
        return;
      }

      localStorage.setItem("mesa_token", data.token);
      localStorage.setItem("mesa_usuario", JSON.stringify(data.usuario));
      renderizarSistema();
    } catch {
      erroEl.textContent = "Falha de comunicação com a API.";
    }
  });
}

function renderizarSistema() {
  const usuario = getUsuario();

  app.innerHTML = `
    <main style="max-width: 820px; margin: 2rem auto; font-family: system-ui, sans-serif; padding: 0 1rem;">
      <header style="display: flex; justify-content: space-between; align-items: center; gap: 1rem; border-bottom: 1px solid #eee; padding-bottom: 1rem;">
        <div>
          <h1 style="margin: 0;">Mesa Solidária</h1>
          <p id="status-api" style="margin: 0.25rem 0 0; color: #555; font-size: 0.9rem;">Verificando conexão com a API...</p>
        </div>
        <div style="text-align: right;">
          <span style="display: block; font-size: 0.9rem; color: #374151; margin-bottom: 0.35rem;">
            Olá, <strong>${usuario?.nome || "Voluntário"}</strong>
          </span>
          <button type="button" id="btn-sair" style="padding: 0.4rem 0.85rem; background: #ef4444; color: #fff; border: none; border-radius: 6px; cursor: pointer; font-weight: 600;">
            Sair
          </button>
        </div>
      </header>

      <div style="display: grid; gap: 2rem; margin-top: 1.5rem;">
        <!-- CADASTRO / EDIÇÃO DE DOADOR -->
        <section style="padding: 1.25rem; border: 1px solid #ddd; border-radius: 8px;">
          <h2 id="titulo-form-doador" style="margin-top: 0;">Cadastrar Doador</h2>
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
            <div style="display: flex; gap: 0.5rem;">
              <button type="submit" id="btn-salvar-doador" style="flex: 1; padding: 0.6rem 1rem; background: #16a34a; color: #fff; border: none; border-radius: 6px; cursor: pointer; font-weight: 600;">
                Salvar Doador
              </button>
              <button type="button" id="btn-cancelar-doador" style="display: none; padding: 0.6rem 1rem; background: #6b7280; color: #fff; border: none; border-radius: 6px; cursor: pointer;">
                Cancelar
              </button>
            </div>
          </form>
          <p id="mensagem-doador" style="margin-bottom: 0; font-weight: 500;"></p>
        </section>

        <!-- REGISTRO / EDIÇÃO DE DOAÇÃO -->
        <section style="padding: 1.25rem; border: 1px solid #ddd; border-radius: 8px;">
          <h2 id="titulo-form-doacao" style="margin-top: 0;">Registrar Doação</h2>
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

            <div style="display: flex; gap: 0.5rem;">
              <button type="submit" id="btn-salvar-doacao" style="flex: 1; padding: 0.6rem 1rem; background: #2563eb; color: #fff; border: none; border-radius: 6px; cursor: pointer; font-weight: 600;">
                Registrar Doação
              </button>
              <button type="button" id="btn-cancelar-doacao" style="display: none; padding: 0.6rem 1rem; background: #6b7280; color: #fff; border: none; border-radius: 6px; cursor: pointer;">
                Cancelar
              </button>
            </div>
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

  document.querySelector("#btn-sair").addEventListener("click", sair);

  const statusEl = document.querySelector("#status-api");
  const formDoador = document.querySelector("#form-doador");
  const tituloFormDoador = document.querySelector("#titulo-form-doador");
  const btnSalvarDoador = document.querySelector("#btn-salvar-doador");
  const btnCancelarDoador = document.querySelector("#btn-cancelar-doador");
  const msgDoador = document.querySelector("#mensagem-doador");
  const listaDoadoresEl = document.querySelector("#lista-doadores");

  const formDoacao = document.querySelector("#form-doacao");
  const tituloFormDoacao = document.querySelector("#titulo-form-doacao");
  const btnSalvarDoacao = document.querySelector("#btn-salvar-doacao");
  const btnCancelarDoacao = document.querySelector("#btn-cancelar-doacao");
  const selectDoador = document.querySelector("#select-doador");
  const containerItens = document.querySelector("#container-itens");
  const btnAddItem = document.querySelector("#btn-add-item");
  const msgDoacao = document.querySelector("#mensagem-doacao");
  const listaDoacoesEl = document.querySelector("#lista-doacoes");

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

  function resetarEdicaoDoador() {
    doadorEditandoId = null;
    formDoador.reset();
    tituloFormDoador.textContent = "Cadastrar Doador";
    btnSalvarDoador.textContent = "Salvar Doador";
    btnCancelarDoador.style.display = "none";
  }

  function resetarEdicaoDoacao() {
    doacaoEditandoId = null;
    formDoacao.reset();
    document.querySelector("#data-doacao").value = hoje;
    containerItens.innerHTML = "";
    adicionarLinhaItem();
    tituloFormDoacao.textContent = "Registrar Doação";
    btnSalvarDoacao.textContent = "Registrar Doação";
    btnCancelarDoacao.style.display = "none";
  }

  async function carregarDoadores() {
    try {
      const res = await apiFetch("/api/doadores");
      doadoresCache = await res.json();

      if (!doadoresCache.length) {
        selectDoador.innerHTML = '<option value="">Cadastre um doador primeiro</option>';
        listaDoadoresEl.innerHTML = "<p>Nenhum doador cadastrado ainda.</p>";
        return;
      }

      selectDoador.innerHTML =
        '<option value="">Selecione um doador...</option>' +
        doadoresCache.map((d) => `<option value="${d.id_doador}">${d.nome}</option>`).join("");

      listaDoadoresEl.innerHTML = `
        <table style="width: 100%; border-collapse: collapse;">
          <thead>
            <tr style="text-align: left; border-bottom: 2px solid #ddd;">
              <th style="padding: 0.5rem;">Nome</th>
              <th style="padding: 0.5rem;">E-mail</th>
              <th style="padding: 0.5rem;">Telefone</th>
              <th style="padding: 0.5rem; text-align: right;">Ações</th>
            </tr>
          </thead>
          <tbody>
            ${doadoresCache
              .map(
                (d) => `
              <tr style="border-bottom: 1px solid #eee;">
                <td style="padding: 0.5rem;">${d.nome}</td>
                <td style="padding: 0.5rem;">${d.email || "—"}</td>
                <td style="padding: 0.5rem;">${d.telefone || "—"}</td>
                <td style="padding: 0.5rem; text-align: right; white-space: nowrap;">
                  <button type="button" class="btn-editar-doador" data-id="${d.id_doador}" style="padding: 0.25rem 0.5rem; margin-right: 0.25rem; cursor: pointer;">Editar</button>
                  <button type="button" class="btn-excluir-doador" data-id="${d.id_doador}" style="padding: 0.25rem 0.5rem; background: #fee2e2; color: #b91c1c; border: 1px solid #fca5a5; border-radius: 4px; cursor: pointer;">Excluir</button>
                </td>
              </tr>
            `
              )
              .join("")}
          </tbody>
        </table>
      `;

      listaDoadoresEl.querySelectorAll(".btn-editar-doador").forEach((btn) => {
        btn.addEventListener("click", () => {
          const doador = doadoresCache.find((d) => d.id_doador === Number(btn.dataset.id));
          if (!doador) return;
          doadorEditandoId = doador.id_doador;
          formDoador.nome.value = doador.nome;
          formDoador.email.value = doador.email || "";
          formDoador.telefone.value = doador.telefone || "";
          tituloFormDoador.textContent = "Editar Doador";
          btnSalvarDoador.textContent = "Atualizar Doador";
          btnCancelarDoador.style.display = "inline-block";
          msgDoador.textContent = "";
          formDoador.scrollIntoView({ behavior: "smooth" });
        });
      });

      listaDoadoresEl.querySelectorAll(".btn-excluir-doador").forEach((btn) => {
        btn.addEventListener("click", async () => {
          if (!confirm("Deseja realmente excluir este doador?")) return;
          const res = await apiFetch(`/api/doadores/${btn.dataset.id}`, { method: "DELETE" });
          const data = await res.json();
          if (!res.ok) {
            alert(data.erro || "Erro ao excluir doador.");
            return;
          }
          carregarDoadores();
        });
      });
    } catch {
      listaDoadoresEl.innerHTML = "<p style='color: #dc2626;'>Erro ao carregar doadores.</p>";
    }
  }

  function adicionarLinhaItem(itemSelecionado = null) {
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
      <input class="item-qtd" type="number" min="1" value="${itemSelecionado ? itemSelecionado.quantidade : 1}" required style="padding: 0.5rem;" />
      <button type="button" class="btn-remover" style="padding: 0.45rem 0.7rem; background: #fee2e2; color: #b91c1c; border: 1px solid #fca5a5; border-radius: 6px; cursor: pointer;">
        X
      </button>
    `;

    if (itemSelecionado) {
      row.querySelector(".item-select").value = String(itemSelecionado.id_item);
    }

    row.querySelector(".btn-remover").addEventListener("click", () => {
      if (containerItens.querySelectorAll(".item-row").length > 1) {
        row.remove();
      }
    });

    containerItens.appendChild(row);
  }

  async function carregarItens() {
    try {
      const res = await apiFetch("/api/itens");
      itensDisponiveis = await res.json();
      containerItens.innerHTML = "";
      adicionarLinhaItem();
    } catch {
      containerItens.innerHTML = "<p style='color: #dc2626;'>Erro ao carregar itens.</p>";
    }
  }

  async function carregarDoacoes() {
    try {
      const res = await apiFetch("/api/doacoes");
      doacoesCache = await res.json();

      if (!doacoesCache.length) {
        listaDoacoesEl.innerHTML = "<p>Nenhuma doação registrada ainda.</p>";
        return;
      }

      listaDoacoesEl.innerHTML = doacoesCache
        .map((d) => {
          const dataFormatada = new Date(d.data_doacao).toLocaleDateString("pt-BR", { timeZone: "UTC" });
          const itensHtml = d.itens
            .map((i) => `<li>${i.quantidade} ${i.unidade} de <strong>${i.nome}</strong></li>`)
            .join("");

          return `
            <div style="padding: 1rem; border: 1px solid #e5e7eb; border-radius: 8px; margin-bottom: 0.75rem;">
              <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.5rem;">
                <strong>Doador: ${d.doador_nome} — ${dataFormatada}</strong>
                <div style="white-space: nowrap;">
                  <button type="button" class="btn-editar-doacao" data-id="${d.id_doacao}" style="padding: 0.25rem 0.5rem; margin-right: 0.25rem; cursor: pointer;">Editar</button>
                  <button type="button" class="btn-excluir-doacao" data-id="${d.id_doacao}" style="padding: 0.25rem 0.5rem; background: #fee2e2; color: #b91c1c; border: 1px solid #fca5a5; border-radius: 4px; cursor: pointer;">Excluir</button>
                </div>
              </div>
              ${d.observacao ? `<p style="margin: 0.25rem 0; color: #555; font-size: 0.9rem;">Obs: ${d.observacao}</p>` : ""}
              <ul style="margin: 0.5rem 0 0 1.25rem; padding: 0;">
                ${itensHtml}
              </ul>
            </div>
          `;
        })
        .join("");

      listaDoacoesEl.querySelectorAll(".btn-editar-doacao").forEach((btn) => {
        btn.addEventListener("click", () => {
          const doacao = doacoesCache.find((d) => d.id_doacao === Number(btn.dataset.id));
          if (!doacao) return;
          doacaoEditandoId = doacao.id_doacao;
          selectDoador.value = String(doacao.id_doador);
          document.querySelector("#data-doacao").value = doacao.data_doacao.split("T")[0];
          document.querySelector("#observacao").value = doacao.observacao || "";

          containerItens.innerHTML = "";
          doacao.itens.forEach((item) => adicionarLinhaItem(item));

          tituloFormDoacao.textContent = "Editar Doação";
          btnSalvarDoacao.textContent = "Atualizar Doação";
          btnCancelarDoacao.style.display = "inline-block";
          msgDoacao.textContent = "";
          formDoacao.scrollIntoView({ behavior: "smooth" });
        });
      });

      listaDoacoesEl.querySelectorAll(".btn-excluir-doacao").forEach((btn) => {
        btn.addEventListener("click", async () => {
          if (!confirm("Deseja realmente excluir esta doação?")) return;
          const res = await apiFetch(`/api/doacoes/${btn.dataset.id}`, { method: "DELETE" });
          const data = await res.json();
          if (!res.ok) {
            alert(data.erro || "Erro ao excluir doação.");
            return;
          }
          carregarDoacoes();
        });
      });
    } catch {
      listaDoacoesEl.innerHTML = "<p style='color: #dc2626;'>Erro ao carregar doações.</p>";
    }
  }

  btnCancelarDoador.addEventListener("click", resetarEdicaoDoador);
  btnCancelarDoacao.addEventListener("click", resetarEdicaoDoacao);

  formDoador.addEventListener("submit", async (e) => {
    e.preventDefault();
    msgDoador.textContent = "";

    const payload = {
      nome: formDoador.nome.value.trim(),
      email: formDoador.email.value.trim() || null,
      telefone: formDoador.telefone.value.trim() || null,
    };

    const url = doadorEditandoId ? `/api/doadores/${doadorEditandoId}` : "/api/doadores";
    const method = doadorEditandoId ? "PUT" : "POST";

    try {
      const res = await apiFetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        msgDoador.textContent = data.erro || "Erro ao salvar.";
        msgDoador.style.color = "#dc2626";
        return;
      }

      msgDoador.textContent = doadorEditandoId
        ? `Doador "${data.nome}" atualizado com sucesso!`
        : `Doador "${data.nome}" cadastrado com sucesso!`;
      msgDoador.style.color = "#16a34a";
      resetarEdicaoDoador();
      carregarDoadores();
      carregarDoacoes();
    } catch {
      msgDoador.textContent = "Falha de comunicação com a API.";
      msgDoador.style.color = "#dc2626";
    }
  });

  btnAddItem.addEventListener("click", () => adicionarLinhaItem());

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

    const url = doacaoEditandoId ? `/api/doacoes/${doacaoEditandoId}` : "/api/doacoes";
    const method = doacaoEditandoId ? "PUT" : "POST";

    try {
      const res = await apiFetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        msgDoacao.textContent = data.erro || "Erro ao salvar doação.";
        msgDoacao.style.color = "#dc2626";
        return;
      }

      msgDoacao.textContent = doacaoEditandoId
        ? "Doação atualizada com sucesso!"
        : "Doação registrada com sucesso!";
      msgDoacao.style.color = "#16a34a";
      resetarEdicaoDoacao();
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
}

if (getToken()) {
  renderizarSistema();
} else {
  renderizarLogin();
}