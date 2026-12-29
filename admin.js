import { firebaseConfig } from "./firebase-config.js";
import { textoSeguro } from "./texto-seguro.js";

import { initializeApp, deleteApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signOut,
  sendPasswordResetEmail,
  setPersistence,
  inMemoryPersistence,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore,
  collection,
  query,
  orderBy,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {
  getStorage,
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js";

function fmtCantidad(num) { return Number.isInteger(num) ? String(num) : num.toFixed(1).replace(".", ","); }

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

// ---------- Elementos ----------
const loginCard = document.getElementById("login-card");
const loginForm = document.getElementById("login-form");
const loginError = document.getElementById("login-error");
const adminShell = document.getElementById("admin-shell");
const btnLogout = document.getElementById("btn-logout");

const resetCard = document.getElementById("reset-card");
const resetForm = document.getElementById("reset-form");
const resetError = document.getElementById("reset-error");
const resetSuccess = document.getElementById("reset-success");
const linkOlvidePassword = document.getElementById("link-olvide-password");
const linkVolverLogin = document.getElementById("link-volver-login");

const registroCard = document.getElementById("registro-card");
const registroForm = document.getElementById("registro-form");
const registroError = document.getElementById("registro-error");
const linkCrearCuenta = document.getElementById("link-crear-cuenta");
const linkVolverLoginRegistro = document.getElementById("link-volver-login-registro");

const formNuevo = document.getElementById("form-nuevo");
const nuevoError = document.getElementById("nuevo-error");
const nPromoCheckbox = document.getElementById("n-promo");
const nPromoFields = document.getElementById("n-promo-fields");

const listaProductos = document.getElementById("lista-productos");
const listaVacia = document.getElementById("lista-vacia");
const elAdminBuscador = document.getElementById("admin-buscador");

const modalEditar = document.getElementById("modal-editar");
const formEditar = document.getElementById("form-editar");
const editarError = document.getElementById("editar-error");
const ePromoCheckbox = document.getElementById("e-promo");
const ePromoFields = document.getElementById("e-promo-fields");
const btnCancelarEditar = document.getElementById("btn-cancelar-editar");

// ---------- Autenticación ----------
loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  loginError.textContent = "";
  const email = document.getElementById("login-email").value.trim();
  const password = document.getElementById("login-password").value;
  try {
    await signInWithEmailAndPassword(auth, email, password);
  } catch (err) {
    loginError.textContent = "No se pudo ingresar. Revisá el email y la contraseña.";
    console.error(err);
  }
});

btnLogout.addEventListener("click", () => signOut(auth));

// ---------- Recuperar contraseña ----------
linkOlvidePassword.addEventListener("click", (e) => {
  e.preventDefault();
  resetError.textContent = "";
  resetSuccess.textContent = "";
  resetForm.reset();
  loginCard.classList.add("hidden");
  resetCard.classList.remove("hidden");
});

linkVolverLogin.addEventListener("click", (e) => {
  e.preventDefault();
  resetCard.classList.add("hidden");
  loginCard.classList.remove("hidden");
});

resetForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  resetError.textContent = "";
  resetSuccess.textContent = "";
  const email = document.getElementById("reset-email").value.trim();
  try {
    await sendPasswordResetEmail(auth, email);
    resetSuccess.textContent =
      "Listo. Revisá tu casilla de email (también la carpeta de spam) y seguí el link para crear una nueva contraseña.";
  } catch (err) {
    console.error(err);
    resetError.textContent =
      "No se pudo enviar el email. Revisá que el email sea el correcto.";
  }
});

// ---------- Crear cuenta ----------
linkCrearCuenta.addEventListener("click", (e) => {
  e.preventDefault();
  registroError.textContent = "";
  registroForm.reset();
  loginCard.classList.add("hidden");
  registroCard.classList.remove("hidden");
});

linkVolverLoginRegistro.addEventListener("click", (e) => {
  e.preventDefault();
  registroCard.classList.add("hidden");
  loginCard.classList.remove("hidden");
});

registroForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  registroError.textContent = "";
  const email = document.getElementById("registro-email").value.trim().toLowerCase();
  const password = document.getElementById("registro-password").value;
  try {
    const refAutorizado = doc(db, "emailsAutorizados", email);
    const snapAutorizado = await getDoc(refAutorizado);
    if (!snapAutorizado.exists()) {
      registroError.textContent =
        "Este email no está autorizado para crear una cuenta. Pedile al administrador que lo agregue.";
      return;
    }
    await createUserWithEmailAndPassword(auth, email, password);
  } catch (err) {
    console.error(err);
    if (err.code === "auth/email-already-in-use") {
      registroError.textContent = "Ya existe una cuenta con ese email. Iniciá sesión normalmente.";
    } else if (err.code === "auth/weak-password") {
      registroError.textContent = "La contraseña debe tener al menos 6 caracteres.";
    } else {
      registroError.textContent = "No se pudo crear la cuenta. Probá de nuevo.";
    }
  }
});

// ---------- Pestañas ----------
const adminTabs = document.querySelectorAll(".admin-tab");
const tabCatalogo = document.getElementById("tab-catalogo");
const tabPedidos = document.getElementById("tab-pedidos");
const tabCupones = document.getElementById("tab-cupones");
const tabCombos = document.getElementById("tab-combos");
const tabEquipo = document.getElementById("tab-equipo");

const tabsPorNombre = { catalogo: tabCatalogo, pedidos: tabPedidos, cupones: tabCupones, combos: tabCombos, equipo: tabEquipo };

adminTabs.forEach((btn) => {
  btn.addEventListener("click", () => {
    adminTabs.forEach((b) => b.classList.remove("admin-tab--active"));
    btn.classList.add("admin-tab--active");
    Object.entries(tabsPorNombre).forEach(([nombre, el]) => {
      if (!el) return;
      el.classList.toggle("hidden", nombre !== btn.dataset.tab);
    });
  });
});

nPromoCheckbox.addEventListener("change", () => {
  nPromoFields.classList.toggle("hidden", !nPromoCheckbox.checked);
});
ePromoCheckbox.addEventListener("change", () => {
  ePromoFields.classList.toggle("hidden", !ePromoCheckbox.checked);
});

// ---------- Formato auxiliar ----------
const fmt = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  minimumFractionDigits: 2,
});

// ---------- Subida de imágenes ----------
async function subirImagen(file, productoId) {
  const extension = file.name.split(".").pop();
  const path = `productos/${productoId}.${extension}`;
  const storageRef = ref(storage, path);
  await uploadBytes(storageRef, file);
  return getDownloadURL(storageRef);
}

// ---------- Alta de producto ----------
formNuevo.addEventListener("submit", async (e) => {
  e.preventDefault();
  nuevoError.textContent = "";
  const nombre = document.getElementById("n-nombre").value.trim();
  const codigo = document.getElementById("n-codigo").value.trim();
  const categoria = document.getElementById("n-categoria").value.trim();
  const precio = parseFloat(document.getElementById("n-precio").value);
  const orden = parseInt(document.getElementById("n-orden").value, 10) || 0;
  const enStock = document.getElementById("n-stock").checked;
  const promo = document.getElementById("n-promo").checked;
  const fraccionable = document.getElementById("n-fraccionable")?.checked || false;
  const destacado = document.getElementById("n-destacado")?.checked || false;
  const minimoCompraRaw = document.getElementById("n-minimo-compra").value;
  const minimoCompra = minimoCompraRaw !== "" ? parseFloat(minimoCompraRaw) : null;
  const preciosVolumen = leerEscalonesVolumen("n-volumen-filas");
  const precioPromo = document.getElementById("n-precio-promo").value
    ? parseFloat(document.getElementById("n-precio-promo").value)
    : null;
  const promoTexto = document.getElementById("n-promo-texto").value.trim();
  const archivo = document.getElementById("n-imagen").files[0];
  try {
    const docRef = await addDoc(collection(db, "productos"), {
      nombre, codigo, categoria, precio, orden, enStock, promo, fraccionable, destacado, minimoCompra,
      preciosVolumen,
      precioPromo: promo ? precioPromo : null,
      promoTexto: promo ? promoTexto : "",
      imagenUrl: "",
    });
    if (archivo) {
      const url = await subirImagen(archivo, docRef.id);
      await updateDoc(doc(db, "productos", docRef.id), { imagenUrl: url });
    }
    formNuevo.reset();
    nPromoFields.classList.add("hidden");
    limpiarEscalonesVolumen("n-volumen-filas");
  } catch (err) {
    console.error(err);
    nuevoError.textContent = "No se pudo agregar el producto. Probá de nuevo.";
  }
});

// ---------- Cache y buscador ----------
let productosCache = [];
let pedidosCache = [];

function normalizarTexto(texto) {
  return (texto || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function actualizarListaCategorias() {
  const datalist = document.getElementById("lista-categorias");
  if (!datalist) return;
  const categorias = [...new Set(productosCache.map((p) => p.categoria).filter(Boolean))];
  categorias.sort((a, b) => a.localeCompare(b, "es"));
  datalist.innerHTML = "";
  for (const cat of categorias) {
    const option = document.createElement("option");
    option.value = cat;
    datalist.appendChild(option);
  }
  actualizarDatalistCategoriasCupon();
}

function aplicarFiltroAdmin() {
  const textoBusqueda = elAdminBuscador ? normalizarTexto(elAdminBuscador.value.trim()) : "";
  const soloSinStock = document.getElementById("filtro-sin-stock")?.checked || false;
  let filtrados = productosCache;
  if (soloSinStock) {
    filtrados = filtrados.filter((p) => p.enStock === false);
  }
  if (textoBusqueda) {
    filtrados = filtrados.filter((p) =>
      normalizarTexto(p.nombre).includes(textoBusqueda) ||
      normalizarTexto(p.codigo).includes(textoBusqueda) ||
      normalizarTexto(p.categoria).includes(textoBusqueda)
    );
  }
  renderLista(filtrados);
}

if (elAdminBuscador) {
  elAdminBuscador.addEventListener("input", aplicarFiltroAdmin);
}

const filtroSinStock = document.getElementById("filtro-sin-stock");
if (filtroSinStock) {
  filtroSinStock.addEventListener("change", aplicarFiltroAdmin);
}

function renderLista(productosARenderizar = productosCache) {
  listaProductos.innerHTML = "";
  listaVacia.classList.toggle("hidden", productosARenderizar.length > 0);

  for (const p of productosARenderizar) {
    const row = document.createElement("div");
    row.className = "admin-product-row";

    const thumb = document.createElement("div");
    thumb.className = "admin-product-row__thumb";
    if (p.imagenUrl) {
      const img = document.createElement("img");
      img.src = p.imagenUrl;
      img.alt = p.nombre;
      thumb.appendChild(img);
    } else {
      thumb.textContent = "Sin foto";
    }
    row.appendChild(thumb);

    const info = document.createElement("div");
    info.className = "admin-product-row__info";

    const name = document.createElement("p");
    name.className = "admin-product-row__name";
    name.textContent = p.codigo ? `[${p.codigo}] ${p.nombre}` : p.nombre;
    info.appendChild(name);

    const meta = document.createElement("p");
    meta.className = "admin-product-row__meta";
    let precioTexto = fmt.format(p.precio || 0);
    if (p.promo && p.precioPromo != null) precioTexto += ` → ${fmt.format(p.precioPromo)}`;
    meta.textContent = `${p.categoria} · ${precioTexto}`;
    info.appendChild(meta);

    const tags = document.createElement("p");
    if (p.destacado) {
      const t = document.createElement("span");
      t.className = "tag tag--destacado";
      t.textContent = "⭐ Destacado";
      tags.appendChild(t);
    }
    if (p.fraccionable) {
      const t = document.createElement("span");
      t.className = "tag tag--promo";
      t.textContent = "½ Media";
      tags.appendChild(t);
    }
    if (p.promo) {
      const t = document.createElement("span");
      t.className = "tag tag--promo";
      t.textContent = "Promo";
      tags.appendChild(t);
    }
    if (p.enStock === false) {
      const t = document.createElement("span");
      t.className = "tag tag--soldout";
      t.textContent = "Sin stock";
      tags.appendChild(t);
    }
    if (tags.children.length > 0) info.appendChild(tags);
    row.appendChild(info);

    const actions = document.createElement("div");
    actions.className = "admin-product-row__actions";

    const btnEditar = document.createElement("button");
    btnEditar.type = "button";
    btnEditar.className = "icon-btn";
    btnEditar.textContent = "Editar";
    btnEditar.addEventListener("click", () => abrirModalEditar(p));
    actions.appendChild(btnEditar);

    const btnEliminar = document.createElement("button");
    btnEliminar.type = "button";
    btnEliminar.className = "icon-btn";
    btnEliminar.textContent = "Eliminar";
    btnEliminar.addEventListener("click", () => eliminarProducto(p));
    actions.appendChild(btnEliminar);

    row.appendChild(actions);
    listaProductos.appendChild(row);
  }
}

// ---------- Edición ----------
let productoEnEdicion = null;

function abrirModalEditar(p) {
  productoEnEdicion = p;
  editarError.textContent = "";
  document.getElementById("e-id").value = p.id;
  document.getElementById("e-nombre").value = p.nombre || "";
  document.getElementById("e-codigo").value = p.codigo || "";
  document.getElementById("e-categoria").value = p.categoria || "";
  document.getElementById("e-precio").value = p.precio || 0;
  document.getElementById("e-orden").value = p.orden || 0;
  document.getElementById("e-stock").checked = p.enStock !== false;
  document.getElementById("e-promo").checked = !!p.promo;
  document.getElementById("e-precio-promo").value = p.precioPromo ?? "";
  document.getElementById("e-promo-texto").value = p.promoTexto || "";
  document.getElementById("e-imagen").value = "";
  const eFraccionable = document.getElementById("e-fraccionable");
  if (eFraccionable) eFraccionable.checked = !!p.fraccionable;
  const eDestacado = document.getElementById("e-destacado");
  if (eDestacado) eDestacado.checked = !!p.destacado;
  const eMinimoCompra = document.getElementById("e-minimo-compra");
  if (eMinimoCompra) eMinimoCompra.value = p.minimoCompra != null ? p.minimoCompra : "";
  cargarEscalonesVolumen("e-volumen-filas", p.preciosVolumen || []);
  ePromoFields.classList.toggle("hidden", !p.promo);
  modalEditar.classList.remove("hidden");
}

btnCancelarEditar.addEventListener("click", () => {
  modalEditar.classList.add("hidden");
  productoEnEdicion = null;
});

formEditar.addEventListener("submit", async (e) => {
  e.preventDefault();
  editarError.textContent = "";
  const id = document.getElementById("e-id").value;
  const promo = document.getElementById("e-promo").checked;
  const fraccionable = document.getElementById("e-fraccionable")?.checked || false;
  const destacado = document.getElementById("e-destacado")?.checked || false;
  const minimoCompraRawE = document.getElementById("e-minimo-compra").value;
  const minimoCompra = minimoCompraRawE !== "" ? parseFloat(minimoCompraRawE) : null;
  const preciosVolumen = leerEscalonesVolumen("e-volumen-filas");
  const datos = {
    nombre: document.getElementById("e-nombre").value.trim(),
    codigo: document.getElementById("e-codigo").value.trim(),
    categoria: document.getElementById("e-categoria").value.trim(),
    precio: parseFloat(document.getElementById("e-precio").value),
    orden: parseInt(document.getElementById("e-orden").value, 10) || 0,
    enStock: document.getElementById("e-stock").checked,
    promo, fraccionable, destacado, minimoCompra, preciosVolumen,
    precioPromo: promo ? parseFloat(document.getElementById("e-precio-promo").value) || null : null,
    promoTexto: promo ? document.getElementById("e-promo-texto").value.trim() : "",
  };
  try {
    const archivo = document.getElementById("e-imagen").files[0];
    if (archivo) datos.imagenUrl = await subirImagen(archivo, id);
    await updateDoc(doc(db, "productos", id), datos);
    modalEditar.classList.add("hidden");
    productoEnEdicion = null;
  } catch (err) {
    console.error(err);
    editarError.textContent = "No se pudieron guardar los cambios. Probá de nuevo.";
  }
});

// ---------- Eliminar ----------
async function eliminarProducto(p) {
  const ok = confirm(`¿Eliminar "${p.nombre}" del catálogo?`);
  if (!ok) return;
  try {
    await deleteDoc(doc(db, "productos", p.id));
    if (p.imagenUrl) {
      const extension = p.imagenUrl.split("?")[0].split(".").pop();
      try { await deleteObject(ref(storage, `productos/${p.id}.${extension}`)); } catch (err) {}
    }
  } catch (err) {
    console.error(err);
    alert("No se pudo eliminar el producto.");
  }
}

// ============================================================
// PEDIDOS
// ============================================================
const listaPedidos = document.getElementById("lista-pedidos");
const pedidosVacio = document.getElementById("pedidos-vacio");
const pedidosSinResultados = document.getElementById("pedidos-sin-resultados");
const btnExportarPedidos = document.getElementById("btn-exportar-pedidos");
const filtroDesde = document.getElementById("filtro-desde");
const filtroHasta = document.getElementById("filtro-hasta");
const filtroCliente = document.getElementById("filtro-cliente");
const btnLimpiarFiltros = document.getElementById("btn-limpiar-filtros");

function obtenerPedidosFiltrados() {
  const desde = filtroDesde.value ? new Date(filtroDesde.value + "T00:00:00") : null;
  const hasta = filtroHasta.value ? new Date(filtroHasta.value + "T23:59:59") : null;
  const textoCliente = normalizarTexto(filtroCliente.value.trim());
  return pedidosCache.filter((pedido) => {
    const fecha = pedido.creadoEn?.toDate ? pedido.creadoEn.toDate() : null;
    if (desde && (!fecha || fecha < desde)) return false;
    if (hasta && (!fecha || fecha > hasta)) return false;
    if (textoCliente) {
      if (!normalizarTexto(pedido.clienteNombre).includes(textoCliente)) return false;
    }
    return true;
  });
}

[filtroDesde, filtroHasta, filtroCliente].forEach((el) => {
  if (el) el.addEventListener("input", () => { paginaActualPedidos = 1; renderPedidos(); });
});

if (btnLimpiarFiltros) {
  btnLimpiarFiltros.addEventListener("click", () => {
    filtroDesde.value = "";
    filtroHasta.value = "";
    filtroCliente.value = "";
    paginaActualPedidos = 1;
    renderPedidos();
  });
}

function slugifyPago(formaPago) {
  return formaPago.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-");
}

function formatearFechaHora(timestamp) {
  if (!timestamp || !timestamp.toDate) return "—";
  const fecha = timestamp.toDate();
  return `${fecha.toLocaleDateString("es-AR")} · ${fecha.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" })}`;
}

const PEDIDOS_POR_PAGINA = 10;
let paginaActualPedidos = 1;

function renderPedidos() {
  if (!listaPedidos) return;
  const pedidosFiltrados = obtenerPedidosFiltrados();
  listaPedidos.innerHTML = "";
  if (pedidosVacio) pedidosVacio.classList.toggle("hidden", pedidosCache.length > 0);
  const hayFiltrosActivos = filtroDesde.value || filtroHasta.value || (filtroCliente && filtroCliente.value.trim());
  if (pedidosSinResultados) {
    pedidosSinResultados.classList.toggle("hidden", !(pedidosCache.length > 0 && hayFiltrosActivos && pedidosFiltrados.length === 0));
  }

  const totalPaginas = Math.ceil(pedidosFiltrados.length / PEDIDOS_POR_PAGINA);
  if (paginaActualPedidos > totalPaginas) paginaActualPedidos = Math.max(1, totalPaginas);
  const inicio = (paginaActualPedidos - 1) * PEDIDOS_POR_PAGINA;
  const pedidosPagina = pedidosFiltrados.slice(inicio, inicio + PEDIDOS_POR_PAGINA);

  for (const pedido of pedidosPagina) {
    const card = document.createElement("div");
    card.className = "order-card";
    if (pedido.procesado) card.classList.add("order-card--procesado");

    const header = document.createElement("button");
    header.type = "button";
    header.className = "order-card__header";
    const headerInfo = document.createElement("div");
    headerInfo.className = "order-card__header-info";
    const fechaHora = document.createElement("span");
    fechaHora.className = "order-card__datetime";
    fechaHora.textContent = formatearFechaHora(pedido.creadoEn);
    headerInfo.appendChild(fechaHora);
    const cliente = document.createElement("span");
    cliente.className = "order-card__client";
    cliente.textContent = `${pedido.clienteNombre || "Sin nombre"} · ${pedido.clienteWhatsapp || "Sin número"}`;
    headerInfo.appendChild(cliente);
    header.appendChild(headerInfo);

    if (pedido.procesado) {
      const tagProcesado = document.createElement("span");
      tagProcesado.className = "tag tag--procesado";
      tagProcesado.textContent = "✓ Procesado";
      header.appendChild(tagProcesado);
    }

    if (pedido.formaPago) {
      const pago = document.createElement("span");
      pago.className = `tag tag--pago tag--pago-${slugifyPago(pedido.formaPago)}`;
      pago.textContent = pedido.formaPago;
      header.appendChild(pago);
    }
    const total = document.createElement("span");
    total.className = "order-card__total";
    total.textContent = fmt.format(pedido.total || 0);
    header.appendChild(total);
    const chevron = document.createElement("span");
    chevron.className = "order-card__chevron";
    chevron.textContent = "▾";
    header.appendChild(chevron);

    const detail = document.createElement("div");
    detail.className = "order-card__detail hidden";

    if (pedido.formaPago) {
      const pagoDetalle = document.createElement("p");
      pagoDetalle.className = "helper-text";
      pagoDetalle.style.marginBottom = "10px";
      pagoDetalle.innerHTML = `<strong>Forma de pago:</strong> ${textoSeguro(pedido.formaPago)}`;
      detail.appendChild(pagoDetalle);
    }
    if (pedido.cuponCodigo && pedido.descuento > 0) {
      const cuponDetalle = document.createElement("p");
      cuponDetalle.className = "helper-text";
      cuponDetalle.style.marginBottom = "10px";
      cuponDetalle.innerHTML = `<strong>Cupón aplicado:</strong> ${textoSeguro(pedido.cuponCodigo)} (−${fmt.format(pedido.descuento)})`;
      detail.appendChild(cuponDetalle);
    }
    if (pedido.combosAplicados && pedido.combosAplicados.length > 0) {
      const combosDetalle = document.createElement("p");
      combosDetalle.className = "helper-text";
      combosDetalle.style.marginBottom = "10px";
      combosDetalle.innerHTML = `<strong>Combos aplicados:</strong> ${pedido.combosAplicados.map(c => {
        const monto = c.monto ?? c.descuento ?? 0;
        return isNaN(monto) || monto === 0 ? textoSeguro(c.nombre) : `${textoSeguro(c.nombre)} (−${fmt.format(monto)})`;
      }).join(", ")}`;
      detail.appendChild(combosDetalle);
    }
    if (pedido.observaciones) {
      const obsDetalle = document.createElement("p");
      obsDetalle.className = "helper-text";
      obsDetalle.style.marginBottom = "10px";
      obsDetalle.innerHTML = `<strong>Observaciones:</strong> ${textoSeguro(pedido.observaciones)}`;
      detail.appendChild(obsDetalle);
    }

    const tabla = document.createElement("table");
    tabla.className = "order-detail-table";
    const thead = document.createElement("thead");
    thead.innerHTML = "<tr><th>Producto</th><th>Cant.</th><th>Precio</th><th>Subtotal</th></tr>";
    tabla.appendChild(thead);
    const tbody = document.createElement("tbody");
    for (const item of pedido.items || []) {
      const tr = document.createElement("tr");
      tr.innerHTML = `<td>${textoSeguro(item.nombre)}</td><td>${textoSeguro(item.cantidad)}</td><td>${fmt.format(item.precioUnitario)}</td><td>${fmt.format(item.subtotal)}</td>`;
      tbody.appendChild(tr);
    }
    tabla.appendChild(tbody);
    detail.appendChild(tabla);

    // Botones de acción
    const acciones = document.createElement("div");
    acciones.style.cssText = "display:flex; gap:8px; margin-top:12px; flex-wrap:wrap;";

    const waLink = document.createElement("a");
    waLink.className = "btn btn-secondary";
    waLink.textContent = "Abrir WhatsApp";
    waLink.href = `https://wa.me/${pedido.clienteWhatsapp}`;
    waLink.target = "_blank";
    waLink.rel = "noopener";
    acciones.appendChild(waLink);

    const btnProcesado = document.createElement("button");
    btnProcesado.type = "button";
    btnProcesado.className = pedido.procesado ? "btn btn-secondary" : "btn btn-primary";
    btnProcesado.textContent = pedido.procesado ? "Marcar como pendiente" : "✓ Marcar como procesado";
    btnProcesado.addEventListener("click", async () => {
      try {
        await updateDoc(doc(db, "pedidos", pedido.id), { procesado: !pedido.procesado });
      } catch (err) { console.error(err); alert("No se pudo actualizar el pedido."); }
    });
    acciones.appendChild(btnProcesado);

    const btnEliminar = document.createElement("button");
    btnEliminar.type = "button";
    btnEliminar.className = "btn btn-danger";
    btnEliminar.textContent = "Eliminar";
    btnEliminar.addEventListener("click", async () => {
      const nombre = pedido.clienteNombre || "Sin nombre";
      if (!confirm(`¿Eliminar el pedido de "${nombre}"? Esta acción no se puede deshacer.`)) return;
      try {
        await deleteDoc(doc(db, "pedidos", pedido.id));
      } catch (err) { console.error(err); alert("No se pudo eliminar el pedido."); }
    });
    acciones.appendChild(btnEliminar);

    detail.appendChild(acciones);

    header.addEventListener("click", () => {
      detail.classList.toggle("hidden");
      chevron.textContent = detail.classList.contains("hidden") ? "▾" : "▴";
    });
    card.appendChild(header);
    card.appendChild(detail);
    listaPedidos.appendChild(card);
  }

  // Paginación
  if (totalPaginas > 1) {
    const paginador = document.createElement("div");
    paginador.className = "order-paginador";

    const btnAnterior = document.createElement("button");
    btnAnterior.type = "button";
    btnAnterior.className = "btn btn-secondary";
    btnAnterior.textContent = "← Anterior";
    btnAnterior.disabled = paginaActualPedidos === 1;
    btnAnterior.addEventListener("click", () => { paginaActualPedidos--; renderPedidos(); });

    const infoPagina = document.createElement("span");
    infoPagina.className = "order-paginador__info";
    infoPagina.textContent = `Página ${paginaActualPedidos} de ${totalPaginas} (${pedidosFiltrados.length} pedidos)`;

    const btnSiguiente = document.createElement("button");
    btnSiguiente.type = "button";
    btnSiguiente.className = "btn btn-secondary";
    btnSiguiente.textContent = "Siguiente →";
    btnSiguiente.disabled = paginaActualPedidos === totalPaginas;
    btnSiguiente.addEventListener("click", () => { paginaActualPedidos++; renderPedidos(); });

    paginador.appendChild(btnAnterior);
    paginador.appendChild(infoPagina);
    paginador.appendChild(btnSiguiente);
    listaPedidos.appendChild(paginador);
  }
}

function escaparCSV(valor) {
  const texto = String(valor ?? "");
  if (texto.includes(",") || texto.includes('"') || texto.includes("\n")) return `"${texto.replace(/"/g, '""')}"`;
  return texto;
}

if (btnExportarPedidos) {
  btnExportarPedidos.addEventListener("click", () => {
    const pedidosAExportar = obtenerPedidosFiltrados();
    if (pedidosAExportar.length === 0) { alert("No hay pedidos para exportar con el filtro actual."); return; }
    const filas = [["Fecha", "Hora", "Cliente", "WhatsApp", "Forma de pago", "Cupón", "Descuento", "Producto", "Cantidad", "Precio unitario", "Subtotal", "Total del pedido"]];
    for (const pedido of pedidosAExportar) {
      const fecha = pedido.creadoEn?.toDate ? pedido.creadoEn.toDate() : null;
      const fechaStr = fecha ? fecha.toLocaleDateString("es-AR") : "";
      const horaStr = fecha ? fecha.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" }) : "";
      const items = pedido.items && pedido.items.length > 0 ? pedido.items : [{}];
      items.forEach((item, idx) => {
        filas.push([fechaStr, horaStr, pedido.clienteNombre || "", pedido.clienteWhatsapp || "", pedido.formaPago || "", idx === 0 ? (pedido.cuponCodigo || "") : "", idx === 0 ? (pedido.descuento ?? "") : "", item.nombre || "", item.cantidad ?? "", item.precioUnitario ?? "", item.subtotal ?? "", idx === 0 ? pedido.total ?? "" : ""]);
      });
    }
    const csv = filas.map((fila) => fila.map(escaparCSV).join(",")).join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `pedidos-villa-libertador-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  });
}

// ============================================================
// IMPORTAR CSV
// ============================================================
const csvInput = document.getElementById("csv-input");
const csvError = document.getElementById("csv-error");
const csvResumen = document.getElementById("csv-resumen");
const modalImportar = document.getElementById("modal-importar");
const importTableBody = document.getElementById("import-table-body");
const insertarError = document.getElementById("importar-error");
const btnCancelarImportar = document.getElementById("btn-cancelar-importar");
const btnConfirmarImportar = document.getElementById("btn-confirmar-importar");
let filasImportacion = [];

function parsearCSV(texto) {
  const lineas = texto.split(/\r?\n/).filter((l) => l.trim() !== "");
  if (lineas.length === 0) return [];
  function parsearLinea(linea) {
    const valores = []; let actual = ""; let dentroComillas = false;
    for (let i = 0; i < linea.length; i++) {
      const char = linea[i];
      if (char === '"') { if (dentroComillas && linea[i + 1] === '"') { actual += '"'; i++; } else { dentroComillas = !dentroComillas; } }
      else if (char === "," && !dentroComillas) { valores.push(actual); actual = ""; }
      else { actual += char; }
    }
    valores.push(actual);
    return valores.map((v) => v.trim());
  }
  const headers = parsearLinea(lineas[0]).map((h) => h.toLowerCase().trim());
  return lineas.slice(1).map((l) => { const v = parsearLinea(l); const f = {}; headers.forEach((h, i) => { f[h] = v[i] !== undefined ? v[i] : ""; }); return f; });
}

function normalizarBooleano(valor) {
  const v = String(valor).trim().toLowerCase();
  return !(v === "false" || v === "0" || v === "no" || v === "");
}

if (csvInput) {
  csvInput.addEventListener("change", async (e) => {
    if (csvError) csvError.textContent = "";
    const archivo = e.target.files[0];
    if (!archivo) return;
    try {
      const texto = await archivo.text();
      const filasCrudas = parsearCSV(texto);
      if (filasCrudas.length === 0) { if (csvError) csvError.textContent = "El archivo está vacío."; return; }
      const primerFila = filasCrudas[0];
      const columnasFaltantes = ["codigo", "nombre", "precio", "categoria", "enstock"].filter((c) => !(c in primerFila));
      if (columnasFaltantes.length > 0) { if (csvError) csvError.textContent = `Faltan columnas: ${columnasFaltantes.join(", ")}.`; return; }
      filasImportacion = filasCrudas.map((fila) => {
        const codigo = (fila.codigo || "").trim();
        const existente = codigo ? productosCache.find((p) => (p.codigo || "").trim() === codigo) : null;
        return { codigo, nombre: (fila.nombre || "").trim(), precio: parseFloat(fila.precio) || 0, categoria: (fila.categoria || "").trim(), enStock: normalizarBooleano(fila.enstock), existenteId: existente ? existente.id : null, accion: existente ? "actualizar" : "agregar" };
      });
      if (csvResumen) csvResumen.textContent = `${filasImportacion.length} filas leídas: ${filasImportacion.filter((f) => f.accion === "agregar").length} nuevas, ${filasImportacion.filter((f) => f.existenteId).length} ya existentes.`;
      renderTablaImportacion();
      if (modalImportar) modalImportar.classList.remove("hidden");
      csvInput.value = "";
    } catch (err) { console.error(err); if (csvError) csvError.textContent = "No se pudo leer el archivo."; }
  });
}

function renderTablaImportacion() {
  if (!importTableBody) return;
  importTableBody.innerHTML = "";
  filasImportacion.forEach((fila) => {
    const tr = document.createElement("tr");
    tr.className = fila.existenteId ? "import-row--existente" : "import-row--nuevo";
    const tdCheck = document.createElement("td");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = fila.accion !== "saltear";
    checkbox.addEventListener("change", () => { fila.accion = checkbox.checked ? (fila.existenteId ? "actualizar" : "agregar") : "saltear"; });
    tdCheck.appendChild(checkbox);
    tr.appendChild(tdCheck);
    [fila.codigo || "—", fila.nombre, fila.categoria, fmt.format(fila.precio), fila.enStock ? "Sí" : "No"].forEach((val) => {
      const td = document.createElement("td"); td.textContent = val; tr.appendChild(td);
    });
    const tdAccion = document.createElement("td");
    if (fila.existenteId) {
      const select = document.createElement("select");
      [["actualizar", "Actualizar existente"], ["saltear", "Saltear (no tocar)"]].forEach(([v, t]) => {
        const opt = document.createElement("option"); opt.value = v; opt.textContent = t; select.appendChild(opt);
      });
      select.value = fila.accion;
      select.addEventListener("change", () => { fila.accion = select.value; checkbox.checked = select.value !== "saltear"; });
      tdAccion.appendChild(select);
    } else {
      const tag = document.createElement("span"); tag.className = "tag tag--promo"; tag.textContent = "Nuevo"; tdAccion.appendChild(tag);
    }
    tr.appendChild(tdAccion);
    importTableBody.appendChild(tr);
  });
}

if (btnCancelarImportar) { btnCancelarImportar.addEventListener("click", () => { modalImportar.classList.add("hidden"); filasImportacion = []; }); }

if (btnConfirmarImportar) {
  btnConfirmarImportar.addEventListener("click", async () => {
    if (insertarError) insertarError.textContent = "";
    const aProcesar = filasImportacion.filter((f) => f.accion !== "saltear");
    if (aProcesar.length === 0) { if (insertarError) insertarError.textContent = "No hay ninguna fila seleccionada."; return; }
    btnConfirmarImportar.disabled = true; btnConfirmarImportar.textContent = "Importando…";
    try {
      for (const fila of aProcesar) {
        if (fila.accion === "actualizar" && fila.existenteId) {
          await updateDoc(doc(db, "productos", fila.existenteId), { codigo: fila.codigo, nombre: fila.nombre, precio: fila.precio, categoria: fila.categoria, enStock: fila.enStock });
        } else if (fila.accion === "agregar") {
          await addDoc(collection(db, "productos"), { codigo: fila.codigo, nombre: fila.nombre, precio: fila.precio, categoria: fila.categoria, orden: 0, enStock: fila.enStock, fraccionable: false, promo: false, precioPromo: null, promoTexto: "", imagenUrl: "" });
        }
      }
      modalImportar.classList.add("hidden"); filasImportacion = []; alert("Importación completada.");
    } catch (err) { console.error(err); if (insertarError) insertarError.textContent = "Ocurrió un error al importar."; }
    finally { btnConfirmarImportar.disabled = false; btnConfirmarImportar.textContent = "Importar seleccionados"; }
  });
}

function ajustarStickyNav() {
  const searchBar = document.querySelector(".search-bar");
  if (searchBar) document.documentElement.style.setProperty("--search-bar-height", `${searchBar.offsetHeight}px`);
}
window.addEventListener("resize", ajustarStickyNav);
window.addEventListener("load", ajustarStickyNav);
ajustarStickyNav();

// ============================================================
// CONTROL DE FLUJO Y CONEXIÓN EN TIEMPO REAL
// ============================================================
let suscripcionProductos = null;
let suscripcionPedidos = null;
let suscripcionCupones = null;

// Flag para ignorar el onAuthStateChanged durante restauración de sesión

onAuthStateChanged(auth, async (user) => {
  if (user) {
    // Verificar que el usuario tenga rol "admin" en Firestore
    // Intentar hasta 3 veces con delay para dar tiempo a que Firestore actualice
    let rol = null;
    for (let intento = 0; intento < 3; intento++) {
      try {
        const perfilSnap = await getDoc(doc(db, "usuarios", user.uid));
        rol = perfilSnap.exists() ? (perfilSnap.data().role || perfilSnap.data().rol) : null;
        if (rol) break;
        await new Promise(r => setTimeout(r, 500)); // Esperar 500ms antes de reintentar
      } catch (err) {
        console.warn("Intento", intento + 1, "- Error verificando rol:", err.code);
        await new Promise(r => setTimeout(r, 500));
      }
    }

    if (rol !== "admin") {
      await signOut(auth);
      loginError.textContent = rol
        ? "No tenés acceso al panel de administración."
        : "No se pudo verificar tu acceso. Intentá de nuevo.";
      if (loginCard) loginCard.classList.remove("hidden");
      return;
    }

    if (loginCard) loginCard.classList.add("hidden");
    if (registroCard) registroCard.classList.add("hidden");
    if (resetCard) resetCard.classList.add("hidden");
    if (adminShell) adminShell.classList.remove("hidden");
    cargarMinimoGeneral();
    cargarPopup();
    iniciarSuscripcionCombos();
    iniciarSuscripcionEquipo();
    iniciarSuscripcionAgendas();
    iniciarSuscripcionObjetivos();

    if (!suscripcionProductos) {
      const productosQuery = query(collection(db, "productos"), orderBy("categoria"), orderBy("orden"));
      suscripcionProductos = onSnapshot(productosQuery, (snapshot) => {
        productosCache = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        aplicarFiltroAdmin();
        actualizarListaCategorias();
        renderCategoriasAdmin();
      }, (error) => { console.error("Error en productos:", error); });
    }

    if (!suscripcionPedidos) {
      const pedidosQuery = query(collection(db, "pedidos"), orderBy("creadoEn", "desc"));
      suscripcionPedidos = onSnapshot(pedidosQuery, (snapshot) => {
        pedidosCache = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        renderPedidos();
      }, (err) => { console.error("Error en pedidos:", err); });
    }

    if (!suscripcionCupones) {
      suscripcionCupones = onSnapshot(collection(db, "cupones"), (snapshot) => {
        cuponesCache = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        renderListaCupones();
        actualizarDatalistCategoriasCupon();
      }, (err) => { console.error("Error en cupones:", err); });
    }

  } else {
    [suscripcionProductos, suscripcionPedidos, suscripcionCupones, suscripcionCombos, suscripcionPreventistas, suscripcionPedidosPreventistas, suscripcionObjetivos].forEach((unsub) => { if (unsub) unsub(); });
    suscripcionProductos = null; suscripcionPedidos = null; suscripcionCupones = null; suscripcionCombos = null; suscripcionPreventistas = null; suscripcionPedidosPreventistas = null; suscripcionObjetivos = null;
    if (adminShell) adminShell.classList.add("hidden");
    if (loginCard) loginCard.classList.remove("hidden");
  }
});

// ============================================================
// GESTIÓN DE CATEGORÍAS
// ============================================================
const listaCatAdmin = document.getElementById("lista-categorias-admin");
const categoriasVacia = document.getElementById("categorias-vacia");
const modalRenombrar = document.getElementById("modal-renombrar");
const btnCancelarRenombrar = document.getElementById("btn-cancelar-renombrar");
const btnConfirmarRenombrar = document.getElementById("btn-confirmar-renombrar");
const renombrarNuevo = document.getElementById("renombrar-nuevo");
const renombrarError = document.getElementById("renombrar-error");
let categoriaEnRenombrado = null;

function renderCategoriasAdmin() {
  if (!listaCatAdmin) return;
  listaCatAdmin.innerHTML = "";
  const categorias = [...new Set(productosCache.map((p) => p.categoria).filter(Boolean))];
  categorias.sort((a, b) => a.localeCompare(b, "es"));
  if (categoriasVacia) categoriasVacia.classList.toggle("hidden", categorias.length > 0);
  for (const cat of categorias) {
    const cantidad = productosCache.filter((p) => p.categoria === cat).length;
    const row = document.createElement("div");
    row.className = "admin-product-row";
    row.style.alignItems = "center";
    const info = document.createElement("div");
    info.className = "admin-product-row__info";
    const nombre = document.createElement("p");
    nombre.className = "admin-product-row__name";
    nombre.textContent = cat;
    info.appendChild(nombre);
    const meta = document.createElement("p");
    meta.className = "admin-product-row__meta";
    meta.textContent = `${cantidad} producto${cantidad !== 1 ? "s" : ""}`;
    info.appendChild(meta);
    row.appendChild(info);
    const actions = document.createElement("div");
    actions.className = "admin-product-row__actions";
    const btnRenombrar = document.createElement("button");
    btnRenombrar.type = "button"; btnRenombrar.className = "icon-btn"; btnRenombrar.textContent = "Renombrar";
    btnRenombrar.addEventListener("click", () => abrirModalRenombrar(cat));
    actions.appendChild(btnRenombrar);
    const btnEliminarCat = document.createElement("button");
    btnEliminarCat.type = "button"; btnEliminarCat.className = "icon-btn"; btnEliminarCat.textContent = "Eliminar";
    btnEliminarCat.addEventListener("click", () => eliminarCategoria(cat));
    actions.appendChild(btnEliminarCat);
    row.appendChild(actions);
    listaCatAdmin.appendChild(row);
  }
}

function abrirModalRenombrar(cat) {
  categoriaEnRenombrado = cat;
  renombrarNuevo.value = cat;
  renombrarError.textContent = "";
  modalRenombrar.classList.remove("hidden");
  renombrarNuevo.focus(); renombrarNuevo.select();
}

if (btnCancelarRenombrar) { btnCancelarRenombrar.addEventListener("click", () => { modalRenombrar.classList.add("hidden"); categoriaEnRenombrado = null; }); }

if (btnConfirmarRenombrar) {
  btnConfirmarRenombrar.addEventListener("click", async () => {
    const nuevoNombre = renombrarNuevo.value.trim();
    if (!nuevoNombre) { renombrarError.textContent = "El nombre no puede estar vacío."; return; }
    if (nuevoNombre === categoriaEnRenombrado) { modalRenombrar.classList.add("hidden"); return; }
    btnConfirmarRenombrar.disabled = true; btnConfirmarRenombrar.textContent = "Actualizando…"; renombrarError.textContent = "";
    try {
      for (const p of productosCache.filter((p) => p.categoria === categoriaEnRenombrado)) {
        await updateDoc(doc(db, "productos", p.id), { categoria: nuevoNombre });
      }
      modalRenombrar.classList.add("hidden"); categoriaEnRenombrado = null;
    } catch (err) { console.error(err); renombrarError.textContent = "No se pudo renombrar. Probá de nuevo."; }
    finally { btnConfirmarRenombrar.disabled = false; btnConfirmarRenombrar.textContent = "Renombrar"; }
  });
}

async function eliminarCategoria(cat) {
  const cantidad = productosCache.filter((p) => p.categoria === cat).length;
  const mensaje = cantidad > 0 ? `¿Eliminar la categoría "${cat}"? Tiene ${cantidad} producto${cantidad !== 1 ? "s" : ""} que quedarán sin categoría.` : `¿Eliminar la categoría "${cat}"?`;
  if (!confirm(mensaje)) return;
  try {
    for (const p of productosCache.filter((p) => p.categoria === cat)) {
      await updateDoc(doc(db, "productos", p.id), { categoria: "" });
    }
  } catch (err) { console.error(err); alert("No se pudo eliminar la categoría. Probá de nuevo."); }
}

// ============================================================
// CUPONES DE DESCUENTO
// ============================================================
let cuponesCache = [];

const formNuevoCupon = document.getElementById("form-nuevo-cupon");
const cuponError = document.getElementById("cupon-error");
const listaCupones = document.getElementById("lista-cupones");
const cuponesVacio = document.getElementById("cupones-vacio");
const cuAlcance = document.getElementById("cu-alcance");
const cuCategoriaField = document.getElementById("cu-categoria-field");
const cuTipo = document.getElementById("cu-tipo");
const cuValorLabel = document.getElementById("cu-valor-label");
const modalEditarCupon = document.getElementById("modal-editar-cupon");
const formEditarCupon = document.getElementById("form-editar-cupon");
const editarCuponError = document.getElementById("editar-cupon-error");
const btnCancelarEditarCupon = document.getElementById("btn-cancelar-editar-cupon");
const ecAlcance = document.getElementById("ec-alcance");
const ecCategoriaField = document.getElementById("ec-categoria-field");
const ecTipo = document.getElementById("ec-tipo");
const ecValorLabel = document.getElementById("ec-valor-label");

function actualizarCampoCategoria(selectAlcance, campoCategoria) {
  if (!selectAlcance || !campoCategoria) return;
  campoCategoria.classList.toggle("hidden", selectAlcance.value !== "categoria");
}

function actualizarLabelValor(selectTipo, label) {
  if (!selectTipo || !label) return;
  label.textContent = selectTipo.value === "porcentaje" ? "Porcentaje de descuento (%)" : "Monto fijo a descontar ($)";
}

cuAlcance?.addEventListener("change", () => actualizarCampoCategoria(cuAlcance, cuCategoriaField));
ecAlcance?.addEventListener("change", () => actualizarCampoCategoria(ecAlcance, ecCategoriaField));
cuTipo?.addEventListener("change", () => actualizarLabelValor(cuTipo, cuValorLabel));
ecTipo?.addEventListener("change", () => actualizarLabelValor(ecTipo, ecValorLabel));

actualizarCampoCategoria(cuAlcance, cuCategoriaField);
actualizarLabelValor(cuTipo, cuValorLabel);

function actualizarDatalistCategoriasCupon() {
  const datalist = document.getElementById("lista-categorias-cupon");
  if (!datalist) return;
  const categorias = [...new Set(productosCache.map((p) => p.categoria).filter(Boolean))];
  categorias.sort((a, b) => a.localeCompare(b, "es"));
  datalist.innerHTML = "";
  for (const cat of categorias) {
    const option = document.createElement("option");
    option.value = cat;
    datalist.appendChild(option);
  }
}

formNuevoCupon?.addEventListener("submit", async (e) => {
  e.preventDefault();
  cuponError.textContent = "";
  const codigo = document.getElementById("cu-codigo").value.trim().toUpperCase();
  const tipo = document.getElementById("cu-tipo").value;
  const valor = parseFloat(document.getElementById("cu-valor").value);
  const alcance = document.getElementById("cu-alcance").value;
  const categoria = document.getElementById("cu-categoria").value.trim();
  const desde = document.getElementById("cu-desde").value;
  const hasta = document.getElementById("cu-hasta").value;
  const minimoRaw = document.getElementById("cu-minimo").value;
  const topeRaw = document.getElementById("cu-tope").value;
  const minimo = minimoRaw !== "" ? parseFloat(minimoRaw) : null;
  const tope = topeRaw !== "" ? parseFloat(topeRaw) : null;
  const activo = document.getElementById("cu-activo").checked;

  if (!codigo) { cuponError.textContent = "El código no puede estar vacío."; return; }
  if (alcance === "categoria" && !categoria) { cuponError.textContent = "Especificá la categoría."; return; }
  if (desde && hasta && desde > hasta) { cuponError.textContent = "La fecha 'desde' no puede ser posterior a 'hasta'."; return; }
  if (cuponesCache.some((c) => c.codigo === codigo)) { cuponError.textContent = "Ya existe un cupón con ese código."; return; }

  try {
    await addDoc(collection(db, "cupones"), { codigo, tipo, valor, alcance, categoria: alcance === "categoria" ? categoria : "", desde, hasta, minimo, tope, activo });
    formNuevoCupon.reset();
    actualizarCampoCategoria(cuAlcance, cuCategoriaField);
    actualizarLabelValor(cuTipo, cuValorLabel);
  } catch (err) { console.error(err); cuponError.textContent = "No se pudo crear el cupón. Probá de nuevo."; }
});

function formatearFechaCupon(fechaStr) {
  if (!fechaStr) return "—";
  const [anio, mes, dia] = fechaStr.split("-");
  return `${dia}/${mes}/${anio}`;
}

function renderListaCupones() {
  if (!listaCupones) return;
  listaCupones.innerHTML = "";
  cuponesVacio?.classList.toggle("hidden", cuponesCache.length > 0);

  for (const c of cuponesCache) {
    const row = document.createElement("div");
    row.className = "admin-product-row";
    const info = document.createElement("div");
    info.className = "admin-product-row__info";
    const name = document.createElement("p");
    name.className = "admin-product-row__name";
    name.textContent = c.codigo;
    info.appendChild(name);
    const valorTexto = c.tipo === "porcentaje" ? `${c.valor}%` : fmt.format(c.valor);
    const alcanceTexto = c.alcance === "categoria" ? `Solo "${c.categoria}"` : "Todo el pedido";
    const extras = [];
    if (c.minimo != null) extras.push(`mín. ${fmt.format(c.minimo)}`);
    if (c.tope != null) extras.push(`tope ${fmt.format(c.tope)}`);
    const meta = document.createElement("p");
    meta.className = "admin-product-row__meta";
    meta.textContent = `${valorTexto} · ${alcanceTexto} · ${formatearFechaCupon(c.desde)} al ${formatearFechaCupon(c.hasta)}${extras.length ? " · " + extras.join(", ") : ""}`;
    info.appendChild(meta);
    const tags = document.createElement("p");
    const tagEstado = document.createElement("span");
    tagEstado.className = c.activo ? "tag tag--promo" : "tag tag--soldout";
    tagEstado.textContent = c.activo ? "Activo" : "Inactivo";
    tags.appendChild(tagEstado);
    info.appendChild(tags);
    row.appendChild(info);
    const actions = document.createElement("div");
    actions.className = "admin-product-row__actions";
    const btnEditar = document.createElement("button");
    btnEditar.type = "button"; btnEditar.className = "icon-btn"; btnEditar.textContent = "Editar";
    btnEditar.addEventListener("click", () => abrirModalEditarCupon(c));
    actions.appendChild(btnEditar);
    const btnEliminar = document.createElement("button");
    btnEliminar.type = "button"; btnEliminar.className = "icon-btn"; btnEliminar.textContent = "Eliminar";
    btnEliminar.addEventListener("click", () => eliminarCupon(c));
    actions.appendChild(btnEliminar);
    row.appendChild(actions);
    listaCupones.appendChild(row);
  }
}

function abrirModalEditarCupon(c) {
  editarCuponError.textContent = "";
  document.getElementById("ec-id").value = c.id;
  document.getElementById("ec-codigo").value = c.codigo;
  document.getElementById("ec-tipo").value = c.tipo;
  document.getElementById("ec-valor").value = c.valor;
  document.getElementById("ec-alcance").value = c.alcance;
  document.getElementById("ec-categoria").value = c.categoria || "";
  document.getElementById("ec-desde").value = c.desde || "";
  document.getElementById("ec-hasta").value = c.hasta || "";
  document.getElementById("ec-minimo").value = c.minimo != null ? c.minimo : "";
  document.getElementById("ec-tope").value = c.tope != null ? c.tope : "";
  document.getElementById("ec-activo").checked = !!c.activo;
  actualizarCampoCategoria(ecAlcance, ecCategoriaField);
  actualizarLabelValor(ecTipo, ecValorLabel);
  modalEditarCupon.classList.remove("hidden");
}

btnCancelarEditarCupon?.addEventListener("click", () => { modalEditarCupon.classList.add("hidden"); });

formEditarCupon?.addEventListener("submit", async (e) => {
  e.preventDefault();
  editarCuponError.textContent = "";
  const id = document.getElementById("ec-id").value;
  const codigo = document.getElementById("ec-codigo").value.trim().toUpperCase();
  const alcance = document.getElementById("ec-alcance").value;
  const categoria = document.getElementById("ec-categoria").value.trim();
  const desde = document.getElementById("ec-desde").value;
  const hasta = document.getElementById("ec-hasta").value;
  const minimoRawE = document.getElementById("ec-minimo").value;
  const topeRawE = document.getElementById("ec-tope").value;
  const minimo = minimoRawE !== "" ? parseFloat(minimoRawE) : null;
  const tope = topeRawE !== "" ? parseFloat(topeRawE) : null;

  if (alcance === "categoria" && !categoria) { editarCuponError.textContent = "Especificá la categoría."; return; }
  if (desde && hasta && desde > hasta) { editarCuponError.textContent = "La fecha 'desde' no puede ser posterior a 'hasta'."; return; }
  if (cuponesCache.some((c) => c.codigo === codigo && c.id !== id)) { editarCuponError.textContent = "Ya existe otro cupón con ese código."; return; }
  try {
    await updateDoc(doc(db, "cupones", id), { codigo, tipo: document.getElementById("ec-tipo").value, valor: parseFloat(document.getElementById("ec-valor").value), alcance, categoria: alcance === "categoria" ? categoria : "", desde, hasta, minimo, tope, activo: document.getElementById("ec-activo").checked });
    modalEditarCupon.classList.add("hidden");
  } catch (err) { console.error(err); editarCuponError.textContent = "No se pudieron guardar los cambios."; }
});

async function eliminarCupon(c) {
  if (!confirm(`¿Eliminar el cupón "${c.codigo}"?`)) return;
  try { await deleteDoc(doc(db, "cupones", c.id)); }
  catch (err) { console.error(err); alert("No se pudo eliminar el cupón."); }
}

// ============================================================
// MÍNIMO GENERAL DE COMPRA
// ============================================================

const btnGuardarMinimoGeneral = document.getElementById("btn-guardar-minimo-general");
const minimoGeneralInput = document.getElementById("minimo-general-valor");
const minimoGeneralError = document.getElementById("minimo-general-error");
const minimoGeneralOk = document.getElementById("minimo-general-ok");

// Cargar el valor actual al iniciar
async function cargarMinimoGeneral() {
  try {
    const snap = await getDoc(doc(db, "configuracion", "catalogo"));
    if (snap.exists() && minimoGeneralInput) {
      const val = snap.data().minimoGeneral;
      minimoGeneralInput.value = val != null && val > 0 ? val : "";
    }
  } catch (err) {
    console.error("Error cargando mínimo general:", err);
  }
}

if (btnGuardarMinimoGeneral) {
  btnGuardarMinimoGeneral.addEventListener("click", async () => {
    minimoGeneralError.textContent = "";
    minimoGeneralOk.classList.add("hidden");
    const raw = minimoGeneralInput.value;
    const valor = raw !== "" ? parseFloat(raw) : 0;
    try {
      await setDoc(doc(db, "configuracion", "catalogo"), { minimoGeneral: valor }, { merge: true });
      minimoGeneralOk.classList.remove("hidden");
      setTimeout(() => minimoGeneralOk.classList.add("hidden"), 3000);
    } catch (err) {
      console.error(err);
      minimoGeneralError.textContent = "No se pudo guardar. Probá de nuevo.";
    }
  });
}

// ============================================================
// POPUP PROMOCIONAL
// ============================================================

const btnGuardarPopup = document.getElementById("btn-guardar-popup");
const popupError = document.getElementById("popup-error");
const popupOk = document.getElementById("popup-ok");
const popupImagenActual = document.getElementById("popup-imagen-actual");

async function cargarPopup() {
  try {
    const snap = await getDoc(doc(db, "configuracion", "popup"));
    if (snap.exists()) {
      const datos = snap.data();
      const chk = document.getElementById("popup-activo");
      const seg = document.getElementById("popup-segundos");
      if (chk) chk.checked = !!datos.activo;
      if (seg) seg.value = datos.segundos || 8;
      if (popupImagenActual && datos.imagenUrl) {
        popupImagenActual.innerHTML = `Imagen actual: <a href="${textoSeguro(datos.imagenUrl)}" target="_blank" rel="noopener">ver imagen</a>`;
      }
    }
  } catch (err) { console.error("Error cargando popup:", err); }
}

if (btnGuardarPopup) {
  btnGuardarPopup.addEventListener("click", async () => {
    popupError.textContent = "";
    popupOk.classList.add("hidden");

    const activo = document.getElementById("popup-activo").checked;
    const segundos = parseInt(document.getElementById("popup-segundos").value) || 8;
    const archivo = document.getElementById("popup-imagen").files[0];

    btnGuardarPopup.disabled = true;
    btnGuardarPopup.textContent = "Guardando…";

    try {
      let imagenUrl = null;

      // Si hay imagen nueva, subirla
      if (archivo) {
        const extension = archivo.name.split(".").pop();
        const storageRef = ref(storage, `configuracion/popup.${extension}`);
        await uploadBytes(storageRef, archivo);
        imagenUrl = await getDownloadURL(storageRef);
      } else {
        // Mantener la imagen existente
        const snap = await getDoc(doc(db, "configuracion", "popup"));
        if (snap.exists()) imagenUrl = snap.data().imagenUrl || null;
      }

      await setDoc(doc(db, "configuracion", "popup"), { activo, segundos, imagenUrl }, { merge: true });

      if (popupImagenActual && imagenUrl) {
        popupImagenActual.innerHTML = `Imagen actual: <a href="${textoSeguro(imagenUrl)}" target="_blank" rel="noopener">ver imagen</a>`;
      }

      popupOk.classList.remove("hidden");
      setTimeout(() => popupOk.classList.add("hidden"), 3000);
      document.getElementById("popup-imagen").value = "";
    } catch (err) {
      console.error(err);
      popupError.textContent = "No se pudo guardar. Probá de nuevo.";
    } finally {
      btnGuardarPopup.disabled = false;
      btnGuardarPopup.textContent = "Guardar popup";
    }
  });
}

// ============================================================
// PRECIOS POR VOLUMEN — funciones auxiliares
// ============================================================

function leerEscalonesVolumen(contenedorId) {
  const contenedor = document.getElementById(contenedorId);
  if (!contenedor) return [];
  const filas = contenedor.querySelectorAll(".precio-volumen-fila");
  const escalones = [];
  filas.forEach((fila) => {
    const cantidadInput = fila.querySelector(".pv-cantidad");
    const precioInput = fila.querySelector(".pv-precio");
    const cantidad = cantidadInput ? parseFloat(cantidadInput.value) : NaN;
    const precio = precioInput ? parseFloat(precioInput.value) : NaN;
    if (!isNaN(cantidad) && cantidad > 0 && !isNaN(precio) && precio > 0) {
      escalones.push({ cantidad, precio });
    }
  });
  // Ordenar de menor a mayor cantidad
  escalones.sort((a, b) => a.cantidad - b.cantidad);
  return escalones;
}

function cargarEscalonesVolumen(contenedorId, escalones) {
  const contenedor = document.getElementById(contenedorId);
  if (!contenedor) return;
  const filas = contenedor.querySelectorAll(".precio-volumen-fila");
  filas.forEach((fila, idx) => {
    const cantidadInput = fila.querySelector(".pv-cantidad");
    const precioInput = fila.querySelector(".pv-precio");
    const escalon = escalones[idx];
    if (cantidadInput) cantidadInput.value = escalon ? escalon.cantidad : "";
    if (precioInput) precioInput.value = escalon ? escalon.precio : "";
  });
}

function limpiarEscalonesVolumen(contenedorId) {
  cargarEscalonesVolumen(contenedorId, []);
}

// ============================================================
// COMBOS PROMOCIONALES
// ============================================================

let combosCache = [];

// ── Fila de producto en el formulario de combo ──
function crearFilaProductoCombo(contenedorId, productoId = "", cantidad = 1) {
  const fila = document.createElement("div");
  fila.className = "combo-producto-fila";
  fila.style.cssText = "display:flex; gap:8px; align-items:center;";

  const inputProducto = document.createElement("input");
  inputProducto.type = "text";
  inputProducto.placeholder = "Nombre o código del producto";
  inputProducto.setAttribute("list", "lista-productos-combo-datalist");
  inputProducto.autocomplete = "off";
  inputProducto.style.cssText = "flex:1; padding:8px 10px; border:1px solid var(--border); border-radius:8px; font-size:0.88rem; background:var(--bg);";

  // Precargar si viene con datos
  if (productoId) {
    const prod = productosCache.find(p => p.id === productoId);
    if (prod) inputProducto.value = prod.codigo ? `[${prod.codigo}] ${prod.nombre}` : prod.nombre;
  }
  inputProducto.dataset.productoId = productoId;

  // Cuando escribe, buscar el producto y guardar el id
  inputProducto.addEventListener("input", () => {
    const texto = inputProducto.value.toLowerCase();
    const encontrado = productosCache.find(p =>
      (p.nombre || "").toLowerCase().includes(texto) ||
      (p.codigo || "").toLowerCase() === texto.replace(/\[.*?\]\s*/, "").trim()
    );
    inputProducto.dataset.productoId = encontrado ? encontrado.id : "";
  });

  const inputCantidad = document.createElement("input");
  inputCantidad.type = "number";
  inputCantidad.min = "1";
  inputCantidad.step = "1";
  inputCantidad.value = cantidad;
  inputCantidad.placeholder = "Cant.";
  inputCantidad.style.cssText = "width:70px; padding:8px 10px; border:1px solid var(--border); border-radius:8px; font-size:0.88rem; background:var(--bg);";

  const btnQuitar = document.createElement("button");
  btnQuitar.type = "button";
  btnQuitar.className = "icon-btn";
  btnQuitar.textContent = "✕";
  btnQuitar.addEventListener("click", () => fila.remove());

  fila.appendChild(inputProducto);
  fila.appendChild(inputCantidad);
  fila.appendChild(btnQuitar);

  document.getElementById(contenedorId)?.appendChild(fila);
  return fila;
}

// Datalist compartido para autocompletar productos
function actualizarDatalistProductosCombo() {
  let datalist = document.getElementById("lista-productos-combo-datalist");
  if (!datalist) {
    datalist = document.createElement("datalist");
    datalist.id = "lista-productos-combo-datalist";
    document.body.appendChild(datalist);
  }
  datalist.innerHTML = "";
  for (const p of productosCache) {
    const opt = document.createElement("option");
    opt.value = p.codigo ? `[${p.codigo}] ${p.nombre}` : p.nombre;
    opt.dataset.id = p.id;
    datalist.appendChild(opt);
  }
}

function leerProductosDeCombo(contenedorId) {
  const contenedor = document.getElementById(contenedorId);
  if (!contenedor) return [];
  const filas = contenedor.querySelectorAll(".combo-producto-fila");
  const productos = [];
  filas.forEach(fila => {
    const inputProducto = fila.querySelector("input[type=text]");
    const inputCantidad = fila.querySelector("input[type=number]");
    const productoId = inputProducto?.dataset.productoId;
    const cantidad = parseFloat(inputCantidad?.value) || 1;
    if (productoId) productos.push({ productoId, cantidad });
  });
  return productos;
}

// Botón agregar fila — formulario nuevo
// Actualizar label del descuento según el tipo
function actualizarLabelDescuentoCombo(selectId, labelId) {
  const sel = document.getElementById(selectId);
  const lbl = document.getElementById(labelId);
  if (!sel || !lbl) return;
  lbl.textContent = sel.value === "porcentaje" ? "Porcentaje de descuento (%)" : "Monto fijo a descontar ($)";
}

document.getElementById("combo-tipo")?.addEventListener("change", () =>
  actualizarLabelDescuentoCombo("combo-tipo", "combo-descuento-label"));
document.getElementById("ec2-tipo")?.addEventListener("change", () =>
  actualizarLabelDescuentoCombo("ec2-tipo", "ec2-descuento-label"));

document.getElementById("btn-agregar-producto-combo")?.addEventListener("click", () => {
  crearFilaProductoCombo("combo-productos-lista");
});

// Formulario de alta
document.getElementById("form-nuevo-combo")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const error = document.getElementById("combo-error");
  error.textContent = "";

  const nombre = document.getElementById("combo-nombre").value.trim();
  const descripcion = document.getElementById("combo-descripcion").value.trim();
  const tipo = document.getElementById("combo-tipo").value;
  const descuento = parseFloat(document.getElementById("combo-descuento").value);
  const activo = document.getElementById("combo-activo").checked;
  const productos = leerProductosDeCombo("combo-productos-lista");

  if (!nombre) { error.textContent = "El nombre no puede estar vacío."; return; }
  if (isNaN(descuento) || descuento <= 0) { error.textContent = "El descuento debe ser mayor a 0."; return; }
  if (productos.length < 2) { error.textContent = "Un combo debe tener al menos 2 productos."; return; }
  if (combosCache.some(c => c.nombre.toLowerCase() === nombre.toLowerCase())) {
    error.textContent = "Ya existe un combo con ese nombre."; return;
  }

  try {
    await addDoc(collection(db, "combos"), { nombre, descripcion, tipo, descuento, productos, activo });
    document.getElementById("form-nuevo-combo").reset();
    document.getElementById("combo-productos-lista").innerHTML = "";
  } catch (err) {
    console.error(err);
    error.textContent = "No se pudo crear el combo. Probá de nuevo.";
  }
});

// Suscripción en tiempo real
let suscripcionCombos = null;

// Se inicia dentro del onAuthStateChanged (ver más abajo)
function iniciarSuscripcionCombos() {
  if (suscripcionCombos) return;
  suscripcionCombos = onSnapshot(collection(db, "combos"), (snapshot) => {
    combosCache = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
    renderListaCombos();
    actualizarDatalistProductosCombo();
  }, err => console.error("Error en combos:", err));
}

function renderListaCombos() {
  const lista = document.getElementById("lista-combos");
  const vacio = document.getElementById("combos-vacio");
  if (!lista) return;
  lista.innerHTML = "";
  if (vacio) vacio.classList.toggle("hidden", combosCache.length > 0);

  for (const c of combosCache) {
    const row = document.createElement("div");
    row.className = "admin-product-row";

    const info = document.createElement("div");
    info.className = "admin-product-row__info";

    const name = document.createElement("p");
    name.className = "admin-product-row__name";
    name.textContent = c.nombre;
    info.appendChild(name);

    const meta = document.createElement("p");
    meta.className = "admin-product-row__meta";
    const productosTexto = (c.productos || []).map(p => {
      const prod = productosCache.find(x => x.id === p.productoId);
      return prod ? `${p.cantidad}x ${prod.nombre}` : `${p.cantidad}x (producto eliminado)`;
    }).join(" + ");
    const tipoTexto = c.tipo === 'monto' ? `$${c.descuento}` : `${c.descuento}%`;
    meta.textContent = `${tipoTexto} off · ${productosTexto}`;
    info.appendChild(meta);

    if (c.descripcion) {
      const desc = document.createElement("p");
      desc.className = "admin-product-row__meta";
      desc.style.fontStyle = "italic";
      desc.textContent = c.descripcion;
      info.appendChild(desc);
    }

    const tagEstado = document.createElement("span");
    tagEstado.className = c.activo ? "tag tag--promo" : "tag tag--soldout";
    tagEstado.textContent = c.activo ? "Activo" : "Inactivo";
    info.appendChild(tagEstado);

    row.appendChild(info);

    const actions = document.createElement("div");
    actions.className = "admin-product-row__actions";

    const btnEditar = document.createElement("button");
    btnEditar.type = "button"; btnEditar.className = "icon-btn"; btnEditar.textContent = "Editar";
    btnEditar.addEventListener("click", () => abrirModalEditarCombo(c));
    actions.appendChild(btnEditar);

    const btnEliminar = document.createElement("button");
    btnEliminar.type = "button"; btnEliminar.className = "icon-btn"; btnEliminar.textContent = "Eliminar";
    btnEliminar.addEventListener("click", async () => {
      if (!confirm(`¿Eliminar el combo "${c.nombre}"?`)) return;
      try { await deleteDoc(doc(db, "combos", c.id)); }
      catch (err) { console.error(err); alert("No se pudo eliminar."); }
    });
    actions.appendChild(btnEliminar);

    row.appendChild(actions);
    lista.appendChild(row);
  }
}

// Modal editar combo
function abrirModalEditarCombo(c) {
  document.getElementById("ec2-id").value = c.id;
  document.getElementById("ec2-nombre").value = c.nombre;
  document.getElementById("ec2-descripcion").value = c.descripcion || "";
  document.getElementById("ec2-tipo").value = c.tipo || "porcentaje";
  document.getElementById("ec2-descuento").value = c.descuento;
  actualizarLabelDescuentoCombo("ec2-tipo", "ec2-descuento-label");
  document.getElementById("ec2-activo").checked = !!c.activo;
  document.getElementById("editar-combo-error").textContent = "";

  const lista = document.getElementById("ec2-productos-lista");
  lista.innerHTML = "";
  (c.productos || []).forEach(p => crearFilaProductoCombo("ec2-productos-lista", p.productoId, p.cantidad));

  document.getElementById("modal-editar-combo").classList.remove("hidden");
}

document.getElementById("btn-ec2-agregar-producto")?.addEventListener("click", () => {
  crearFilaProductoCombo("ec2-productos-lista");
});

document.getElementById("btn-cancelar-editar-combo")?.addEventListener("click", () => {
  document.getElementById("modal-editar-combo").classList.add("hidden");
});

document.getElementById("form-editar-combo")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const error = document.getElementById("editar-combo-error");
  error.textContent = "";

  const id = document.getElementById("ec2-id").value;
  const nombre = document.getElementById("ec2-nombre").value.trim();
  const descripcion = document.getElementById("ec2-descripcion").value.trim();
  const tipo = document.getElementById("ec2-tipo").value;
  const descuento = parseFloat(document.getElementById("ec2-descuento").value);
  const activo = document.getElementById("ec2-activo").checked;
  const productos = leerProductosDeCombo("ec2-productos-lista");

  if (!nombre) { error.textContent = "El nombre no puede estar vacío."; return; }
  if (productos.length < 2) { error.textContent = "Un combo debe tener al menos 2 productos."; return; }
  if (combosCache.some(c => c.nombre.toLowerCase() === nombre.toLowerCase() && c.id !== id)) {
    error.textContent = "Ya existe otro combo con ese nombre."; return;
  }

  try {
    await updateDoc(doc(db, "combos", id), { nombre, descripcion, tipo, descuento, productos, activo });
    document.getElementById("modal-editar-combo").classList.add("hidden");
  } catch (err) {
    console.error(err);
    error.textContent = "No se pudieron guardar los cambios.";
  }
});

// ============================================================
// GESTIÓN DE PREVENTISTAS (Pestaña Equipo)
// ============================================================

let preventistasCache = [];
let suscripcionPreventistas = null;
let suscripcionPedidosPreventistas = null;
let pedidosPreventistasCache = [];

function iniciarSuscripcionEquipo() {
  if (suscripcionPreventistas) return;

  // Suscripción a usuarios con rol preventista — error silencioso para no romper el admin
  try {
    suscripcionPreventistas = onSnapshot(collection(db, "usuarios"), (snapshot) => {
      preventistasCache = snapshot.docs
        .map(d => ({ uid: d.id, ...d.data() }))
        .filter(u => u.rol === "preventista");
      renderListaPreventistas();
      actualizarFiltroPreventistas();
    }, err => {
      console.warn("Sin permiso para listar usuarios:", err.code);
      // No desloguear — simplemente no mostrar la lista
    });
  } catch (err) {
    console.warn("Error iniciando suscripción equipo:", err);
  }

  // Suscripción a pedidos de preventistas
  try {
    suscripcionPedidosPreventistas = onSnapshot(
      query(collection(db, "pedidos"), orderBy("creadoEn", "desc")),
      (snapshot) => {
        pedidosPreventistasCache = snapshot.docs
          .map(d => ({ id: d.id, ...d.data() }))
          .filter(p => p.preventista);
        renderPedidosPreventistas();
      },
      err => console.warn("Error pedidos preventistas:", err.code)
    );
  } catch (err) {
    console.warn("Error suscripción pedidos preventistas:", err);
  }
}

// Crear nuevo preventista
document.getElementById("btn-crear-preventista")?.addEventListener("click", async () => {
  const errorEl = document.getElementById("prev-crear-error");
  const okEl = document.getElementById("prev-crear-ok");
  errorEl.textContent = "";
  okEl.classList.add("hidden");

  const nombre = document.getElementById("prev-nuevo-nombre").value.trim();
  const email = document.getElementById("prev-nuevo-email").value.trim().toLowerCase();
  const pass = document.getElementById("prev-nuevo-pass").value;

  if (!nombre || !email || !pass) { errorEl.textContent = "Completá todos los campos."; return; }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { errorEl.textContent = "El email no tiene un formato válido."; return; }
  if (pass.length < 6) { errorEl.textContent = "La contraseña debe tener al menos 6 caracteres."; return; }

  const btn = document.getElementById("btn-crear-preventista");
  btn.disabled = true; btn.textContent = "Creando…";

  // La cuenta se crea en una conexión aparte, así la sesión del administrador no cambia.
  const appAlta = initializeApp(firebaseConfig, `alta-${Date.now()}`);
  let usuarioCreado = null;

  try {
    const authAlta = getAuth(appAlta);
    await setPersistence(authAlta, inMemoryPersistence);
    usuarioCreado = (await createUserWithEmailAndPassword(authAlta, email, pass)).user;

    // El perfil lo guarda el administrador, con su propia sesión.
    await setDoc(doc(db, "usuarios", usuarioCreado.uid), {
      nombre, email, rol: "preventista", creadoEn: serverTimestamp(),
    });
    await setDoc(doc(db, "emailsAutorizados", email), { preventista: true });

    document.getElementById("prev-nuevo-nombre").value = "";
    document.getElementById("prev-nuevo-email").value = "";
    document.getElementById("prev-nuevo-pass").value = "";
    okEl.classList.remove("hidden");
    setTimeout(() => okEl.classList.add("hidden"), 4000);
  } catch (err) {
    console.error(err);
    if (err.code === "auth/email-already-in-use") {
      errorEl.textContent = "Ya existe una cuenta con ese email.";
    } else {
      errorEl.textContent = `Error: ${err.message}`;
      // Si la cuenta quedó a medio crear, se deshace para poder reintentar con el mismo email.
      if (usuarioCreado) {
        await deleteDoc(doc(db, "usuarios", usuarioCreado.uid)).catch(console.error);
        await usuarioCreado.delete().catch(console.error);
      }
    }
  } finally {
    await deleteApp(appAlta).catch(console.error);
    btn.disabled = false; btn.textContent = "Crear acceso";
  }
});

function renderListaPreventistas() {
  const lista = document.getElementById("prev-lista");
  const vacio = document.getElementById("prev-lista-vacia");
  if (!lista) return;
  lista.innerHTML = "";
  if (vacio) vacio.classList.toggle("hidden", preventistasCache.length > 0);

  for (const prev of preventistasCache) {
    const pedidosPrev = pedidosPreventistasCache.filter(p => p.preventista === prev.uid);
    const row = document.createElement("div"); row.className = "admin-product-row";
    const info = document.createElement("div"); info.className = "admin-product-row__info";
    const name = document.createElement("p"); name.className = "admin-product-row__name";
    name.textContent = prev.nombre || prev.email; info.appendChild(name);
    const meta = document.createElement("p"); meta.className = "admin-product-row__meta";
    meta.textContent = `${prev.email} · ${pedidosPrev.length} pedidos tomados`;
    info.appendChild(meta);
    row.appendChild(info);

    const actions = document.createElement("div"); actions.className = "admin-product-row__actions";
    const btnEliminar = document.createElement("button");
    btnEliminar.type = "button"; btnEliminar.className = "icon-btn";
    btnEliminar.textContent = "Eliminar acceso";
    btnEliminar.addEventListener("click", async () => {
      if (!confirm(`¿Eliminar el acceso de "${prev.nombre || prev.email}"? No podrá seguir ingresando al sistema.`)) return;
      try {
        // Marcar como inactivo en Firestore (no podemos borrar el usuario de Auth desde el cliente)
        await setDoc(doc(db, "usuarios", prev.uid), { ...prev, activo: false, rol: "inactivo" }, { merge: true });
        alert(`Acceso de "${prev.nombre || prev.email}" desactivado. El usuario no podrá ingresar más.`);
      } catch (err) {
        console.error(err);
        alert("No se pudo desactivar el acceso. Probá de nuevo.");
      }
    });
    actions.appendChild(btnEliminar);
    row.appendChild(actions);
    lista.appendChild(row);
  }
}

function actualizarFiltroPreventistas() {
  const select = document.getElementById("prev-filtro-vendedor");
  if (!select) return;
  const valorActual = select.value;
  select.innerHTML = `<option value="">Todos los preventistas</option>`;
  for (const prev of preventistasCache) {
    const opt = document.createElement("option");
    opt.value = prev.uid;
    opt.textContent = prev.nombre || prev.email;
    select.appendChild(opt);
  }
  if (valorActual) select.value = valorActual;
}

function renderPedidosPreventistas() {
  const filtroVendedor = document.getElementById("prev-filtro-vendedor")?.value || "";
  const desde = document.getElementById("prev-filtro-admin-desde")?.value;
  const hasta = document.getElementById("prev-filtro-admin-hasta")?.value;

  let filtrados = pedidosPreventistasCache;
  if (filtroVendedor) filtrados = filtrados.filter(p => p.preventista === filtroVendedor);
  if (desde) filtrados = filtrados.filter(p => {
    const f = p.creadoEn?.toDate ? p.creadoEn.toDate() : null;
    return f && f >= new Date(desde + "T00:00:00");
  });
  if (hasta) filtrados = filtrados.filter(p => {
    const f = p.creadoEn?.toDate ? p.creadoEn.toDate() : null;
    return f && f <= new Date(hasta + "T23:59:59");
  });

  // Stats
  const totalVendido = filtrados.reduce((acc, p) => acc + (p.total || 0), 0);
  const statsEl = document.getElementById("prev-stats-admin");
  if (statsEl) {
    statsEl.innerHTML = `
      <div class="prev-stat" style="background:var(--bg); border-radius:10px; padding:14px; text-align:center;">
        <div style="font-family:var(--font-display); font-size:1.3rem; font-weight:700; color:#1a3a6b;">${filtrados.length}</div>
        <div style="font-size:0.75rem; color:var(--muted);">Pedidos</div>
      </div>
      <div class="prev-stat" style="background:var(--bg); border-radius:10px; padding:14px; text-align:center;">
        <div style="font-family:var(--font-display); font-size:1.1rem; font-weight:700; color:#1a3a6b;">${fmt.format(totalVendido)}</div>
        <div style="font-size:0.75rem; color:var(--muted);">Total vendido</div>
      </div>
    `;
  }

  // Lista
  const lista = document.getElementById("prev-pedidos-admin");
  if (!lista) return;
  lista.innerHTML = "";
  if (filtrados.length === 0) { lista.innerHTML = `<p class="helper-text">No hay pedidos para mostrar.</p>`; return; }

  for (const pedido of filtrados) {
    const card = document.createElement("div"); card.className = "order-card";
    if (pedido.procesado) card.classList.add("order-card--procesado");
    const header = document.createElement("button"); header.type = "button"; header.className = "order-card__header";
    const info = document.createElement("div"); info.className = "order-card__header-info";
    const fecha = pedido.creadoEn?.toDate ? pedido.creadoEn.toDate() : null;
    const fechaStr = fecha ? `${fecha.toLocaleDateString("es-AR")} · ${fecha.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" })}` : "—";
    const prevNombre = preventistasCache.find(p => p.uid === pedido.preventista)?.nombre || pedido.preventistaNombre || "—";
    info.innerHTML = `<span class="order-card__datetime">${fechaStr} · 👤 ${textoSeguro(prevNombre)}</span><span class="order-card__client">${textoSeguro(pedido.clienteNombre || "Sin nombre")} · ${textoSeguro(pedido.clienteWhatsapp)}</span>`;
    header.appendChild(info);
    const total = document.createElement("span"); total.className = "order-card__total"; total.textContent = fmt.format(pedido.total || 0); header.appendChild(total);
    const chevron = document.createElement("span"); chevron.className = "order-card__chevron"; chevron.textContent = "▾"; header.appendChild(chevron);

    const detail = document.createElement("div"); detail.className = "order-card__detail hidden";
    if (pedido.formaPago) { const p = document.createElement("p"); p.className = "helper-text"; p.innerHTML = `<strong>Forma de pago:</strong> ${textoSeguro(pedido.formaPago)}`; detail.appendChild(p); }
    if (pedido.observaciones) { const p = document.createElement("p"); p.className = "helper-text"; p.innerHTML = `<strong>Observaciones:</strong> ${textoSeguro(pedido.observaciones)}`; detail.appendChild(p); }
    const tabla = document.createElement("table"); tabla.className = "order-detail-table";
    tabla.innerHTML = `<thead><tr><th>Producto</th><th>Cant.</th><th>Precio</th><th>Subtotal</th></tr></thead>`;
    const tbody = document.createElement("tbody");
    (pedido.items || []).forEach(it => { const tr = document.createElement("tr"); tr.innerHTML = `<td>${textoSeguro(it.nombre)}</td><td>${textoSeguro(it.cantidad)}</td><td>${fmt.format(it.precioUnitario)}</td><td>${fmt.format(it.subtotal)}</td>`; tbody.appendChild(tr); });
    tabla.appendChild(tbody); detail.appendChild(tabla);

    const acciones = document.createElement("div"); acciones.style.cssText = "display:flex; gap:8px; margin-top:10px;";
    const btnWA = document.createElement("a"); btnWA.className = "btn btn-secondary"; btnWA.textContent = "WhatsApp";
    btnWA.href = `https://wa.me/${pedido.clienteWhatsapp}`; btnWA.target = "_blank"; btnWA.rel = "noopener";
    acciones.appendChild(btnWA);
    const btnEliminar = document.createElement("button"); btnEliminar.type = "button"; btnEliminar.className = "btn btn-danger"; btnEliminar.textContent = "Eliminar";
    btnEliminar.addEventListener("click", async () => {
      if (!confirm(`¿Eliminar el pedido de "${pedido.clienteNombre}"?`)) return;
      try { await deleteDoc(doc(db, "pedidos", pedido.id)); }
      catch (err) { console.error(err); alert("No se pudo eliminar."); }
    });
    acciones.appendChild(btnEliminar);
    detail.appendChild(acciones);

    header.addEventListener("click", () => { detail.classList.toggle("hidden"); chevron.textContent = detail.classList.contains("hidden") ? "▾" : "▴"; });
    card.appendChild(header); card.appendChild(detail); lista.appendChild(card);
  }
}

// Listeners de filtros de equipo
document.getElementById("prev-filtro-vendedor")?.addEventListener("change", renderPedidosPreventistas);
document.getElementById("prev-filtro-admin-desde")?.addEventListener("change", renderPedidosPreventistas);
document.getElementById("prev-filtro-admin-hasta")?.addEventListener("change", renderPedidosPreventistas);

// Iniciar suscripción al loguearse (agregar a la función onAuthStateChanged existente)
// Se llama desde el bloque de onAuthStateChanged

// ============================================================
// AGENDA ADMIN — VER Y GESTIONAR AGENDA DE PREVENTISTAS
// ============================================================

const DIAS_ADMIN = ["Domingo","Lunes","Martes","Miércoles","Jueves","Viernes","Sábado"];
let agendasCache = {}; // preventistaId → { clientes: {...} }
let suscripcionAgendas = null;

function iniciarSuscripcionAgendas() {
  if (suscripcionAgendas) return;
  try {
    suscripcionAgendas = onSnapshot(collection(db, "agenda_preventista"), (snapshot) => {
      agendasCache = {};
      snapshot.docs.forEach(d => {
        const data = d.data();
        agendasCache[data.preventistaId] = { id: d.id, ...data };
      });
      renderAgendaAdmin();
      renderInactivosAdmin();
      actualizarSelectoresAgendaAdmin();
    }, err => console.warn("Sin permiso para agendas:", err.code));
  } catch (err) {
    console.warn("Error iniciando agendas:", err);
  }
}

function actualizarSelectoresAgendaAdmin() {
  ["admin-agenda-preventista","admin-inactivos-preventista"].forEach(id => {
    const sel = document.getElementById(id);
    if (!sel) return;
    const prev = sel.value;
    sel.innerHTML = id === "admin-agenda-preventista"
      ? `<option value="">Seleccioná un preventista</option>`
      : `<option value="">Todos</option>`;
    preventistasCache.forEach(p => {
      const opt = document.createElement("option");
      opt.value = p.uid; opt.textContent = p.nombre || p.email;
      sel.appendChild(opt);
    });
    if (prev) sel.value = prev;
  });
}

function renderAgendaAdmin() {
  const el = document.getElementById("admin-agenda-contenido");
  const prevId = document.getElementById("admin-agenda-preventista")?.value;
  const diaFiltro = document.getElementById("admin-agenda-dia")?.value;
  if (!el || !prevId) { if (el) el.innerHTML = `<p class="helper-text">Seleccioná un preventista.</p>`; return; }

  const agenda = agendasCache[prevId];
  if (!agenda) { el.innerHTML = `<p class="helper-text">Este preventista no tiene agenda configurada todavía.</p>`; return; }

  const clientes = agenda.clientes || {};
  const diasAMostrar = diaFiltro ? [parseInt(diaFiltro)] : [1,2,3,4,5,6];
  el.innerHTML = "";

  diasAMostrar.forEach(dia => {
    const clientesDia = Object.entries(clientes)
      .filter(([, cfg]) => cfg.diaSemana === dia)
      .map(([cid]) => productosCache.find ? null : ({ id: cid })); // buscar en clientes_reparto

    // Buscar clientes de la agenda en clientes_reparto via admin — usamos preventistasCache como proxy
    // Mostramos los datos que tengamos disponibles
    const seccion = document.createElement("div"); seccion.style.marginBottom = "14px;";
    const titulo = document.createElement("p");
    titulo.className = "admin-product-row__name";
    titulo.style.cssText = "font-family:var(--font-display); text-transform:uppercase; color:#1a3a6b; margin:0 0 6px; font-size:0.88rem;";
    titulo.textContent = DIAS_ADMIN[dia];
    seccion.appendChild(titulo);

    const clientesDelDia = Object.entries(clientes).filter(([, cfg]) => cfg.diaSemana === dia);
    if (clientesDelDia.length === 0) {
      const p = document.createElement("p"); p.className = "helper-text"; p.textContent = "Sin clientes asignados."; seccion.appendChild(p);
    } else {
      clientesDelDia.forEach(([cid, cfg]) => {
        const row = document.createElement("div"); row.className = "admin-product-row";
        const info = document.createElement("div"); info.className = "admin-product-row__info";
        info.innerHTML = `<p class="admin-product-row__name">ID: ${cid.slice(0,8)}...</p><p class="admin-product-row__meta">Día base: ${DIAS_ADMIN[cfg.diaSemana] || "—"} · Excepciones: ${(cfg.excepciones||[]).length}</p>`;
        row.appendChild(info);
        seccion.appendChild(row);
      });
    }
    el.appendChild(seccion);
  });
}

async function renderInactivosAdmin() {
  const el = document.getElementById("admin-inactivos-contenido");
  const prevFiltro = document.getElementById("admin-inactivos-preventista")?.value;
  const dias = parseInt(document.getElementById("admin-inactivos-dias")?.value) || 30;
  if (!el) return;

  el.innerHTML = `<p class="helper-text">Calculando...</p>`;

  const fechaLimite = new Date();
  fechaLimite.setDate(fechaLimite.getDate() - dias);

  // Agrupar últimas compras por cliente
  const ultimasCompras = {}; // clienteNombre → { fecha, preventistaNombre }
  pedidosPreventistasCache.forEach(p => {
    const fecha = p.creadoEn?.toDate ? p.creadoEn.toDate() : null;
    if (!fecha) return;
    const nombre = (p.clienteNombre || "").toUpperCase();
    if (!ultimasCompras[nombre] || fecha > ultimasCompras[nombre].fecha) {
      ultimasCompras[nombre] = { fecha, preventistaNombre: p.preventistaNombre || "—" };
    }
  });

  // Filtrar agendas
  const agendasARevisar = prevFiltro
    ? (agendasCache[prevFiltro] ? [agendasCache[prevFiltro]] : [])
    : Object.values(agendasCache);

  const inactivosTodos = [];
  agendasARevisar.forEach(agenda => {
    const prevNombre = preventistasCache.find(p => p.uid === agenda.preventistaId)?.nombre || agenda.preventistaNombre || "—";
    Object.entries(agenda.clientes || {}).forEach(([cid, cfg]) => {
      if (cfg.diaSemana == null) return;
      // No tenemos el nombre del cliente directamente — usamos el ID como referencia
      const ultimaCompra = null; // Sin cruzar con clientes_reparto en el admin por ahora
      inactivosTodos.push({ cid, cfg, prevNombre, ultimaCompra });
    });
  });

  if (inactivosTodos.length === 0) {
    el.innerHTML = `<p class="helper-text">No hay datos de clientes inactivos para mostrar.</p>`; return;
  }

  el.innerHTML = `<p class="helper-text">${inactivosTodos.length} clientes en agenda revisados. Para ver inactividad detallada por nombre, usá el panel del preventista.</p>`;
}

document.getElementById("admin-agenda-preventista")?.addEventListener("change", renderAgendaAdmin);
document.getElementById("admin-agenda-dia")?.addEventListener("change", renderAgendaAdmin);
document.getElementById("btn-admin-buscar-inactivos")?.addEventListener("click", renderInactivosAdmin);
document.getElementById("admin-inactivos-preventista")?.addEventListener("change", renderInactivosAdmin);

// ============================================================
// OBJETIVOS Y COMISIONES
// ============================================================

const TIPOS_OBJETIVO = {
  monto: "Monto total vendido ($)",
  pedidos: "Cantidad de pedidos",
  clientes: "Clientes distintos visitados",
  cobertura: "Cobertura de producto (X unidades en Y clientes distintos)",
};

let objetivosCache = {}; // preventistaId → [{ id, ...datos }]
let suscripcionObjetivos = null;

function iniciarSuscripcionObjetivos() {
  if (suscripcionObjetivos) return;
  try {
    suscripcionObjetivos = onSnapshot(collection(db, "objetivos_preventista"), (snapshot) => {
      objetivosCache = {};
      snapshot.docs.forEach(d => {
        const data = d.data();
        if (!objetivosCache[data.preventistaId]) objetivosCache[data.preventistaId] = [];
        objetivosCache[data.preventistaId].push({ id: d.id, ...data });
      });
      actualizarSelectoresObjetivos();
    }, err => console.warn("Sin permiso para objetivos:", err.code));
  } catch (err) { console.warn(err); }
}

function actualizarSelectoresObjetivos() {
  ["obj-preventista", "resumen-preventista"].forEach(id => {
    const sel = document.getElementById(id);
    if (!sel) return;
    const prev = sel.value;
    sel.innerHTML = id === "obj-preventista"
      ? `<option value="">Seleccioná un preventista</option>`
      : `<option value="">Todos</option>`;
    preventistasCache.forEach(p => {
      const opt = document.createElement("option");
      opt.value = p.uid; opt.textContent = p.nombre || p.email;
      sel.appendChild(opt);
    });
    if (prev) sel.value = prev;
  });
}

// Renderizar filas de objetivos editables
function crearFilaObjetivo(obj = {}) {
  const fila = document.createElement("div");
  fila.className = "obj-fila";
  fila.style.cssText = "background:var(--bg); border:1px solid var(--border); border-radius:10px; padding:14px; margin-bottom:12px;";

  // Tipo de objetivo
  const tipoWrap = document.createElement("div"); tipoWrap.className = "field";
  const tipoLabel = document.createElement("label"); tipoLabel.textContent = "Tipo de objetivo"; tipoWrap.appendChild(tipoLabel);
  const tipoSel = document.createElement("select"); tipoSel.className = "obj-tipo";
  tipoSel.style.cssText = "width:100%; padding:8px 10px; border:1px solid var(--border); border-radius:8px; font-size:0.88rem;";
  Object.entries(TIPOS_OBJETIVO).forEach(([val, label]) => {
    const opt = document.createElement("option"); opt.value = val; opt.textContent = label;
    if (obj.tipo === val) opt.selected = true;
    tipoSel.appendChild(opt);
  });
  tipoWrap.appendChild(tipoSel); fila.appendChild(tipoWrap);

  // Campos extra para cobertura (producto + clientes mínimos)
  const coberturaExtra = document.createElement("div"); coberturaExtra.className = "cobertura-extra";
  coberturaExtra.style.display = obj.tipo === "cobertura" ? "block" : "none";

  const productoWrap = document.createElement("div"); productoWrap.className = "field";
  const productoLabel = document.createElement("label"); productoLabel.textContent = "Producto a cubrir"; productoWrap.appendChild(productoLabel);
  const productoInput = document.createElement("input"); productoInput.type = "text";
  productoInput.className = "obj-producto"; productoInput.placeholder = "Nombre exacto del producto";
  productoInput.value = obj.producto || "";
  productoInput.style.cssText = "width:100%; padding:8px 10px; border:1px solid var(--border); border-radius:8px; font-size:0.88rem; box-sizing:border-box;";
  productoWrap.appendChild(productoInput); coberturaExtra.appendChild(productoWrap);

  const clientesMinWrap = document.createElement("div"); clientesMinWrap.className = "field";
  const clientesMinLabel = document.createElement("label"); clientesMinLabel.textContent = "Clientes distintos mínimos donde se venda ese producto"; clientesMinWrap.appendChild(clientesMinLabel);
  const clientesMinInput = document.createElement("input"); clientesMinInput.type = "number";
  clientesMinInput.className = "obj-clientes-min"; clientesMinInput.placeholder = "Ej: 5"; clientesMinInput.min = "1";
  clientesMinInput.value = obj.clientesMin || "";
  clientesMinInput.style.cssText = "width:100%; padding:8px 10px; border:1px solid var(--border); border-radius:8px; font-size:0.88rem; box-sizing:border-box;";
  clientesMinWrap.appendChild(clientesMinInput); coberturaExtra.appendChild(clientesMinWrap);

  fila.appendChild(coberturaExtra);

  // Mostrar/ocultar campos de cobertura según el tipo seleccionado
  tipoSel.addEventListener("change", () => {
    coberturaExtra.style.display = tipoSel.value === "cobertura" ? "block" : "none";
  });

  // Meta
  const metaWrap = document.createElement("div"); metaWrap.className = "field";
  const metaLabel = document.createElement("label"); metaLabel.textContent = "Meta a alcanzar"; metaWrap.appendChild(metaLabel);
  const metaInput = document.createElement("input"); metaInput.type = "number"; metaInput.className = "obj-meta";
  metaInput.min = "0"; metaInput.placeholder = "Ej: 500000";
  metaInput.value = obj.meta || "";
  metaInput.style.cssText = "width:100%; padding:8px 10px; border:1px solid var(--border); border-radius:8px; font-size:0.88rem; box-sizing:border-box;";
  metaWrap.appendChild(metaInput); fila.appendChild(metaWrap);

  // Escalones de comisión
  const escLabel = document.createElement("label");
  escLabel.textContent = "Escalones de comisión (% sobre monto vendido del período)";
  escLabel.style.cssText = "display:block; font-weight:600; font-size:0.85rem; margin-bottom:6px;";
  fila.appendChild(escLabel);

  const escContainer = document.createElement("div"); escContainer.className = "obj-escalones";
  const escalones = obj.escalones || [{ desde: 0, hasta: null, porcentaje: 1 }];
  escalones.forEach(esc => agregarEscalon(escContainer, esc));
  fila.appendChild(escContainer);

  const btnEsc = document.createElement("button"); btnEsc.type = "button"; btnEsc.className = "btn btn-secondary";
  btnEsc.textContent = "+ Agregar escalón"; btnEsc.style.cssText = "font-size:0.78rem; padding:5px 10px; margin-bottom:8px;";
  btnEsc.addEventListener("click", () => agregarEscalon(escContainer));
  fila.appendChild(btnEsc);

  // Botón quitar objetivo
  const btnQuitar = document.createElement("button"); btnQuitar.type = "button"; btnQuitar.className = "btn btn-danger";
  btnQuitar.textContent = "Quitar objetivo"; btnQuitar.style.cssText = "font-size:0.78rem; padding:5px 10px;";
  btnQuitar.addEventListener("click", () => fila.remove());
  fila.appendChild(btnQuitar);

  return fila;
}

function agregarEscalon(container, esc = {}) {
  const row = document.createElement("div");
  row.style.cssText = "display:flex; gap:6px; margin-bottom:6px; align-items:center; flex-wrap:wrap;";

  const desdeInput = document.createElement("input"); desdeInput.type = "number"; desdeInput.className = "esc-desde";
  desdeInput.placeholder = "Desde (%)"; desdeInput.value = esc.desde ?? ""; desdeInput.min = "0";
  desdeInput.style.cssText = "width:90px; padding:6px 8px; border:1px solid var(--border); border-radius:6px; font-size:0.82rem;";

  const hastaInput = document.createElement("input"); hastaInput.type = "number"; hastaInput.className = "esc-hasta";
  hastaInput.placeholder = "Hasta (vacío=sin límite)"; hastaInput.value = esc.hasta ?? "";
  hastaInput.style.cssText = "flex:1; min-width:80px; padding:6px 8px; border:1px solid var(--border); border-radius:6px; font-size:0.82rem;";

  const pctInput = document.createElement("input"); pctInput.type = "number"; pctInput.className = "esc-porcentaje";
  pctInput.placeholder = "% comisión"; pctInput.value = esc.porcentaje ?? ""; pctInput.min = "0"; pctInput.step = "0.1";
  pctInput.style.cssText = "width:100px; padding:6px 8px; border:1px solid var(--border); border-radius:6px; font-size:0.82rem;";

  const pctLabel = document.createElement("span"); pctLabel.textContent = "%";
  pctLabel.style.cssText = "font-size:0.82rem; color:var(--muted);";

  const btnQ = document.createElement("button"); btnQ.type = "button"; btnQ.textContent = "✕";
  btnQ.style.cssText = "background:none; border:none; color:var(--danger); cursor:pointer; font-size:0.9rem; padding:0 4px;";
  btnQ.addEventListener("click", () => row.remove());

  row.appendChild(desdeInput); row.appendChild(hastaInput); row.appendChild(pctInput); row.appendChild(pctLabel); row.appendChild(btnQ);
  container.appendChild(row);
}

document.getElementById("btn-agregar-objetivo")?.addEventListener("click", () => {
  const lista = document.getElementById("obj-lista-objetivos");
  if (!lista) return;
  if (lista.children.length >= 4) { alert("Máximo 4 objetivos por período."); return; }
  lista.appendChild(crearFilaObjetivo());
});

// Guardar objetivos
document.getElementById("btn-guardar-objetivos")?.addEventListener("click", async () => {
  const errEl = document.getElementById("obj-error");
  const okEl = document.getElementById("obj-ok");
  errEl.textContent = ""; okEl.classList.add("hidden");

  const prevId = document.getElementById("obj-preventista")?.value;
  const periodoNombre = document.getElementById("obj-periodo-nombre")?.value.trim();
  const desde = document.getElementById("obj-desde")?.value;
  const hasta = document.getElementById("obj-hasta")?.value;

  if (!prevId) { errEl.textContent = "Seleccioná un preventista."; return; }
  if (!periodoNombre || !desde || !hasta) { errEl.textContent = "Completá el nombre del período y las fechas."; return; }

  const filas = document.querySelectorAll("#obj-lista-objetivos .obj-fila");
  if (filas.length === 0) { errEl.textContent = "Agregá al menos un objetivo."; return; }

  const objetivos = [];
  let valido = true;
  filas.forEach(fila => {
    const tipo = fila.querySelector(".obj-tipo")?.value;
    const meta = parseFloat(fila.querySelector(".obj-meta")?.value);
    const producto = fila.querySelector(".obj-producto")?.value.trim() || "";
    const clientesMin = parseInt(fila.querySelector(".obj-clientes-min")?.value) || 0;
    if (!tipo || isNaN(meta)) { valido = false; return; }
    if (tipo === "cobertura" && !producto) { valido = false; return; }

    const escalones = [];
    fila.querySelectorAll(".obj-escalones > div").forEach(row => {
      const desde = parseFloat(row.querySelector(".esc-desde")?.value) || 0;
      const hastaVal = row.querySelector(".esc-hasta")?.value;
      const pct = parseFloat(row.querySelector(".esc-porcentaje")?.value);
      if (!isNaN(pct)) escalones.push({ desde, hasta: hastaVal ? parseFloat(hastaVal) : null, porcentaje: pct });
    });
    objetivos.push({ tipo, meta, escalones, producto: producto || null, clientesMin: clientesMin || null });
  });

  if (!valido) { errEl.textContent = "Completá todos los campos de los objetivos."; return; }

  const btn = document.getElementById("btn-guardar-objetivos");
  btn.disabled = true; btn.textContent = "Guardando…";

  try {
    const prevNombre = preventistasCache.find(p => p.uid === prevId)?.nombre || "";
    await addDoc(collection(db, "objetivos_preventista"), {
      preventistaId: prevId, preventistaNombre: prevNombre,
      periodoNombre, desde, hasta, objetivos,
      creadoEn: serverTimestamp(),
    });
    okEl.classList.remove("hidden");
    setTimeout(() => okEl.classList.add("hidden"), 3000);
    document.getElementById("obj-lista-objetivos").innerHTML = "";
    document.getElementById("obj-periodo-nombre").value = "";
    document.getElementById("obj-desde").value = "";
    document.getElementById("obj-hasta").value = "";
  } catch (err) {
    console.error(err); errEl.textContent = "No se pudo guardar. Intentá de nuevo.";
  } finally {
    btn.disabled = false; btn.textContent = "Guardar objetivos del período";
  }
});

// Resumen de ventas y cálculo de comisiones
document.getElementById("btn-calcular-resumen")?.addEventListener("click", calcularResumenVentas);

function calcularResumenVentas() {
  const el = document.getElementById("resumen-ventas-contenido");
  const prevFiltro = document.getElementById("resumen-preventista")?.value;
  const desde = document.getElementById("resumen-desde")?.value;
  const hasta = document.getElementById("resumen-hasta")?.value;
  if (!el) return;

  if (!desde || !hasta) { el.innerHTML = `<p class="helper-text">Seleccioná un rango de fechas.</p>`; return; }

  const fechaDesde = new Date(desde + "T00:00:00");
  const fechaHasta = new Date(hasta + "T23:59:59");

  // Filtrar pedidos
  let pedidos = pedidosPreventistasCache.filter(p => {
    const f = p.creadoEn?.toDate ? p.creadoEn.toDate() : (p.creadoEn?.seconds ? new Date(p.creadoEn.seconds * 1000) : null);
    return f && f >= fechaDesde && f <= fechaHasta;
  });
  if (prevFiltro) pedidos = pedidos.filter(p => p.preventista === prevFiltro);

  if (pedidos.length === 0) { el.innerHTML = `<p class="helper-text">No hay pedidos en ese período.</p>`; return; }

  // Agrupar por preventista
  const porPreventista = {};
  pedidos.forEach(p => {
    const uid = p.preventista;
    const nombre = preventistasCache.find(pr => pr.uid === uid)?.nombre || p.preventistaNombre || uid;
    if (!porPreventista[uid]) porPreventista[uid] = { nombre, pedidos: [], total: 0, clientes: new Set(), productos: {} };
    porPreventista[uid].pedidos.push(p);
    porPreventista[uid].total += p.total || 0;
    porPreventista[uid].clientes.add((p.clienteNombre || "").toUpperCase());
    (p.items || []).forEach(it => {
      if (!porPreventista[uid].productos[it.nombre]) porPreventista[uid].productos[it.nombre] = 0;
      porPreventista[uid].productos[it.nombre] += it.cantidad;
    });
  });

  el.innerHTML = "";
  Object.entries(porPreventista).forEach(([uid, datos]) => {
    const seccion = document.createElement("div");
    seccion.style.cssText = "background:var(--bg); border-radius:12px; padding:18px; margin-bottom:16px; border:1px solid var(--border);";

    // Header
    const titulo = document.createElement("h3");
    titulo.style.cssText = "font-family:var(--font-display); color:#1a3a6b; text-transform:uppercase; margin:0 0 14px; font-size:1rem;";
    titulo.textContent = datos.nombre; seccion.appendChild(titulo);

    // Stats
    const stats = document.createElement("div");
    stats.style.cssText = "display:grid; grid-template-columns:repeat(auto-fit,minmax(130px,1fr)); gap:10px; margin-bottom:14px;";
    [
      { label: "Total vendido", valor: fmt.format(datos.total) },
      { label: "Pedidos", valor: datos.pedidos.length },
      { label: "Clientes distintos", valor: datos.clientes.size },
    ].forEach(s => {
      const card = document.createElement("div");
      card.style.cssText = "background:var(--surface); border-radius:8px; padding:10px; text-align:center;";
      card.innerHTML = `<div style="font-family:var(--font-display); font-size:1.1rem; font-weight:700; color:#1a3a6b;">${s.valor}</div><div style="font-size:0.72rem; color:var(--muted);">${s.label}</div>`;
      stats.appendChild(card);
    });
    seccion.appendChild(stats);

    // Calcular comisiones según objetivos del período
    const objetivosPreventista = (objetivosCache[uid] || []).filter(obj => obj.desde <= hasta && obj.hasta >= desde);
    if (objetivosPreventista.length > 0) {
      const objetivoActivo = objetivosPreventista[objetivosPreventista.length - 1]; // El más reciente
      const tituloObj = document.createElement("p");
      tituloObj.style.cssText = "font-weight:700; font-size:0.85rem; margin:0 0 8px;";
      tituloObj.textContent = `Período: ${objetivoActivo.periodoNombre || "—"}`; seccion.appendChild(tituloObj);

      let comisionTotal = 0;
      objetivoActivo.objetivos?.forEach(obj => {
        let actual = 0;
        if (obj.tipo === "monto") actual = datos.total;
        else if (obj.tipo === "pedidos") actual = datos.pedidos.length;
        else if (obj.tipo === "clientes") actual = datos.clientes.size;
        else if (obj.tipo === "cobertura" && obj.producto) {
          // Contar clientes distintos que compraron ese producto
          const clientesConProducto = new Set();
          datos.pedidos.forEach(p => {
            const tieneProducto = (p.items || []).some(it =>
              it.nombre.toLowerCase().includes(obj.producto.toLowerCase())
            );
            if (tieneProducto) clientesConProducto.add((p.clienteNombre || "").toUpperCase());
          });
          actual = clientesConProducto.size;
        }
        const pct = calcularPorcentajeEscalon(actual, obj.meta, obj.escalones);
        const comisionObj = Math.round(datos.total * pct / 100 * 100) / 100;
        comisionTotal += comisionObj;

        const filaObj = document.createElement("div");
        filaObj.style.cssText = "display:flex; justify-content:space-between; align-items:center; padding:6px 0; border-bottom:1px solid var(--border); font-size:0.82rem;";
        const cumple = actual >= obj.meta;
        const labelTipo = obj.tipo === "cobertura" && obj.producto
          ? `Cobertura: ${obj.producto} (mín. ${obj.clientesMin || 1} clientes)`
          : (TIPOS_OBJETIVO[obj.tipo] || obj.tipo);
        filaObj.innerHTML = `
          <span>${textoSeguro(labelTipo)}</span>
          <span>${actual} / ${obj.meta} ${cumple ? "✓" : ""}</span>
          <span style="color:${cumple ? "#2d7a4f" : "var(--muted)"};">${pct}% → ${fmt.format(comisionObj)}</span>
        `;
        seccion.appendChild(filaObj);
      });

      const totalComision = document.createElement("div");
      totalComision.style.cssText = "margin-top:10px; padding:10px; background:#e3f2e1; border-radius:8px; display:flex; justify-content:space-between; font-weight:700;";
      totalComision.innerHTML = `<span>Comisión total estimada</span><span style="color:#2d7a4f;">${fmt.format(comisionTotal)}</span>`;
      seccion.appendChild(totalComision);
    }

    // Top 5 productos
    const topProductos = Object.entries(datos.productos).sort((a, b) => b[1] - a[1]).slice(0, 5);
    if (topProductos.length > 0) {
      const tituloTop = document.createElement("p");
      tituloTop.style.cssText = "font-weight:700; font-size:0.82rem; margin:12px 0 6px;";
      tituloTop.textContent = "Productos más vendidos:"; seccion.appendChild(tituloTop);
      topProductos.forEach(([nombre, cant]) => {
        const row = document.createElement("div");
        row.style.cssText = "display:flex; justify-content:space-between; font-size:0.78rem; padding:3px 0; border-bottom:1px solid var(--border);";
        row.innerHTML = `<span>${textoSeguro(nombre)}</span><span>${fmtCantidad(cant)} unid.</span>`;
        seccion.appendChild(row);
      });
    }
    el.appendChild(seccion);
  });
}

function calcularPorcentajeEscalon(actual, meta, escalones) {
  if (!escalones || escalones.length === 0) return 0;
  const pct = meta > 0 ? (actual / meta) * 100 : 0;
  const ordenados = [...escalones].sort((a, b) => b.desde - a.desde);
  for (const esc of ordenados) {
    if (pct >= esc.desde && (esc.hasta === null || pct <= esc.hasta)) return esc.porcentaje;
  }
  return 0;
}

document.getElementById("resumen-preventista")?.addEventListener("change", calcularResumenVentas);
document.getElementById("resumen-desde")?.addEventListener("change", calcularResumenVentas);
document.getElementById("resumen-hasta")?.addEventListener("change", calcularResumenVentas);


// ---------- Exportar productos a Excel ----------
function cargarExcelJS() {
  if (window.ExcelJS) return Promise.resolve(window.ExcelJS);
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js";
    s.onload = () => resolve(window.ExcelJS);
    s.onerror = () => reject(new Error("No se pudo cargar la librería de Excel"));
    document.head.appendChild(s);
  });
}

async function descargarImagen(url) {
  try {
    const r = await fetch(url, { mode: "cors" });
    if (!r.ok) return null;
    const blob = await r.blob();
    const buf = await blob.arrayBuffer();
    const t = (blob.type || "").toLowerCase();
    const ext = t.includes("png") ? "png" : t.includes("jpeg") || t.includes("jpg") ? "jpeg" : t.includes("gif") ? "gif" : null;
    return ext ? { buf, ext } : null;
  } catch (e) {
    return null;
  }
}

document.getElementById("btn-exportar-productos")?.addEventListener("click", async () => {
  const btn = document.getElementById("btn-exportar-productos");
  const estado = document.getElementById("exportar-estado");
  if (!productosCache.length) {
    estado.textContent = "No hay productos para exportar.";
    return;
  }
  btn.disabled = true;
  try {
    estado.textContent = "Preparando Excel…";
    const ExcelJS = await cargarExcelJS();
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Productos");
    ws.columns = [
      { header: "Foto", key: "foto", width: 14 },
      { header: "Código", key: "codigo", width: 14 },
      { header: "Nombre", key: "nombre", width: 38 },
      { header: "Categoría", key: "categoria", width: 22 },
      { header: "Precio", key: "precio", width: 12 },
      { header: "En stock", key: "enStock", width: 10 },
      { header: "Promo", key: "promo", width: 8 },
      { header: "Precio promo", key: "precioPromo", width: 13 },
      { header: "Texto promo", key: "promoTexto", width: 28 },
      { header: "Fraccionable", key: "fraccionable", width: 13 },
      { header: "Destacado", key: "destacado", width: 11 },
      { header: "Mínimo compra", key: "minimoCompra", width: 14 },
      { header: "Escalón 1 (cant.)", key: "c1", width: 14 },
      { header: "Escalón 1 (precio)", key: "p1", width: 14 },
      { header: "Escalón 2 (cant.)", key: "c2", width: 14 },
      { header: "Escalón 2 (precio)", key: "p2", width: 14 },
      { header: "Escalón 3 (cant.)", key: "c3", width: 14 },
      { header: "Escalón 3 (precio)", key: "p3", width: 14 },
      { header: "Orden", key: "orden", width: 8 },
      { header: "URL imagen", key: "imagenUrl", width: 50 },
    ];
    ws.getRow(1).font = { bold: true };
    ws.views = [{ state: "frozen", ySplit: 1 }];
    const si = (v) => (v ? "Sí" : "No");
    const lista = [...productosCache].sort(
      (a, b) => (a.categoria || "").localeCompare(b.categoria || "") || (a.orden ?? 0) - (b.orden ?? 0)
    );
    let i = 0;
    let sinFoto = 0;
    for (const p of lista) {
      i++;
      estado.textContent = `Procesando ${i} de ${lista.length}…`;
      const v = Array.isArray(p.preciosVolumen) ? p.preciosVolumen : [];
      const row = ws.addRow({
        codigo: p.codigo || "",
        nombre: p.nombre || "",
        categoria: p.categoria || "",
        precio: p.precio ?? "",
        enStock: si(p.enStock !== false),
        promo: si(p.promo),
        precioPromo: p.precioPromo ?? "",
        promoTexto: p.promoTexto || "",
        fraccionable: si(p.fraccionable),
        destacado: si(p.destacado),
        minimoCompra: p.minimoCompra ?? "",
        c1: v[0]?.cantidad ?? "", p1: v[0]?.precio ?? "",
        c2: v[1]?.cantidad ?? "", p2: v[1]?.precio ?? "",
        c3: v[2]?.cantidad ?? "", p3: v[2]?.precio ?? "",
        orden: p.orden ?? "",
        imagenUrl: p.imagenUrl || "",
      });
      row.alignment = { vertical: "middle" };
      row.height = 70;
      if (p.imagenUrl) {
        const img = await descargarImagen(p.imagenUrl);
        if (img) {
          const id = wb.addImage({ buffer: img.buf, extension: img.ext });
          ws.addImage(id, { tl: { col: 0.1, row: row.number - 1 + 0.05 }, ext: { width: 85, height: 85 }, editAs: "oneCell" });
        } else {
          sinFoto++;
          row.getCell("foto").value = { text: "Ver foto", hyperlink: p.imagenUrl };
        }
      }
    }
    estado.textContent = "Generando archivo…";
    const buffer = await wb.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `catalogo-productos-${new Date().toISOString().slice(0, 10)}.xlsx`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    estado.textContent = `✅ ${lista.length} productos exportados.` + (sinFoto ? ` ${sinFoto} fotos no se pudieron incrustar (quedó el link).` : "");
  } catch (e) {
    console.error(e);
    estado.textContent = "Error al exportar: " + e.message;
  } finally {
    btn.disabled = false;
  }
});


// ---------- Reporte de productos vendidos por período ----------
function datosReporteProductos() {
  const desde = document.getElementById("rep-desde")?.value;
  const hasta = document.getElementById("rep-hasta")?.value;
  const origen = document.getElementById("rep-origen")?.value;
  if (!desde || !hasta) return { error: "Seleccioná las fechas Desde y Hasta." };
  const fd = new Date(desde + "T00:00:00");
  const fh = new Date(hasta + "T23:59:59");
  const mapa = {};
  let nPedidos = 0, totalGeneral = 0;
  pedidosCache.forEach((p) => {
    const f = p.creadoEn?.toDate ? p.creadoEn.toDate() : p.creadoEn?.seconds ? new Date(p.creadoEn.seconds * 1000) : null;
    if (!f || f < fd || f > fh) return;
    if (origen === "web" && p.preventista) return;
    if (origen === "prev" && !p.preventista) return;
    nPedidos++;
    (p.items || []).forEach((it) => {
      const key = it.productoId || it.nombre;
      const prod = productosCache.find((x) => x.id === it.productoId);
      if (!mapa[key]) mapa[key] = { nombre: it.nombre, codigo: prod?.codigo || "", categoria: prod?.categoria || "", cantidad: 0, importe: 0, pedidos: 0 };
      mapa[key].cantidad += it.cantidad || 0;
      const imp = it.subtotal != null ? it.subtotal : (it.precioUnitario || 0) * (it.cantidad || 0);
      mapa[key].importe += imp;
      mapa[key].pedidos += 1;
      totalGeneral += imp;
    });
  });
  const filas = Object.values(mapa).sort((a, b) => b.cantidad - a.cantidad);
  return { filas, nPedidos, totalGeneral, desde, hasta };
}

function renderReporteProductos() {
  const el = document.getElementById("rep-contenido");
  if (!el) return null;
  const d = datosReporteProductos();
  if (d.error) { el.innerHTML = `<p class="helper-text">${d.error}</p>`; return null; }
  if (!d.filas.length) { el.innerHTML = `<p class="helper-text">No hay ventas en ese período.</p>`; return d; }
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  el.innerHTML = `
    <p class="helper-text" style="margin-top:12px;"><strong>${d.nPedidos}</strong> pedidos · <strong>${d.filas.length}</strong> productos · Total <strong>${fmt.format(d.totalGeneral)}</strong></p>
    <div style="overflow-x:auto;">
    <table style="width:100%; border-collapse:collapse; font-size:0.9rem;">
      <thead><tr style="text-align:left; border-bottom:2px solid var(--border);">
        <th style="padding:6px;">Producto</th><th style="padding:6px;">Categoría</th>
        <th style="padding:6px; text-align:right;">Cantidad</th><th style="padding:6px; text-align:right;">Importe</th><th style="padding:6px; text-align:right;">Pedidos</th>
      </tr></thead>
      <tbody>${d.filas.map((r) => `<tr style="border-bottom:1px solid var(--border);">
        <td style="padding:6px;">${esc(r.nombre)}</td><td style="padding:6px;">${esc(r.categoria)}</td>
        <td style="padding:6px; text-align:right;">${r.cantidad}</td><td style="padding:6px; text-align:right;">${fmt.format(r.importe)}</td><td style="padding:6px; text-align:right;">${r.pedidos}</td></tr>`).join("")}
      </tbody></table></div>`;
  return d;
}

document.getElementById("btn-rep-calcular")?.addEventListener("click", renderReporteProductos);

document.getElementById("btn-rep-excel")?.addEventListener("click", async () => {
  const d = renderReporteProductos();
  if (!d || !d.filas.length) return;
  const btn = document.getElementById("btn-rep-excel");
  btn.disabled = true;
  try {
    const ExcelJS = await cargarExcelJS();
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Productos vendidos");
    ws.columns = [
      { header: "Código", key: "codigo", width: 14 },
      { header: "Producto", key: "nombre", width: 40 },
      { header: "Categoría", key: "categoria", width: 22 },
      { header: "Cantidad vendida", key: "cantidad", width: 16 },
      { header: "Importe", key: "importe", width: 16, style: { numFmt: '"$"#,##0.00' } },
      { header: "Cant. de pedidos", key: "pedidos", width: 16 },
    ];
    ws.getRow(1).font = { bold: true };
    d.filas.forEach((r) => ws.addRow(r));
    const t = ws.addRow({ nombre: "TOTAL", importe: d.totalGeneral });
    t.font = { bold: true };
    t.getCell("importe").numFmt = '"$"#,##0.00';
    const buffer = await wb.xlsx.writeBuffer();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
    a.download = `productos-vendidos-${d.desde}_a_${d.hasta}.xlsx`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  } catch (e) {
    console.error(e);
    document.getElementById("rep-contenido").insertAdjacentHTML("afterbegin", `<p class="error-text">Error al exportar: ${e.message}</p>`);
  } finally { btn.disabled = false; }
});
