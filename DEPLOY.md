# Desplegar Heaven Ex Nihilo fuera de Lovable

Esta guía deja la tienda funcionando en **Vercel** o en **AWS** (o cualquier servidor con contenedores).
Dentro de Lovable no cambia nada: todo lo de aquí se activa solo con las variables de `.env.example`.

## Qué cambia fuera de Lovable

| Pieza | En Lovable | Fuera de Lovable |
| --- | --- | --- |
| Base de datos, cuentas y archivos | Lovable Cloud | Un proyecto propio de Supabase |
| Botones de inicio de sesión | Google y Lovable mediante Lovable | Google directo; el botón de Lovable se oculta (`VITE_AUTH_MODE=direct`) |
| Aviso de pedido nuevo | Correo de Lovable al dueño del proyecto | Tu cuenta de Resend (`RESEND_API_KEY`, `ORDER_NOTIFY_TO`, `ORDER_NOTIFY_FROM`) |
| Tasa BCV | Firecrawl mediante Lovable | Tu clave de Firecrawl (`FIRECRAWL_API_KEY`, empieza por `fc-`) |
| Actualización automática de la tasa | Programador de Lovable, cada hora | Vercel Cron o AWS EventBridge llamando a `/api/public/jobs/bcv` |

La clave de servicio de Lovable Cloud no se puede extraer, y el servidor de la tienda la necesita
(fotos, pedidos, tasa). Por eso **no es posible alojar solo la web fuera y seguir usando Lovable Cloud**:
hay que crear el backend propio del paso 2.

## 1. Lleva el código a tu repositorio

En Lovable: **Project settings → Git** para conectar GitHub, GitLab o Bitbucket, o **Download codebase**.

## 2. Crea el backend (Supabase)

1. Crea un proyecto en supabase.com y copia su URL, la clave publicable y la clave `service_role`.
2. Aplica las migraciones en orden (cadena de conexión en *Project Settings → Database*):

   ```sh
   for f in drizzle/migrations/*.sql; do
     psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f "$f" || break
   done
   ```

3. En **Storage**, crea tres espacios **privados**: `product-images`, `payment-proofs` y `customization-designs`.
   Créalos antes de usar la tienda; las reglas de acceso ya vienen en las migraciones.
4. En **Authentication → URL Configuration**: pon tu dominio como *Site URL* y añade a *Redirect URLs*
   `https://TU-DOMINIO/auth` y `https://TU-DOMINIO/reset-password`.
5. En **Authentication → Providers → Google**: activa Google con el ID y el secreto de un cliente OAuth
   «Web application» de Google Cloud Console, que debe tener como URI de redirección la que muestra ese panel.
6. El correo administrador se crea con la migración `0001` en la tabla `admin_emails`. Para añadir otro:
   `INSERT INTO public.admin_emails (email) VALUES ('otro@correo.com');`. La persona obtiene el acceso al iniciar sesión con ese correo.

### Datos actuales

- **Tablas** (prendas, ajustes, pedidos): expórtalas en Lovable desde **More → Database → Manage → Settings → Export data** e impórtalas en el proyecto nuevo.
- **Fotos, comprobantes y diseños**: no se copian solos. Vuelve a subir las fotos desde **Administración** o cópialas conservando las mismas rutas.
- **Cuentas de clientes**: las contraseñas no se trasladan; cada cliente entra con Google o usa **Olvidé mi contraseña**.

## 3. Variables

Todas están descritas en `.env.example`. Las `VITE_*` se leen **al compilar**; el resto, en el servidor.
Si no defines las `VITE_SUPABASE_*`, la compilación toma las de `.env`, que apuntan a Lovable Cloud.

Genera el secreto de la tarea programada con `openssl rand -hex 32`.

## 4A. Vercel

1. Importa el repositorio en Vercel. `vercel.json` ya indica cómo instalar, compilar (`NITRO_PRESET=vercel`) y la tarea diaria.
2. En **Settings → Environment Variables** carga las variables de `.env.example` (sin `NITRO_PRESET`).
   `CRON_SECRET` y `LOVABLE_CRON_SECRET` deben tener **el mismo valor**: Vercel envía el primero y la tienda comprueba el segundo.
3. Despliega y conecta tu dominio.

La tarea de `vercel.json` corre una vez al día a las 00:10 de Venezuela (`10 4 * * *`), que es lo que permite el plan gratuito.
Con un plan de pago puedes volver a la frecuencia actual, cada hora: `5 * * * *`.

## 4B. AWS (contenedor)

```sh
docker build -t heaven-store \
  --build-arg VITE_SUPABASE_URL=https://TU-PROYECTO.supabase.co \
  --build-arg VITE_SUPABASE_PUBLISHABLE_KEY=... \
  --build-arg VITE_SUPABASE_PROJECT_ID=... .

docker run -p 3000:3000 --env-file produccion.env heaven-store
```

1. Sube la imagen a **ECR** y créale un servicio en **App Runner** (o ECS/Fargate, o Lightsail Containers) en el puerto `3000`.
2. Carga las variables del servidor en el servicio (mejor desde Secrets Manager). `produccion.env` no se sube al repositorio.
3. Tasa BCV: en **EventBridge Scheduler** crea una regla `cron(5 * * * ? *)` con un *API destination* que haga
   `POST https://TU-DOMINIO/api/public/jobs/bcv` con la cabecera `Authorization: Bearer <LOVABLE_CRON_SECRET>`.

Sin Docker también funciona en cualquier servidor con Node 22:
`NITRO_PRESET=node-server bun run build` y luego `node .output/server/index.mjs`.

## 5. Comprueba

- La portada y el catálogo muestran prendas y fotos.
- **Entrar** muestra «Continuar con Google» y no «Continuar con Lovable»; el acceso con Google vuelve a la tienda.
- Un pedido de prueba llega a **Administración → Pedidos** y el aviso llega a `ORDER_NOTIFY_TO`.
- En **Administración → Ajustes**, actualizar la tasa BCV funciona, y esta llamada responde `200`:

  ```sh
  curl -X POST -H "Authorization: Bearer $LOVABLE_CRON_SECRET" https://TU-DOMINIO/api/public/jobs/bcv
  ```

## Qué se probó y qué no

Probado desde Lovable: la compilación para Vercel y para servidor Node, el servidor Node sirviendo portada, catálogo y fotos,
el rechazo de la tarea sin el secreto y los botones de inicio de sesión en modo directo.

No probado: la imagen Docker, un despliegue real en Vercel o AWS, las migraciones sobre un proyecto vacío,
el envío real por Resend y la consulta real con una clave propia de Firecrawl.
