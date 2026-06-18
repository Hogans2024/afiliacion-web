// =============================================================
// config.js — Archivo de configuración central del proyecto
// =============================================================
// Este es el ÚNICO archivo que deberás editar si en el futuro:
//   - Regenerás las credenciales de OAuth en Google Cloud
//   - Republicás una nueva versión del Web App en Apps Script
//   - Movés el proyecto a otro dominio
//
// ¿Por qué estos valores SÍ pueden estar aquí?
//   - CLIENT_ID: es público por diseño. Google lo necesita para
//     mostrar el botón de inicio de sesión. No es un secreto.
//   - APPS_SCRIPT_URL: es la URL pública del endpoint. Cualquiera
//     puede llamarla, pero solo quien tenga un token válido
//     de Google puede escribir datos en la hoja.
//
// ¿Qué NUNCA debe ir en este archivo?
//   - El Client Secret de OAuth (ese sí es secreto).
//   - Claves de API privadas.
//   - Contraseñas o tokens de administrador.
// =============================================================

const CLIENT_ID = "778103287737-no8f38pn830lrrqodr5qdlrfulmqk4iq.apps.googleusercontent.com";

const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbzWMU9bKHzy5SQoUP5p5rxSsH2KCx4ujVZ2Beh-M_LyY3UN1pYOFt8xKVHjOxsxz0mG/exec";
