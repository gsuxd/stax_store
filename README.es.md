# Storefront

## Demo independiente

La ruta [`/demo`](http://localhost:3000/demo) muestra una versión genérica para
portafolio bajo el nombre **Núcleo Market**. Usa únicamente datos placeholder
definidos en `src/app/demo/page.tsx`, incluye búsqueda, filtros y una bolsa
local, y no inicializa Supabase ni el proxy de sesión.

Para verla:

```bash
yarn dev
```

Después abre `http://localhost:3000/demo`. La tienda original permanece
disponible en la raíz y conserva su integración con Supabase.

### Deploy sin Supabase

En Vercel configura la variable de entorno `DEMO_MODE=true` para publicar
únicamente la experiencia de portafolio. En este modo todas las rutas se
redirigen a `/demo`, no se consulta Supabase y no necesitas crear un proyecto
ni configurar sus claves. El build sigue usando las dependencias del proyecto,
pero no requiere ningún servicio externo.

El repositorio incluye `vercel.json` con `yarn build:demo`, por lo que Vercel
también activa `DEMO_MODE=true` automáticamente durante el build.
