# Especificación de Requisitos de Software (ERS) — Un Heladito

**Sistema:** tienda web de heladería artesanal Un Heladito  
**Versión:** 2.0 — integración React + Spring Boot + MySQL  
**Tipo de solución:** aplicación web SPA con API REST

## 1. Propósito y alcance

El sistema permite a los clientes consultar el catálogo de productos, conocer ofertas, administrar un carrito y registrar pedidos de demostración. El personal autorizado puede gestionar inventario y consultar ventas; el administrador también puede administrar categorías, usuarios y permisos.

El sistema no realiza cobros reales. El resultado del pago se simula como aprobado o rechazado para comprobar el flujo de pedidos y el control de stock.

## 2. Arquitectura y tecnologías

- **Frontend:** React, React Router, Vite, Bootstrap 5 y CSS propio.
- **Backend:** Java 21, Spring Boot, Spring MVC, Spring Security, Spring Data JPA y Springdoc OpenAPI.
- **Persistencia:** MySQL/MariaDB compatible. Hibernate crea y actualiza las tablas mapeadas por las entidades JPA.
- **Comunicación:** API REST HTTP/JSON; el frontend utiliza `fetch` y la variable `VITE_API_URL`. El carrito se conserva en `localStorage`; los usuarios, productos, categorías, pedidos y sesiones se persisten en MySQL.
- **Autenticación:** access token JWT Bearer en memoria y refresh token en cookie `HttpOnly`, con rotación y revocación.

## 3. Actores y permisos

| Actor | Permisos principales |
|---|---|
| Cliente | Registrarse, iniciar/cerrar sesión, consultar productos y categorías, crear pedidos y revisar su historial. |
| Vendedor | Consultar pedidos y gestionar productos del catálogo (crear, actualizar y eliminar). |
| Administrador | Todas las funciones del vendedor, además de crear/renombrar/eliminar categorías y listar/activar/desactivar usuarios o modificar sus roles. |

El registro público asigna siempre el rol CLIENTE. La asignación de VENDEDOR o ADMINISTRADOR corresponde al administrador.

## 4. Requisitos funcionales

### RF-01 — Catálogo

El sistema debe mostrar los productos persistidos en MySQL con código, nombre, categoría, precio, formato, stock, alérgenos, descripción e imagen. Debe permitir filtrar por categoría/texto y ordenar el catálogo.

### RF-02 — Ofertas y precios

El producto puede estar marcado como oferta y almacenar un porcentaje de descuento. El backend calcula el precio final desde los datos persistidos. El navegador no puede definir el precio válido de un pedido.

### RF-03 — Registro de cliente

El sistema debe registrar nombres, apellidos, RUN chileno, dirección, correo y contraseña. Debe validar los campos, el dígito verificador del RUN y la unicidad de RUN y correo. Las contraseñas se almacenan codificadas mediante BCrypt.

### RF-04 — Inicio y cierre de sesión

El sistema debe autenticar mediante correo y contraseña. El access token JWT se devuelve en la respuesta de autenticación; el refresh token se establece en una cookie `HttpOnly`. La renovación rota el refresh token y el cierre de sesión revoca el token y elimina la cookie.

### RF-05 — Carrito y pedido

El cliente puede agregar productos, modificar cantidades y eliminar artículos del carrito. En checkout debe ingresar datos de entrega y seleccionar un resultado de pago de demostración. El backend valida disponibilidad, obtiene precios y descuentos actuales de la base de datos, calcula el total y registra el pedido con sus detalles.

### RF-06 — Inventario

El stock se descuenta únicamente si el pago simulado es aprobado. Si se rechaza, el pedido se registra como rechazado y el stock no se modifica. El frontend conserva el carrito ante un rechazo o error de la solicitud.

### RF-07 — Administración de productos

Vendedores y administradores pueden crear, consultar, actualizar y eliminar productos. Las ofertas deben tener un descuento entre 1% y 90%; los productos sin oferta no reciben descuento.

### RF-08 — Categorías

El administrador puede listar, crear, renombrar y eliminar categorías. No se debe eliminar una categoría que tenga productos asociados.

### RF-09 — Usuarios

El administrador puede consultar usuarios y modificar su rol o estado. Al desactivar una cuenta o cambiar su rol, se revocan las sesiones previas según la lógica de seguridad implementada.

### RF-10 — Pedidos

El cliente consulta solo su historial. Vendedores y administradores pueden consultar los pedidos de la tienda.

### RF-11 — Página informativa

La SPA contiene páginas de inicio, productos, categorías, ofertas, blog, nosotros, contacto y cuenta.

## 5. Requisitos no funcionales

- Diseño adaptable a pantallas móviles, tabletas y escritorio.
- Validación de datos en frontend y backend.
- Autorización de endpoints según los roles CLIENTE, VENDEDOR y ADMINISTRADOR.
- Persistencia centralizada en MySQL para cuentas, catálogo, categorías y pedidos.
- Documentación de endpoints mediante Swagger/OpenAPI.
- Pruebas automatizadas de validaciones, reglas de descuentos y flujo de pedidos.
- Secretos configurados mediante variables de entorno; no deben incluirse en el repositorio.

## 6. Entidades principales de datos

| Entidad / tabla | Información que almacena |
|---|---|
| `usuarios` | Nombres, apellidos, RUN, dirección, correo, hash de contraseña, rol, estado y fechas. |
| `categorias` | Identificador y nombre único de categoría. |
| `productos` | Código, nombre, categoría, precio base, formato, stock, alérgenos, oferta, descuento, descripción, imagen y orden del catálogo. |
| `pedidos` | Código del pedido, cliente, datos de entrega, estado de pago, total y fecha. |
| `detalles_pedido` | Copia histórica del código/nombre/formato/imagen del producto, precio unitario, cantidad y subtotal. |
| `refresh_tokens` | Token de sesión almacenado para rotación, expiración y revocación. |

Un usuario puede tener muchos pedidos. Una categoría puede agrupar muchos productos. Un pedido contiene uno o más detalles; cada detalle conserva datos del producto al momento de la compra para mantener el historial.

## 7. Rutas principales del frontend

- `/` inicio.
- `/productos` catálogo y `/productos/:id` detalle.
- `/categorias` y `/ofertas`.
- `/carrito`, `/checkout` y `/resultado-pago`.
- `/login`, `/registro` y `/mi-cuenta`.
- `/vendedor` panel de vendedor.
- `/admin` panel de administración.
- `/blog`, `/blog/:id`, `/nosotros` y `/contacto`.

## 8. Limitaciones y supuestos

- El pago es simulado y no se conecta a una pasarela financiera.
- La entrega se registra como datos del pedido; no existe integración con empresas de despacho.
- Las imágenes del catálogo utilizan las rutas o URL guardadas en los productos.
- La carga inicial del catálogo incorpora datos de demostración si no existen; se puede desactivar mediante `CATALOGO_BOOTSTRAP_ENABLED=false`.
