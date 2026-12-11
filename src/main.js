const app = document.querySelector("#app");

app.innerHTML = `
  <main style="max-width: 720px; margin: 2rem auto; font-family: system-ui, sans-serif; padding: 0 1rem;">
    <h1>Mesa Solidária</h1>
    <p id="status-api" style="color: #555;">Verificando conexão com a API...</p>

    <section style="margin-top: 2rem; padding: 1.25rem; border: 1px solid #ddd; border-radius: 8px;">
      <h2 style="margin-top: 0;">Cadastrar Doador</h2>
      <form id="form-doador" style="display: grid; gap: 0.75rem;">
        <div>
          <label for="nome" style="display: block; font-weight: 600;">Nome *</label>
          <input id="nome" name="nome" type="text" required placeholder="Ex: Maria Oliveira" style="width: 100%; padding: 0.5rem; box-sizing: border-box;" />
        </div>
        <div>
          <label for="email" style="display: block; font-weight: 600;">E-mail</label>
          <input id="email" name="email" type="email" placeholder="maria@email.com" style="width: 100%; padding: 0.5rem; box-sizing: border-box;" />
        </div>
        <div>
          <label for="telefone" style="display: block; font-weight: 600;">Telefone</label>
          <input id="telefone" name="telefone" type="text" placeholder="(14) 99999-9999" style="width: 100%; padding: 0.5rem; box-sizing: border-box;" />
        </div>
        <button type="submit" style="padding: 0.6rem 1rem; background: #16a34a; color: #fff; border: none; border-radius: 6px; cursor: pointer; font-weight: 600;">
          Salvar Doador
        </button>
      </form>
      <p id="mensagem-form" style="margin-bottom: 0; font-weight: 500;"></p>
    </section>

    <section style="margin-top: 2rem;">
      <h2>Doadores Cadastrados</h2>
      <div id="lista-doadores">Carregando...</div>
    </section>
  </main>
`;

const statusEl = document.querySelector("#status-api");
const form = document.querySelector("#form-doador");
const msgEl = document.querySelector("#mensagem-form");
const listaEl = document.querySelector("#lista-doadores");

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
      listaEl.innerHTML = "<p>Nenhum doador cadastrado ainda.</p>";
      return;
    }

    listaEl.innerHTML = `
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
    listaEl.innerHTML = "<p style='color: #dc2626;'>Erro ao carregar doadores.</p>";
  }
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  msgEl.textContent = "";

  const payload = {
    nome: form.nome.value.trim(),
    email: form.email.value.trim() || null,
    telefone: form.telefone.value.trim() || null,
  };

  try {
    const res = await fetch("/api/doadores", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await res.json();

    if (!res.ok) {
      msgEl.textContent = data.erro || "Erro ao cadastrar.";
      msgEl.style.color = "#dc2626";
      return;
    }

    msgEl.textContent = `Doador "${data.nome}" cadastrado com sucesso!`;
    msgEl.style.color = "#16a34a";
    form.reset();
    carregarDoadores();
  } catch {
    msgEl.textContent = "Falha de comunicação com a API.";
    msgEl.style.color = "#dc2626";
  }
});

verificarApi();
carregarDoadores();