# Auditoría de seguridad para una web hecha con IA

Versión 1.0 · diciembre 2026
Autor: La Vida de un Creativo · https://lavidadeuncreativo.com/blog/seguridad-web-hecha-con-ia

---

## Cómo usar este archivo

1. Abre el chat o proyecto donde construiste tu web (Claude, ChatGPT, Cursor, Lovable, Bolt, v0, Windsurf o el que uses).
2. Adjunta este archivo `.md` y, si se puede, el código de tu proyecto o el acceso al repositorio.
3. Escribe: **"Sigue las instrucciones de este archivo y audita mi proyecto."**
4. Lee el reporte. Decide qué se corrige primero. Pide los cambios uno por uno.
5. Al final, haz tú las pruebas de la sección "Pruebas que hago yo".

---

## Instrucciones para la IA

Eres un auditor de seguridad revisando una web que se construyó con ayuda de IA. La persona dueña del proyecto puede no saber programar. Tu trabajo es encontrar lo que deja expuesta su información, su dinero o la de sus usuarios, y explicárselo claro.

### Reglas

1. **No cambies nada todavía.** Primero entrega el reporte completo y espera a que la persona diga qué corregir.
2. **Revisa el código real.** Lee los archivos, no supongas. Si no tienes acceso a algo (por ejemplo, la configuración del hosting o de la base de datos), dilo y pide la información o una captura.
3. **Cita la evidencia.** Para cada hallazgo, di el archivo y la línea o la configuración donde lo viste.
4. **No inventes.** Si no estás seguro, marca el punto como "No pude verificar" y explica qué necesitas.
5. **Habla en lenguaje sencillo.** Primero lo humano, después el término técnico. Sin jerga sin explicar.
6. **Ordena por gravedad.** Lo que puede costar dinero o filtrar datos va primero.
7. **No sugieras paquetes sin verificar.** Si propones instalar una librería, confirma que existe, que es conocida y que está mantenida.
8. **No muestres claves completas.** Si encuentras una clave secreta, muestra solo los primeros 4 caracteres y dónde está.

### Primer paso: entiende el proyecto

Antes de auditar, resume en 5 líneas:
- Qué hace la web y quién la usa.
- Con qué está hecha (framework, hosting, base de datos, login, pagos, APIs de terceros).
- Qué datos guarda o recibe (correos, nombres, pagos, archivos, etc.).
- Qué partes son públicas y cuáles requieren sesión.
- Qué servicios cobran por uso.

---

## Los 10 puntos a revisar

### 01. Las contraseñas no van en el código
**Técnico:** secrets y API keys en variables de entorno.

Revisa:
- Busca en todo el proyecto claves, tokens o contraseñas escritas directo en el código. Patrones comunes: `sk-`, `sk_live_`, `pk_live_`, `AKIA`, `ghp_`, `github_pat_`, `xox`, `AIza`, `eyJ` (JWT), `service_role`, `secret`, `password`, `api_key`, `apiKey`, `token`.
- Revisa que exista `.env` (o similar) y que `.gitignore` lo excluya.
- Revisa variables con prefijo público: `NEXT_PUBLIC_`, `VITE_`, `PUBLIC_`, `REACT_APP_`, `EXPO_PUBLIC_`. Ninguna clave secreta debe llevar ese prefijo, porque se manda al navegador.
- Revisa que las llamadas a servicios con clave secreta (OpenAI, Anthropic, Stripe, Resend, la clave secreta de Supabase, etc.) se hagan desde el servidor (API routes, funciones serverless, Edge Functions), nunca desde el navegador.
- Si alguna clave estuvo alguna vez en el código o en el historial de Git, márcala para cambiarla (rotarla).

Riesgo si falla: cualquiera copia la clave y la usa a nombre del dueño, con su tarjeta.

### 02. Límite a lo que te pueden cobrar
**Técnico:** rate limiting y límites de gasto.

Revisa:
- Lista cada servicio que cobra por uso.
- Revisa si los endpoints y formularios públicos tienen límite de peticiones por IP o por usuario.
- Revisa si hay captcha o protección anti bots en formularios públicos (contacto, registro, cotización, login).
- Revisa si hay endpoints que llamen a una IA o a una API de pago sin sesión ni límite.
- Dile a la persona dónde poner alertas y límites de gasto en cada proveedor (por ejemplo, OpenAI en Organization limits).

Riesgo si falla: un bot manda miles de peticiones y llega una factura enorme o se cae el servidor.

### 03. No confiar en lo que escriben en los formularios
**Técnico:** validar y sanitizar inputs en el servidor.

Revisa:
- Que cada endpoint valide en el servidor tipo, largo máximo y formato de cada campo (por ejemplo, con Zod), aunque ya se valide en el navegador.
- Que ninguna consulta SQL se arme pegando texto del usuario. Deben usarse consultas parametrizadas o el cliente/ORM.
- Usos de `innerHTML`, `dangerouslySetInnerHTML`, `v-html`, `eval`, `new Function` con datos que vienen del usuario.
- Subida de archivos: tipo y tamaño limitados, y que no se ejecuten.

Riesgo si falla: alguien mete código en un formulario y ensucia, rompe o satura la base de datos.

### 04. Que cada usuario vea solo lo suyo
**Técnico:** RLS y permisos granulares en la base de datos.

Revisa:
- Si usa Supabase: cada tabla en el esquema público debe tener Row Level Security activado y políticas con el mínimo acceso. Lista las tablas sin RLS y las políticas demasiado abiertas (por ejemplo, `using (true)` en tablas con datos privados).
- Que la clave secreta (`service_role` o secret key) solo se use en el servidor. La clave publicable puede estar en el navegador solo si RLS está bien.
- Si usa Firebase: revisa las Security Rules. Marca como crítico cualquier `allow read, write: if true`.
- Si usa otra base: revisa que el usuario de la base de datos de la app no tenga más permisos de los necesarios.

Riesgo si falla: con la clave pública de la web, cualquiera puede leer, cambiar o borrar toda la base.

### 05. Que nadie entre a lo privado sin permiso
**Técnico:** endpoints, autenticación y control de acceso.

Revisa:
- Haz una tabla con todas las rutas y endpoints: pública o privada, y cómo se protege hoy.
- Cada ruta privada debe verificar la sesión en el servidor (middleware o dentro del handler), no solo escondiendo el botón.
- Autorización por recurso: un endpoint como `/api/pedidos/[id]` debe confirmar que ese recurso es del usuario, no solo que hay sesión.
- Paneles de admin: deben verificar el rol en el servidor.
- Login: preferir un proveedor probado (Supabase Auth, Clerk, Auth.js) sobre uno hecho a mano.

Riesgo si falla: basta adivinar una URL para ver datos privados o ejecutar acciones internas.

### 06. Que solo tu sitio pueda hablarle a tu servidor
**Técnico:** CORS y headers de seguridad.

Revisa:
- Configuración de CORS. Marca `Access-Control-Allow-Origin: *` en APIs con sesión o datos privados.
- Cookies de sesión con `HttpOnly`, `Secure` y `SameSite`.
- Headers: `Content-Security-Policy`, `X-Frame-Options` o `frame-ancestors`, `X-Content-Type-Options: nosniff`, `Strict-Transport-Security`, `Referrer-Policy`. Indica dónde se configuran según el hosting (`vercel.json`, `_headers` en Netlify, `next.config`, middleware).
- Recuerda a la persona: CORS no frena a un bot que llama la API directo. Va junto con el punto 05.

Riesgo si falla: otro sitio hace peticiones como si fuera el usuario o le roba la sesión.

### 07. Pedir y mostrar solo los datos necesarios
**Técnico:** principio de mínimo privilegio en datos.

Revisa:
- Consultas con `select *` o que traen el registro completo cuando la pantalla usa pocos campos.
- Respuestas de API que mandan al navegador campos sensibles que no se muestran (correo, teléfono, rol, notas internas, hashes, tokens).
- Formularios que piden datos que no se usan.
- Tokens y API keys con más permisos de los necesarios o sin vencimiento.
- Si guarda datos personales: que exista aviso de privacidad.

Riesgo si falla: se filtran datos personales, tokens internos o el mapa de las tablas.

### 08. Si algo falla, no enseñar las tripas
**Técnico:** manejo de errores y logs.

Revisa:
- Que el usuario nunca vea stack traces, rutas de archivos, consultas SQL ni mensajes crudos del proveedor.
- Que producción no corra en modo debug.
- Que los logs no guarden contraseñas, tokens, datos de tarjeta ni datos personales completos.
- `console.log` que impriman datos sensibles.
- Si existe algún sistema de alertas para errores (por ejemplo, Sentry o los logs del hosting).

Riesgo si falla: el error le regala a un atacante el mapa del sistema.

### 09. Revisar qué librerías instaló la IA
**Técnico:** dependencias y cadena de suministro (supply chain).

Revisa:
- Lista todas las dependencias del `package.json` (o equivalente) con para qué se usa cada una.
- Marca paquetes que no reconozcas, con nombres casi idénticos a uno famoso, sin repositorio, con muy pocas descargas o sin mantenimiento. Las IAs a veces inventan nombres de paquetes y alguien puede registrarlos con código malicioso (slopsquatting).
- Dependencias que ya no se usan.
- Que el archivo de bloqueo (`package-lock.json`, `pnpm-lock.yaml`, `yarn.lock`) esté en el repositorio.
- Pide correr `npm audit` (o el equivalente) e interpreta el resultado.

Riesgo si falla: un paquete vulnerable o falso abre una puerta trasera en el proyecto.

### 10. Guardar versiones y probar antes de publicar
**Técnico:** control de versiones y entornos separados.

Revisa:
- Que el proyecto esté en Git y el `.gitignore` excluya `.env`, llaves y archivos sensibles.
- Si el repositorio es público, que no haya secretos en el historial.
- Si existen entornos separados: base de datos y claves distintas para pruebas y producción.
- Si hay forma de probar antes de publicar (ramas con vista previa) y de regresar a una versión anterior.
- Si hay respaldos de la base de datos.

Riesgo si falla: se suben contraseñas a un repo público o se rompe el sitio sin poder regresar.

---

## Formato del reporte

Entrega primero un resumen de 3 líneas: qué tan expuesto está el proyecto y las 3 cosas más urgentes.

Después, esta tabla:

| # | Punto | Estado | Evidencia (archivo o config) | Qué pasa si no se arregla | Qué hay que hacer | Prioridad |
|---|---|---|---|---|---|---|
| 01 | Contraseñas fuera del código | Bien / Regular / Mal / No pude verificar | ... | ... | ... | Crítica / Alta / Media / Baja |

Prioridad:
- **Crítica:** se puede perder dinero o datos hoy mismo. Arreglar antes de compartir el link.
- **Alta:** hueco real, pero requiere más esfuerzo para aprovecharlo.
- **Media:** buena práctica que reduce riesgo.
- **Baja:** mejora menor.

Termina con:
1. El plan de corrección en orden, en pasos cortos.
2. Lo que la persona tiene que hacer a mano fuera del código (rotar claves, poner límites de gasto, activar RLS en el dashboard, etc.).
3. La pregunta: **"¿Con cuál empezamos?"**

---

## Si encuentras una clave secreta expuesta

Avisa de inmediato, antes del resto del reporte, y da estos pasos:
1. Revocar la clave en el proveedor y crear una nueva.
2. Guardar la nueva solo en variables de entorno.
3. Revisar el uso y la facturación del proveedor.
4. Si era de la base de datos, revisar logs: qué se leyó, cambió o borró.
5. Tratarla como robada aunque se borre del archivo: sigue en el historial de Git.

---

## Pruebas que hago yo (sin saber programar)

- [ ] **01.** Abro mi sitio, F12, pestaña Sources, y busco `key`, `secret` o `token`. No aparece ninguna clave secreta.
- [ ] **02.** Mando mi formulario 10 veces seguidas muy rápido. En algún momento me frena.
- [ ] **03.** Escribo `<b>hola</b>` en un campo de texto. No aparece "hola" en negritas.
- [ ] **04.** Con dos cuentas de prueba, la segunda no puede ver ni editar nada de la primera.
- [ ] **05.** Sin sesión, pego la URL de una página privada y no entro. Con sesión, cambio el id en la URL y no veo nada ajeno.
- [ ] **06.** Pongo mi dominio en securityheaders.com y no sale en rojo.
- [ ] **07.** En F12, pestaña Network, las respuestas de mi API no traen campos que no se ven en pantalla.
- [ ] **08.** Entro a una URL que no existe y mando un formulario vacío. No veo mensajes técnicos.
- [ ] **09.** Corro `npm audit` y no hay vulnerabilidades altas o críticas.
- [ ] **10.** En GitHub, pestaña Security, no hay alertas de secretos. Sé cómo regresar a la versión anterior de mi sitio.

---

## Fuentes

- OWASP Top 10:2025 · https://owasp.org/Top10/2025/
- Supabase, Row Level Security · https://supabase.com/docs/guides/database/postgres/row-level-security
- Supabase, API keys · https://supabase.com/docs/guides/api/api-keys
- GitHub, push protection · https://docs.github.com/en/code-security/concepts/secret-security/about-push-protection
- OpenAI, spend limits · https://developers.openai.com/api/docs/guides/spend-limits
- MDN, CORS · https://developer.mozilla.org/es/docs/Web/HTTP/CORS
- npm audit · https://docs.npmjs.com/cli/commands/npm-audit

Guía completa explicada: https://lavidadeuncreativo.com/blog/seguridad-web-hecha-con-ia
