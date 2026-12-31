// Ingreso de clientes. Solo se carga cuando PRECIOS_SOLO_CLIENTES está activado.
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signInWithPopup,
  GoogleAuthProvider, sendEmailVerification, sendPasswordResetEmail, signOut, reload,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { doc, onSnapshot } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getFunctions, httpsCallable } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-functions.js";

const ERRORES = {
  "auth/email-already-in-use": "Ya hay una cuenta con ese email. Ingresá con tu contraseña.",
  "auth/invalid-credential": "El email o la contraseña no coinciden.",
  "auth/user-not-found": "El email o la contraseña no coinciden.",
  "auth/wrong-password": "El email o la contraseña no coinciden.",
  "auth/popup-blocked": "El navegador bloqueó la ventana de Google. Permitila o ingresá con tu email.",
  "auth/too-many-requests": "Hubo muchos intentos. Esperá unos minutos.",
  "auth/network-request-failed": "No hay conexión. Probá de nuevo.",
};
const SILENCIOSOS = ["auth/popup-closed-by-user", "auth/cancelled-popup-request"];

function crear(etiqueta, props = {}, ...hijos) {
  const el = Object.assign(document.createElement(etiqueta), props);
  el.append(...hijos.filter(Boolean));
  return el;
}
const boton = (texto, alTocar, clase = "btn btn-secondary") => crear("button", { type: "button", className: clase, textContent: texto, onclick: alTocar });
function campo(etiqueta, props) {
  const input = crear("input", { required: true, ...props });
  return [crear("label", { className: "cuenta-campo" }, etiqueta, input), input];
}

// alCambiar recibe la cuenta asignada a un cliente, o null si todavía no puede ver precios.
export function iniciarCuenta(app, db, enlaceWhatsApp, alCambiar) {
  const auth = getAuth(app);
  auth.languageCode = "es";
  const registrar = httpsCallable(getFunctions(app, "southamerica-east1"), "registrarCuenta");
  const barra = document.getElementById("cuenta-barra");
  const dialogo = document.getElementById("cuenta-dialogo");
  let cuenta = null, dejarDeSeguir = null, modo = "ingresar", asignada;
  dialogo.addEventListener("close", () => { modo = "ingresar"; dialogo.replaceChildren(); });

  const avisar = (c) => { if (asignada !== (c?.clienteId ?? null)) { asignada = c?.clienteId ?? null; alCambiar(c); } };
  const salir = () => signOut(auth);

  function formulario(titulo, texto, campos, accion, textoBoton, otros = []) {
    const error = crear("p", { className: "error-text" });
    const enviar = crear("button", { type: "submit", className: "btn btn-primary btn-block", textContent: textoBoton });
    const correr = async (f) => {
      error.textContent = ""; enviar.disabled = true;
      try { const aviso = await f(); if (aviso) error.textContent = aviso; }
      catch (e) { if (!SILENCIOSOS.includes(e.code)) error.textContent = ERRORES[e.code] || (e.code?.startsWith("functions/") && e.code !== "functions/internal" ? e.message : "No se pudo completar. Probá de nuevo."); }
      finally { enviar.disabled = false; }
    };
    const form = crear("form", { onsubmit: (e) => { e.preventDefault(); correr(accion); } }, ...campos, error, enviar);
    dialogo.replaceChildren(crear("div", { className: "cuenta-dialogo__cabecera" }, crear("h2", { textContent: titulo }), boton("Cerrar", () => dialogo.close(), "icon-btn")),
      texto && crear("p", { className: "helper-text", textContent: texto }), ...otros.map((o) => o(correr)), form);
  }

  function mostrarIngreso() {
    const [lEmail, email] = campo("Email", { type: "email", autocomplete: "email" });
    const [lClave, clave] = campo("Contraseña", { type: "password", autocomplete: modo === "registrar" ? "new-password" : "current-password" });
    const cambiar = (m) => () => { modo = m; mostrarIngreso(); };
    const google = (correr) => boton("Continuar con Google", () => correr(async () => { await signInWithPopup(auth, new GoogleAuthProvider()); }), "btn btn-secondary btn-block");
    if (modo === "ingresar") formulario("Ingresar", "Los precios y las ofertas se ven con tu cuenta de cliente.", [lEmail, lClave], async () => { await signInWithEmailAndPassword(auth, email.value.trim(), clave.value); }, "Ingresar", [google]);
    if (modo === "registrar") formulario("Crear cuenta", "Después la revisamos y te habilitamos los precios.", [lEmail, lClave], async () => {
      if (clave.value.length < 8) return "La contraseña necesita al menos 8 caracteres.";
      const c = await createUserWithEmailAndPassword(auth, email.value.trim(), clave.value); await sendEmailVerification(c.user);
    }, "Crear cuenta", [google]);
    if (modo === "recuperar") formulario("Recuperar contraseña", "", [lEmail], async () => {
      await sendPasswordResetEmail(auth, email.value.trim()).catch((e) => { if (e.code !== "auth/user-not-found") throw e; });
      return "Si ese email tiene cuenta, te llega un enlace para cambiar la contraseña.";
    }, "Enviar enlace");
    dialogo.append(crear("div", { className: "cuenta-dialogo__otros" },
      modo !== "ingresar" && boton("Ya tengo cuenta", cambiar("ingresar"), "cuenta-enlace"),
      modo === "ingresar" && boton("Quiero una cuenta", cambiar("registrar"), "cuenta-enlace"),
      modo === "ingresar" && boton("Olvidé mi contraseña", cambiar("recuperar"), "cuenta-enlace")));
  }

  function mostrarDatos(user) {
    const [lNombre, nombre] = campo("Nombre o negocio", { value: user.displayName || "" });
    const [lTel, tel] = campo("Teléfono con característica", { type: "tel" });
    const [lCuit, cuit] = campo("CUIT (opcional)", { inputMode: "numeric", required: false });
    formulario("Contanos quién sos", "Así te encontramos entre nuestros clientes.", [lNombre, lTel, lCuit], async () => { await registrar({ nombre: nombre.value, telefono: tel.value, cuit: cuit.value }); dialogo.close(); }, "Enviar");
  }
  function mostrarVerificar(user) {
    formulario("Confirmá tu email", `Te mandamos un enlace a ${user.email}. Abrilo y después tocá «Ya lo confirmé».`, [], async () => {
      await reload(user);
      if (!user.emailVerified) return "Todavía no figura confirmado. Revisá también el correo no deseado.";
      await user.getIdToken(true); pintar();
    }, "Ya lo confirmé", [(correr) => boton("Mandar de nuevo", () => correr(async () => { await sendEmailVerification(user); return "Te lo mandamos de nuevo."; }), "cuenta-enlace")]);
  }

  function abrir() {
    const user = auth.currentUser;
    if (user && cuenta) return;
    if (!user) mostrarIngreso(); else if (!user.emailVerified) mostrarVerificar(user); else mostrarDatos(user);
    if (!dialogo.open) dialogo.showModal();
  }
  function pintar() {
    const user = auth.currentUser;
    let texto, acciones;
    if (!user) { texto = "Ingresá con tu cuenta de cliente para ver precios y ofertas."; acciones = [boton("Ingresar", abrir, "btn btn-primary")]; }
    else if (cuenta?.estado === "vinculada") { texto = `Hola, ${cuenta.nombre}`; acciones = [boton("Salir", salir)]; }
    else if (cuenta?.estado === "pendiente") { texto = "Estamos revisando tu cuenta. Cuando la confirmemos vas a ver los precios."; acciones = [boton("Salir", salir)]; }
    else if (cuenta) { texto = "No pudimos activar tu cuenta. Escribinos por WhatsApp y lo resolvemos."; acciones = [boton("Salir", salir)]; }
    else { texto = user.emailVerified ? "Falta un paso para pedir tu cuenta." : "Confirmá tu email para seguir."; acciones = [boton("Completar", abrir, "btn btn-primary"), boton("Salir", salir)]; }
    if (cuenta?.estado !== "vinculada") acciones.push(crear("a", { className: "btn btn-secondary", href: enlaceWhatsApp, target: "_blank", rel: "noopener", textContent: "Consultar por WhatsApp" }));
    barra.replaceChildren(crear("span", { textContent: texto }), crear("div", { className: "cuenta-barra__acciones" }, ...acciones));
    barra.classList.remove("hidden");
    if (dialogo.open) { if (cuenta) dialogo.close(); else abrir(); }
  }

  onAuthStateChanged(auth, (user) => {
    dejarDeSeguir?.(); dejarDeSeguir = null; cuenta = null;
    if (!user) { avisar(null); pintar(); return; }
    dejarDeSeguir = onSnapshot(doc(db, "cuentas_clientes", user.uid), (s) => {
      cuenta = s.exists() ? s.data() : null;
      avisar(cuenta?.estado === "vinculada" ? cuenta : null);
      pintar();
    }, () => { cuenta = null; avisar(null); pintar(); });
  });
  return { abrir };
}
