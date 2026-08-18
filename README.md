# Libro Mayor — Guía de despliegue

App de finanzas personales multiusuario, con login propio, base de datos real
y un rol de administrador (vos) que puede ver el resumen de todos los usuarios.

## Paso 1 — Crear la base de datos (Supabase)

1. Andá a https://supabase.com y creá una cuenta gratis.
2. "New Project" → ponele un nombre (ej. `libro-mayor`) y una contraseña de base
   de datos (guardala, no la vas a necesitar en el código pero sí para admin).
3. Esperá ~2 minutos a que el proyecto se cree.
4. En el menú izquierdo, andá a **SQL Editor** → **New query**.
5. Abrí el archivo `schema.sql` de este proyecto, copiá todo el contenido,
   pegalo ahí, y dale **Run**. Esto crea las tablas, los roles y las reglas
   de seguridad (cada usuario solo ve lo suyo; vos como admin ves todo).
6. Andá a **Project Settings → API**. Ahí vas a ver:
   - `Project URL`
   - `anon public` key
   Copiá ambos valores, los vas a necesitar en el Paso 3.

## Paso 2 — Subir el código a GitHub

1. Creá una cuenta en https://github.com si no tenés.
2. Creá un repositorio nuevo (puede ser privado), ej. `libro-mayor`.
3. Subí todos los archivos de esta carpeta a ese repositorio (podés arrastrar
   los archivos directamente en la web de GitHub con "uploading an existing
   file", o usar GitHub Desktop si preferís interfaz gráfica).

## Paso 3 — Publicar la app (Vercel)

1. Andá a https://vercel.com y creá una cuenta gratis (podés entrar con tu
   cuenta de GitHub directamente).
2. "Add New… → Project" → elegí el repositorio `libro-mayor` que subiste.
3. Antes de darle "Deploy", abrí **Environment Variables** y agregá:
   - `NEXT_PUBLIC_SUPABASE_URL` = (el Project URL del Paso 1)
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = (el anon public key del Paso 1)
4. Dale **Deploy**. En 1-2 minutos te da un link público, ej.
   `https://libro-mayor.vercel.app` — ese es el link que compartís.

## Paso 4 — Convertirte en administrador

1. Entrá a tu propio link, registrate con tu correo (Sign up).
2. Volvé a Supabase → **SQL Editor** → **New query** y corré:
   ```sql
   update profiles set role = 'admin' where email = 'tu_correo@ejemplo.com';
   ```
3. Recargá la app: ahora vas a ver el botón **"Panel admin"** arriba, con el
   resumen de ingresos/gastos/balance de todos los usuarios registrados.

## Cómo comparten la app otros usuarios

Les pasás el link de Vercel. Cada persona entra a **"Registrate"**, crea su
propio usuario y contraseña, y desde ahí solo ve y edita su propia
información — vos como admin ves el resumen de todos, pero ellos no se ven
entre sí.

## Cambios futuros

Cualquier ajuste (nuevas categorías, exportar CSV, más roles, etc.) se hace
editando el código y volviendo a subirlo a GitHub — Vercel vuelve a publicar
automáticamente en cada cambio.
