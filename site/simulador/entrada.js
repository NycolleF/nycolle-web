/* Quem digitou o nome na página inicial já chega com ele preenchido */
(() => {
  const nome = new URLSearchParams(location.search).get('nome'), campo = document.getElementById('f-nome');
  if (nome && campo) { campo.value = nome.slice(0, 40); campo.dispatchEvent(new Event('input', { bubbles: true })); }
})();
