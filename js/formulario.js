// =============================================================
// formulario.js — Lógica de envío del formulario a Apps Script
//
// NOTA DE SEGURIDAD:
// La validación que hacemos aquí (campos vacíos) es solo de UX
// — para darle feedback rápido al usuario sin hacer un viaje
// innecesario al servidor. La seguridad REAL está en Apps Script:
//   • Verifica el token con Google (tokeninfo)
//   • Valida que el campo 'aud' coincida con el Client ID
//   • Confirma que el token no esté expirado
//   • Valida y sanitiza todos los campos antes de escribir en Sheets
// =============================================================

// Esperamos a que el DOM esté listo antes de adjuntar el listener.
document.addEventListener("DOMContentLoaded", function () {

  const form      = document.getElementById("form-afiliacion");
  const btnEnviar = document.getElementById("btn-enviar");

  if (!form || !btnEnviar) return; // Defensivo: si el HTML cambia

  form.addEventListener("submit", function (event) {
    // Prevenimos el comportamiento por defecto del formulario
    // (que causaría una recarga de página — no queremos eso).
    event.preventDefault();

    manejarEnvio(form, btnEnviar);
  });

});


// ── Función principal de envío ─────────────────────────────────
async function manejarEnvio(form, btnEnviar) {

  // 1. Limpiar mensaje anterior
  mostrarMensaje("", "");

  // 2. Obtener el token desde auth.js
  //    (ambos archivos comparten scope global — no hay módulos ES6)
  const token = obtenerToken();

  if (!token) {
    mostrarMensaje(
      "No hay sesión activa. Por favor, iniciá sesión con Google antes de enviar.",
      "error"
    );
    return;
  }

  // 3. Validación básica de frontend (UX — no reemplaza la seguridad del backend)
  const camposInvalidos = validarCamposRequeridos(form);
  if (camposInvalidos.length > 0) {
    mostrarMensaje(
      "Por favor, completá todos los campos obligatorios antes de enviar.",
      "error"
    );
    // Hacemos foco en el primer campo inválido para mejor UX
    camposInvalidos[0].focus();
    return;
  }

  // 4. Deshabilitar el botón para evitar doble envío
  btnEnviar.disabled     = true;
  btnEnviar.textContent  = "Enviando...";

  // 5. Construir el objeto de datos con los nombres de campo
  //    exactos que el backend (Apps Script) espera recibir.
  const datos = {
    nombres:             obtenerValor(form, "nombres"),
    apellidos:           obtenerValor(form, "apellidos"),
    ci:                  obtenerValor(form, "ci"),
    fechaNacimiento:     obtenerValor(form, "fechaNacimiento"),
    sexo:                obtenerValor(form, "sexo"),
    estadoCivil:         obtenerValor(form, "estadoCivil"),
    profesion:           obtenerValor(form, "profesion"),
    telefono:            obtenerValor(form, "telefono"),
    correo:              obtenerValor(form, "correo"),
    fechaAfiliacion:     obtenerValor(form, "fechaAfiliacion"),
    numeroAfiliado:      obtenerValor(form, "numeroAfiliado"),
    estadoAfiliacion:    obtenerValor(form, "estadoAfiliacion"),
    tipoAfiliado:        obtenerValor(form, "tipoAfiliado"),
    montoPagado:         obtenerValor(form, "montoPagado"),
    numeroRecibo:        obtenerValor(form, "numeroRecibo"),
    observaciones:       obtenerValor(form, "observaciones") || "Ninguna",
    direccion:           obtenerValor(form, "direccion"),
    numeroCasa:          obtenerValor(form, "numeroCasa"),
    manzano:             obtenerValor(form, "manzano"),
    zona:                obtenerValor(form, "zona"),
    referencia:          obtenerValor(form, "referencia"),
    tiempoResidencia:    obtenerValor(form, "tiempoResidencia"),
    participaReuniones:  obtenerValor(form, "participaReuniones"),
    deseaComisiones:     obtenerValor(form, "deseaComisiones"),
    interesSeguridad:    obtenerValor(form, "interesSeguridad")
  };

  // 6. Armar el cuerpo del request con el token + los datos
  const cuerpoRequest = JSON.stringify({
    token:  token,
    datos:  datos
  });

  // 7. Enviar a Apps Script usando fetch con método POST
  //
  //    ⚠️ Content-Type: text/plain;charset=utf-8 es INTENCIONAL.
  //    Apps Script Web Apps tienen un problema conocido de CORS
  //    con Content-Type: application/json (genera un preflight OPTIONS
  //    que Apps Script no maneja correctamente). Usando text/plain
  //    evitamos ese preflight y el request funciona sin errores CORS.
  //    El backend igual parsea el JSON recibido con JSON.parse().
  try {
    const respuesta = await fetch(APPS_SCRIPT_URL, {
      method:  "POST",
      headers: {
        "Content-Type": "text/plain;charset=utf-8"
      },
      body: cuerpoRequest
    });

    // 8. Parsear la respuesta JSON del backend
    //    Formato esperado: { exito: true/false, mensaje: "..." }
    const json = await respuesta.json();

    if (json.exito === true) {
      // Éxito: mostramos el mensaje verde y limpiamos el formulario
      mostrarMensaje(
        json.mensaje || "✓ Registro guardado correctamente en la hoja de datos.",
        "exito"
      );
      form.reset();

      // Scroll hacia el mensaje para que el usuario lo vea
      document.getElementById("mensaje-resultado")?.scrollIntoView({
        behavior: "smooth",
        block: "center"
      });

    } else {
      // El backend procesó la solicitud pero la rechazó (token inválido,
      // campos faltantes, etc.)
      mostrarMensaje(
        json.mensaje || "El servidor rechazó la solicitud. Revisá los datos e intentá de nuevo.",
        "error"
      );
    }

  } catch (errorRed) {
    // Error de red: no se pudo conectar con el servidor (sin internet,
    // URL incorrecta, timeout, etc.)
    console.error("Error de red al enviar el formulario:", errorRed);
    mostrarMensaje(
      "Error de conexión. Verificá tu acceso a internet e intentá nuevamente.",
      "error"
    );
  }

  // 9. Re-habilitar el botón en cualquier caso (éxito o error)
  btnEnviar.disabled = false;

  // Restaurar el contenido original del botón con ícono SVG
  btnEnviar.innerHTML = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
         stroke="currentColor" stroke-width="2" stroke-linecap="round"
         stroke-linejoin="round" aria-hidden="true">
      <line x1="22" y1="2" x2="11" y2="13"/>
      <polygon points="22 2 15 22 11 13 2 9 22 2"/>
    </svg>
    Enviar Registro
  `;
}


// ── Validación básica de campos requeridos ─────────────────────
// Devuelve un array con los elementos del DOM que están vacíos
// y que tienen el atributo 'required'. Si el array está vacío,
// todos los campos requeridos tienen valor.
function validarCamposRequeridos(form) {
  const camposVacios = [];

  // Iteramos sobre todos los inputs, selects y textareas con required
  const elementos = form.querySelectorAll("input[required], select[required], textarea[required]");

  elementos.forEach(function (el) {
    // Quitamos la marca de inválido si la tenía de un intento anterior
    el.classList.remove("campo-invalido");

    const valor = el.value ? el.value.trim() : "";
    if (!valor) {
      el.classList.add("campo-invalido");
      camposVacios.push(el);
    }
  });

  return camposVacios;
}


// ── Obtener valor de un campo por name ────────────────────────
function obtenerValor(form, nombre) {
  const el = form.elements[nombre];
  if (!el) return "";
  return el.value ? el.value.trim() : "";
}


// ── Mostrar mensaje de resultado ──────────────────────────────
// tipo: "exito" | "error" | "" (para limpiar)
// NO usamos alert() — mostramos el mensaje en el DOM.
function mostrarMensaje(texto, tipo) {
  const el = document.getElementById("mensaje-resultado");
  if (!el) return;

  el.textContent = texto;
  el.className   = tipo; // aplica clase "exito" o "error" (o "" para limpiar)
}
