# Amigo Invisible 080

Web app mobile-first para organizar sorteos familiares de amigo invisible. Frontend React/Vite y Supabase (Postgres + Auth + funciones RPC).

## Lo que incluye este primer MVP

- Registro e inicio de sesión del organizador mediante Supabase Auth.
- Crear sorteos con presupuesto y fecha, añadiendo participantes.
- Enlaces de invitación privados, generados con tokens aleatorios de 256 bits y guardados como hash SHA-256.
- Sorteo calculado en PostgreSQL; las asignaciones nunca se devuelven a la pantalla de administración.
- Reglas de exclusión entre participantes admitidas por la base de datos.
- Vista móvil para abrir el sobre y consultar la asignación propia.
- Guardar ideas de regalo, visibles para quien te regala y para el organizador.
- Español, catalán e inglés.

El tablón social, mensajería anónima, envío automatizado de SMS/WhatsApp y editor visual de exclusiones no forman parte todavía de este primer incremento.

## Arranque local

1. Crea un proyecto en [Supabase](https://supabase.com/).
2. En **SQL Editor**, ejecuta en orden los archivos de `supabase/migrations/`.
3. En **Project Settings → API**, copia el Project URL y la clave pública `anon`/publishable. Nunca pongas la clave `service_role` en el frontend.
4. Copia `.env.example` a `.env` y rellena las variables:

   ```env
   VITE_SUPABASE_URL=https://TU-PROYECTO.supabase.co
   VITE_SUPABASE_ANON_KEY=TU-CLAVE-PUBLICA
   ```

5. Instala y ejecuta:

   ```bash
   npm install
   npm run dev
   ```

6. Registra la cuenta del organizador desde la aplicación. Si la confirmación de correo está activa, confirma el mensaje y luego inicia sesión.

## Privacidad y seguridad

- Las tablas tienen RLS y las operaciones autenticadas quedan limitadas al propietario del sorteo.
- Los participantes anónimos no tienen permisos directos de lectura/escritura en tablas. Solo pueden usar `open_invite` y `save_wishlist`, que resuelven un token privado y devuelven/modifican únicamente su propio perfil.
- Las asignaciones se producen en una función de base de datos y no se retornan a la app admin.
- Los enlaces son credenciales: envíalos solo a su destinatario. Quien tenga el enlace podrá acceder a ese participante. Antes del sorteo se puede generar un enlace nuevo (anula el anterior); después ya no.
- Los enlaces se guardan en el navegador del organizador (localStorage), con botones para copiar y enviar por WhatsApp. No se sincronizan entre dispositivos.
- La app no permite consultar las asignaciones, pero quien distribuye los enlaces podría abrir uno ajeno.
- En producción, configura Auth → URL Configuration con la URL desplegada y activa protección contra abuso/rate-limits para RPC según las necesidades.

## Restricciones de parejas

La tabla `public.exclusions` permite añadir restricciones dirigidas (quién no puede regalar a quién). Se pueden crear con el SQL Editor mientras el sorteo está en borrador. El algoritmo busca una asignación válida y falla sin asignar resultados si las reglas hacen imposible el sorteo. El editor sencillo para gestionarlas desde la interfaz se añadirá después.

## Despliegue

Se puede desplegar en Vercel o Netlify con `npm run build`, configurando las mismas variables de entorno. Para GitHub Pages hay que definir una base/ruta compatible con el repositorio y configurar secretos de build; la URL pública final también debe añadirse a Supabase Auth URL Configuration.
