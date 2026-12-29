// Convierte un dato en texto apto para insertar dentro de HTML.
const REEMPLAZOS = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

export function textoSeguro(valor) {
  return String(valor ?? "").replace(/[&<>"']/g, (c) => REEMPLAZOS[c]);
}
