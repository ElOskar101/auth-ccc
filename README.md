# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) (or [oxc](https://oxc.rs) when used in [rolldown-vite](https://vite.dev/guide/rolldown)) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.

## Acceso a CCC Dashboard

El portal conserva el flujo habitual salvo que se compile con `VITE_CCC_DASHBOARD_AUTH=true`. Activa esta opción únicamente cuando CCC API ya admita las rutas de inicio de sesión, segundo factor y canje. La política en CCC decide qué cuentas usan Auth API. Para revertir la selección sin recompilar el portal, cambia esa política a `legacy`.

El portal genera un verificador por intento. Si recibe una autorización temporal, la canjea con CCC API antes de redirigir al Dashboard. El verificador permanece en memoria. Un error de autenticación o un fallo de red detiene el intento. Si el usuario elige el código de respaldo, el portal vuelve a enviar sus credenciales al flujo anterior de CCC. Las demás aplicaciones conservan su método de acceso.

En desarrollo, configura juntos `VITE_LOCAL_CCC_API` y `VITE_LOCAL_DASHBOARD` con los dos orígenes HTTP de loopback, sin rutas. Estas opciones solo sustituyen el destino de Control Central en el servidor de Vite. Usa cuentas de prueba. Nunca incluyas secretos en variables de Vite.
