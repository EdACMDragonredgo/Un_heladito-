# Cambios de la segunda versión — Frontend

- Se conserva la integración con la API, el manejo de access token en memoria y refresh token en cookie HttpOnly.
- Se agrega el acceso `/vendedor` y una vista de vendedor que permite gestionar productos y consultar pedidos.
- Se mantienen las secciones de gestión de categorías y usuarios exclusivas del administrador.
- Se restringe checkout e historial de cliente para que usuarios vendedores/administradores se dirijan a su panel.
- Se conserva el carrito ante pagos rechazados y solo se limpia después de un pago aprobado.
- Se corrige la ERS y el documento de migración para que reflejen React, Spring Boot, MySQL y los tres roles reales.
- Se agrega el requisito de Node.js compatible con las dependencias, documentado en README y `.nvmrc`.
- Se agregan pruebas para carrito, checkout y panel del vendedor.
