// Case completo: vem criptografado nesta mesma página e só abre com a senha
const ITERACOES = 600000;
const caixa = document.querySelector(".tela .rolo");
const bytes = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

function abrirCase(html) {
  caixa.innerHTML = html;
  caixa.scrollTop = 0;
  history.replaceState(null, "", location.pathname);
  desenharBarra();
}

async function decifrar(senha, { sal, iv, dados }) {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(senha), "PBKDF2", false, ["deriveKey"]);
  const chave = await crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt: bytes(sal), iterations: ITERACOES },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["decrypt"],
  );
  const claro = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes(iv) }, chave, bytes(dados));
  return new TextDecoder().decode(claro);
}

const cofre = JSON.parse(document.getElementById("cofre").textContent);
const aviso = caixa.querySelector('[role="status"]');
caixa.querySelector("form").addEventListener("submit", async (e) => {
  e.preventDefault();
  aviso.textContent = "Abrindo…";
  try {
    abrirCase(await decifrar(e.target.senha.value.trim(), cofre));
  } catch {
    aviso.textContent = "Senha incorreta. Confira e tente de novo.";
  }
});
