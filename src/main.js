const app = document.querySelector("#app");
app.innerHTML = `
  <h1>Mesa Solidária</h1>
  <p id="status">Verificando API...</p>
`;

fetch("/api/health")
  .then((res) => res.json())
  .then((dados) => {
    document.querySelector("#status").textContent =
      `Status da API: ${dados.status} (${dados.dataHora})`;
  })
  .catch(() => {
    document.querySelector("#status").textContent = "Status da API: fora do ar";
  });