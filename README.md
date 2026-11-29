# Estética Ámbar

Aplicación web para consultar servicios y gestionar reservas de un centro de estética en Cuenca, Ecuador.

Proyecto de Fase I de Programación y Plataformas Web de la Universidad Politécnica Salesiana.

## Integrantes

- Cristina Cauritongo
- Liz Zuin

## Enlaces

- Aplicación: https://estetica-ambar.vercel.app/
- Repositorio: https://github.com/liz589/estetica-ambar

## Tecnologías

- Angular y TypeScript.
- Firebase Authentication.
- Cloud Firestore.
- HTML y CSS.
- Git y GitHub.
- Vercel.

Las versiones de las dependencias están registradas en package.json y package-lock.json.

## Funciones

### Visitante

- Consultar categorías y tratamientos.
- Revisar descripciones, duración y disponibilidad.
- Registrarse e iniciar sesión.

### Clienta

- Confirmar una cita con una profesional disponible.
- Consultar sus propias reservas.
- Cancelar reservas confirmadas antes de su inicio.
- Cerrar sesión.

### Administradora

- Crear y editar categorías.
- Gestionar imágenes del catálogo.
- Crear, editar y activar o desactivar servicios.
- Registrar y editar profesionales y especialidades.
- Configurar horarios por profesional y fecha.
- Consultar reservas por fecha y estado.
- Cancelar citas y marcar como atendidas las que finalizaron.

## Instalación y ejecución

Se requiere Node.js y npm compatibles con la versión de Angular del proyecto.

```bash
git clone https://github.com/liz589/estetica-ambar.git
cd estetica-ambar
npm ci
npm start
```

Abrir http://localhost:4200/.

Para generar la versión de producción:

```bash
npm run build
```

La salida utilizada en Vercel es dist/web/browser.

## Configuración de Firebase

1. Registrar una aplicación web en Firebase.
2. Activar Correo electrónico/contraseña en Authentication.
3. Crear Cloud Firestore.
4. Configurar src/app/firebase.ts con los datos de la aplicación web, conservando las exportaciones auth y db.
5. Publicar las reglas de seguridad correspondientes a la versión del proyecto.
6. Comprobar los dominios autorizados para desarrollo y publicación.

Las reglas de Firestore controlan el acceso por rol y propiedad de las reservas.

No se deben publicar contraseñas, tokens de sesión ni claves privadas de cuentas de servicio.

## Asignación de administradora

El registro público crea cuentas de clienta.

Para asignar una administradora, la responsable del proyecto debe:

1. Registrar la cuenta.
2. Obtener su UID desde Firebase Authentication.
3. Crear en Firestore el documento administradores/UID.
4. Agregar el campo activo de tipo booleano con valor true.

Este permiso se asigna desde la consola y no desde el registro público.

Las credenciales de evaluación se entregan al docente por un canal privado.

## Modelo de datos

| Colección | Información |
| --- | --- |
| categorias | Nombre, descripción, imagen y estado. |
| servicios | Categoría, nombre, descripción, duración y estado. |
| profesionales | Nombre, especialidades y estado. |
| horarios | Profesional, fecha y franjas de atención. |
| reservas | Clienta, servicio, profesional, fecha, inicio, fin y estado. |
| disponibilidad | Ocupación pública sin datos personales de la clienta. |
| administradores | Permiso administrativo asociado al UID. |

## Disponibilidad y reservas

- Zona horaria: America/Guayaquil.
- Horario por defecto: 09:00–13:00 y 14:00–18:00.
- Los horarios por fecha permiten configurar excepciones.
- El intervalo completo debe caber en una franja disponible.
- La profesional y el servicio deben estar activos y ser compatibles.
- Se comprueba la ocupación persistida antes de confirmar.
- Cancelar conserva la reserva y libera el horario.
- Los estados son CONFIRMADA, CANCELADA y ATENDIDA.

## Estructura

- src/app/paginas: pantallas de la aplicación.
- src/app/componentes: componentes de gestión.
- src/app/servicios: autenticación y operaciones con Firebase.
- src/app/guards: protección de rutas.
- public: recursos estáticos.

## Pruebas

Se deben comprobar registro, acceso, reservas, cancelación, persistencia al recargar, horarios ocupados, permisos y funcionamiento en móvil.

Las evidencias y resultados se documentan junto al informe de Fase I.

## Limitaciones

La Fase I no incluye pagos ni notificaciones externas.

La comprobación previa de disponibilidad no garantiza exclusión ante solicitudes simultáneas. Esa garantía adicional corresponde al backend de Fase II.

Las reservas antiguas pueden no contener los datos de contacto incorporados posteriormente.

## Uso de inteligencia artificial

Se utilizó ChatGPT para explicar conceptos, proponer y generar código, revisar errores, ajustar interfaces y apoyar la documentación.

Las integrantes son responsables de revisar, probar y explicar el contenido incorporado.