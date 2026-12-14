# Registro de integración y migración — Un Heladito

## 1. Estado de la arquitectura actual

La aplicación actual está compuesta por un frontend React/Vite y un backend Spring Boot conectado a MySQL. Los datos operativos de usuarios, productos, categorías, pedidos y refresh tokens se gestionan en la API y no mediante una base local simulada del navegador.

## 2. Responsabilidad por capa

| Capa | Responsabilidad |
|---|---|
| React (`src/pages`) | Vistas de inicio, catálogo, cuenta, compra y paneles por rol. |
| React (`src/context`) | Estado de autenticación y carrito; el carrito se conserva en `localStorage`, mientras que cuentas, catálogo y pedidos se persisten mediante el backend. |
| React (`src/services/api.js`) | Comunicación HTTP/JSON con la API, token Bearer y renovación de sesión. |
| Spring controllers | Endpoints REST y códigos HTTP. |
| Spring services | Validaciones, reglas del negocio, precios, descuentos, roles y pedidos. |
| Spring repositories/JPA | Acceso y persistencia MySQL. |

## 3. Flujos integrados

1. **Registro:** React envía nombres, apellidos, RUN, dirección, correo y contraseña a `/api/auth/register`. El backend valida RUN y duplicados, codifica la contraseña y asigna el rol CLIENTE.
2. **Sesión:** login/registro entregan access token para memoria y cookie refresh `HttpOnly`. Al recargar la página React llama a `/api/auth/refresh`; al cerrar sesión se solicita revocación.
3. **Catálogo:** el frontend obtiene productos y categorías desde la API. Los precios finales se calculan a partir del precio base y descuento persistidos.
4. **Compra:** checkout envía códigos y cantidades, junto con datos de entrega y el resultado de pago simulado. El backend recupera el precio desde MySQL, valida stock, calcula el total y guarda el pedido con los detalles.
5. **Inventario:** el stock disminuye solo con pago aprobado. El pago rechazado permanece en el historial sin descontar existencias; el carrito no se limpia.
6. **Paneles:** clientes, vendedores y administradores reciben vistas distintas. Spring Security vuelve a comprobar el rol en cada endpoint protegido.

## 4. Datos iniciales y compatibilidad

El script `database/01_create_database.sql` crea la base `un_heladito`. Las entidades JPA generan/actualizan las tablas al arrancar con `spring.jpa.hibernate.ddl-auto=update`. El componente `CatalogoBootstrapRunner` puede cargar categorías y productos de demostración; está activado por defecto mediante `CATALOGO_BOOTSTRAP_ENABLED=true` y no duplica registros existentes por sus identificadores.

Al actualizar una base anterior, se recomienda hacer respaldo previo y verificar el esquema después del arranque. Los nuevos campos de perfil son apellidos, RUN y dirección; los nuevos registros deben cumplir sus validaciones.

## 5. Comandos de verificación

**Backend:**

```bash
mvn test
mvn spring-boot:run
```

**Frontend:**

```bash
npm ci
npm run test:ejecutar
npm run test:cobertura
npm run build
```

## 6. Aspectos que deben mantenerse en GitHub

- Mantener dos repositorios separados (backend y frontend).
- Versionar el código fuente, ERS, README y archivos de configuración de ejemplo.
- Excluir `target/`, `node_modules/`, `dist/`, secretos, contraseñas y archivos `.env` locales.
- Incorporar commits identificables de cada integrante del equipo; el historial debe reflejar el trabajo real de cada persona.
