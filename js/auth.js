// =============================================================
// auth.js — Lógica de inicio de sesión con Google Identity Services
//
// DECISIÓN DE SEGURIDAD DELIBERADA:
// El token se guarda SOLO en esta variable de memoria (RAM).
// NO se usa localStorage ni sessionStorage.
// Razón: si un script malicioso inyectado (XSS) intenta robar
// el token, no puede hacerlo desde localStorage. El token en
// memoria desaparece al cerrar o recargar la pestaña, lo cual
// es el comportamiento correcto para un formulario administrativo.
// =============================================================

// ── Variable en memoria para el token ─────────────────────────
let tokenUsuario = null;

// ── Función pública para que formulario.js acceda al token ────
// Como ambos archivos comparten el scope global (no usamos
// módulos ES6), formulario.js puede llamar a obtenerToken()
// directamente sin necesidad de import/export.
function obtenerToken() {
  return tokenUsuario;
}


// ── Inicialización cuando la página carga ─────────────────────
window.onload = function () {
  // Inicializamos Google Identity Services usando el CLIENT_ID
  // definido en config.js (se cargó antes que este archivo).
  google.accounts.id.initialize({
    client_id: CLIENT_ID,
    callback: manejarRespuestaGoogle,
    // auto_select: false → no logueamos automáticamente al usuario
    // sin que haga clic. Esto es intencional para un formulario
    // administrativo donde queremos que el acceso sea explícito.
    auto_select: false
  });

  // Renderizamos el botón oficial de Google en el contenedor
  // <div id="g_id_signin"> definido en index.html.
  google.accounts.id.renderButton(
    document.getElementById("g_id_signin"),
    {
      theme: "outline",    // botón con borde (estilo estándar de Google)
      size: "large",       // tamaño grande para mejor usabilidad
      text: "signin_with", // texto: "Iniciar sesión con Google"
      shape: "rectangular",
      width: 280           // ancho fijo en px para consistencia visual
    }
  );
};


// ── Callback: Google llama a esta función tras autenticar ──────
function manejarRespuestaGoogle(response) {
  // response.credential es el token JWT firmado por Google.
  // Lo guardamos en memoria (no en localStorage).
  tokenUsuario = response.credential;

  // Decodificamos el payload del JWT para extraer nombre y correo.
  // Usamos una función manual — no necesitamos ninguna librería externa.
  const payload = decodificarJWT(tokenUsuario);

  if (!payload) {
    mostrarErrorLogin("No se pudo leer la información del usuario. Intentá de nuevo.");
    tokenUsuario = null;
    return;
  }

  // Mostramos el nombre y correo del usuario autenticado en la barra superior.
  const nombreEl  = document.getElementById("nombre-usuario");
  const correoEl  = document.getElementById("correo-usuario");

  if (nombreEl)  nombreEl.textContent  = payload.name  || "Usuario";
  if (correoEl)  correoEl.textContent  = payload.email || "";

  // Transición de interfaz: ocultamos login, mostramos el formulario.
  mostrarSeccion("seccion-formulario");
}


// ── Cierre de sesión ──────────────────────────────────────────
document.addEventListener("DOMContentLoaded", function () {
  const btnLogout = document.getElementById("btn-logout");
  if (btnLogout) {
    btnLogout.addEventListener("click", cerrarSesion);
  }
});

function cerrarSesion() {
  // 1. Limpiamos el token de memoria.
  tokenUsuario = null;

  // 2. Desactivamos la selección automática de cuenta para que
  //    Google no vuelva a logear al usuario sin acción explícita.
  if (window.google && google.accounts && google.accounts.id) {
    google.accounts.id.disableAutoSelect();
  }

  // 3. Limpiamos los datos de usuario de la barra.
  const nombreEl  = document.getElementById("nombre-usuario");
  const correoEl  = document.getElementById("correo-usuario");
  if (nombreEl)  nombreEl.textContent  = "";
  if (correoEl)  correoEl.textContent  = "";

  // 4. Limpiamos el mensaje de resultado si quedó de un envío anterior.
  const mensajeEl = document.getElementById("mensaje-resultado");
  if (mensajeEl) {
    mensajeEl.textContent  = "";
    mensajeEl.className    = "";
  }

  // 5. Transición de interfaz: ocultamos formulario, mostramos login.
  mostrarSeccion("seccion-login");
}


// ── Utilidades de navegación entre secciones ──────────────────
function mostrarSeccion(idMostrar) {
  const secciones = ["seccion-login", "seccion-formulario"];
  secciones.forEach(function (id) {
    const el = document.getElementById(id);
    if (el) {
      el.style.display = (id === idMostrar) ? "" : "none";
    }
  });
  // Scroll al tope al cambiar de sección
  window.scrollTo({ top: 0, behavior: "smooth" });
}


// ── Decodificación manual del JWT (sin librerías externas) ────
// Un token JWT tiene 3 partes separadas por puntos: header.payload.firma
// Solo necesitamos el payload (parte central), que está en Base64URL.
function decodificarJWT(token) {
  try {
    // Tomamos la parte central (índice 1) del JWT.
    const partes     = token.split(".");
    if (partes.length !== 3) return null;

    const base64Url  = partes[1];

    // Convertimos Base64URL a Base64 estándar:
    // Base64URL usa '-' y '_'; Base64 estándar usa '+' y '/'
    const base64     = base64Url.replace(/-/g, "+").replace(/_/g, "/");

    // Decodificamos respetando caracteres Unicode (emojis, acentos, etc.)
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map(function (c) {
          return "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2);
        })
        .join("")
    );

    return JSON.parse(jsonPayload);
  } catch (e) {
    console.error("Error al decodificar el token JWT:", e);
    return null;
  }
}


// ── Mensaje de error en la pantalla de login ──────────────────
function mostrarErrorLogin(mensaje) {
  // Muestra un mensaje de error simple debajo del botón de Google.
  // En el HTML podríamos agregar un <p id="error-login"> pero para
  // no depender de eso, lo insertamos dinámicamente si hace falta.
  let errorEl = document.getElementById("error-login");
  if (!errorEl) {
    errorEl = document.createElement("p");
    errorEl.id        = "error-login";
    errorEl.style.cssText = "color:#c5221f;font-size:0.85rem;margin-top:8px;";
    const loginBoton = document.getElementById("g_id_signin");
    if (loginBoton) {
      loginBoton.insertAdjacentElement("afterend", errorEl);
    }
  }
  errorEl.textContent = mensaje;
}
