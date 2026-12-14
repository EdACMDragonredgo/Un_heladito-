# Un Heladito — Frontend

Aplicación web SPA de la tienda Un Heladito, construida con React, React Router, Vite y Bootstrap 5. Consume la API REST Spring Boot y no usa usuarios de demostración ni un backend simulado.

## Requisitos

- Node.js 22.22.2 o superior dentro de la rama 22, Node.js 24.15.0 o superior dentro de la rama 24, o Node.js 26 o superior. La versión recomendada del proyecto queda indicada en `.nvmrc` (24.15.0).
- npm incluido con Node.js.
- Backend de Un Heladito iniciado en `http://localhost:8081`.

Comprueba las versiones con `node -v` y `npm -v`. Si utilizas NVM para Windows, ejecuta `nvm install 24.15.0` y `nvm use 24.15.0`.

## Instalación y ejecución

Desde la carpeta donde está `package.json`:

```bash
npm ci
npm run dev
```

Vite inicia por defecto en `http://localhost:5173`.

## Configuración de API

Copia `.env.example` a `.env` si necesitas cambiar la URL del backend:

```text
VITE_API_URL=http://localhost:8081
```

La URL debe coincidir con el puerto configurado en el backend. El backend también debe permitir el origen del frontend mediante `APP_CORS_ALLOWED_ORIGINS`.

## Comandos de calidad

```bash
npm run build
npm run test:ejecutar
npm run test:cobertura
npm run lint
```

- `build`: genera la versión de producción en `dist/`.
- `test:ejecutar`: ejecuta las pruebas automatizadas una vez.
- `test:cobertura`: ejecuta pruebas y genera el informe de cobertura.
- `lint`: revisa el código con Oxlint.

## Roles y vistas

- **Cliente:** inicio, catálogo, carrito, checkout, historial y cuenta. El registro público siempre crea este rol.
- **Vendedor:** `/vendedor`, donde puede crear, editar y eliminar productos, revisar inventario y consultar pedidos. No administra cuentas ni categorías.
- **Administrador:** `/admin`, con gestión de productos, categorías, usuarios, roles, estados de cuenta y pedidos.

Los accesos visuales se complementan con autorización real en Spring Security. Los roles y permisos no se controlan únicamente desde React.

## Sesión e integración

- Login y registro llaman a `/api/auth`.
- El access token se conserva en memoria y se envía como `Authorization: Bearer`.
- El refresh token viaja en cookie `HttpOnly` con `credentials: include`; al recargar se intenta recuperar la sesión en `/api/auth/refresh`.
- Catálogo, ofertas, categorías, usuarios y pedidos se consultan a través de la API.
- En checkout se envían códigos y cantidades; el backend vuelve a consultar precios, descuentos y stock en MySQL.
- El carrito se limpia solo cuando el pago simulado queda aprobado. Ante rechazo o error de red, los productos se conservan para reintentar.

El checkout es una simulación académica: no procesa pagos reales.
