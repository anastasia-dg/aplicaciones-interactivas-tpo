## Datos cargados mediante el seed

El seed es idempotente y permite preparar los datos
necesarios para la demostración.

### Catálogo de propiedades

Se generan 256 propiedades publicadas, distribuidas entre:

- 2 operaciones: Venta y Alquiler.
- 4 tipos: Casa, Departamento, Terreno y Local.
- 4 zonas: Centro, Sur, Norte y Mar Azul.
- 8 propiedades por cada combinación.
- Diferentes precios y amenities.


## Preparación

Antes de comenzar:

- Tener la base de datos iniciada.
- Tener el backend y el frontend funcionando.
- Tener los datos del seed cargados.
- Tener abierto el archivo request.http.
- Verificar los estados y precios iniciales de las propiedades.

Para ejecutar el seed desde la carpeta back:

```bash
npx tsx src/seeds/seed-alertas.ts
```

## Datos de prueba

### Vendedores

| Vendedor | Email |
|---|---|
| Vendedor 1 | final.alertas.1@example.com |
| Vendedor 2 | final.alertas.2@example.com |

Contraseña de ambos: `DemoFinal2026!`

### Propiedades

| ID | Propiedad | Precio inicial | Estado |
|---|---|---|---|
| 275 | Final demo publicar | USD 95.000 | BORRADOR |
| 276 | Final demo bajar precio | USD 100.000 | PUBLICADA |
| 277 | Final demo encima del rango | USD 105.000 | PUBLICADA |
| 278 | Final demo historial | USD 90.000 | PUBLICADA |
| 279 | Final demo no disponible | USD 85.000 | PAUSADA |
| 280 | Final demo propiedad ajena | USD 95.000 | PUBLICADA |

837e80a299b87c960ad1226d34c493ecfe5a391bb35b47ff8de976e7e9f168a0

### Alertas

Alerta activa:

`1350aa2d3c5499e0cc84fce65bb83a8e64167c570e673b737e69392965aad1c5`

Alerta pausada:

`f2c89182989546f3bf9eec303061a887aea4d5e9044fd06b3a5b522a4d39d9a3`

Alerta vencida:

`4ecaded07c9f460102d74c9148d477346fdf98751b841e34eff8981cff9b25d1`

Alerta con novedades:

`decf1e82335acd9453127c64043d2a154344f5dfb2ceb1dbf903ac8682cfffae`

Teléfono con cinco alertas: `1100000105`.

## 1. Listado y filtros (3 minutos)

- Ingresar al home.
- Mostrar la cantidad de propiedades y la paginación.
- Filtrar por operación, tipo y zona, por separado.
- Mostrar búsquedas con muchas, pocas y ninguna coincidencia.

Ejemplos:

- Muchas: venta de casas.
- Pocas: venta de casas en Centro, hasta USD 90.000, con cochera y parrilla.
- Ninguna: venta de casas hasta USD 1.

Resultado esperado: los filtros funcionan y la cantidad
de coincidencias cambia según los criterios seleccionados.

## 2. Guardar una búsqueda (3 minutos)

Realizar una búsqueda con los siguientes criterios:

- Operación: Venta.
- Tipo: Casa.
- Zona: Centro.
- Moneda: USD.
- Precio máximo: 100.000.

Presionar Guardar búsqueda.

Ingresar:

- Nombre: Interesado demo.
- Teléfono: 1100000199.

Mostrar la previsualización, crear la alerta y copiar
el código de seguimiento.

Consultar la alerta con el código generado.

Resultado esperado: se crea una alerta activa sin
novedades anteriores.

## 3. Publicar una propiedad (3 minutos)

- Iniciar sesión con el vendedor 1.
- Ingresar a la propiedad 275. http://localhost:5173/panel/propiedades/275/editar
- Publicar la propiedad.
- Consultar nuevamente la alerta creada.

Resultado esperado: aparece una novedad de publicación.

## 4. Bajas de precio (3 minutos)

### Propiedad dentro del rango

- Ingresar a la propiedad 276. http://localhost:5173/panel/propiedades/276/editar
- Cambiar el precio de USD 100.000 a USD 90.000.
- Consultar la alerta.

Resultado esperado: aparece una novedad de baja de precio
con una reducción del 10%.

### Propiedad fuera del rango

- Ingresar a la propiedad 277. http://localhost:5173/panel/propiedades/277/editar
- Cambiar el precio de USD 105.000 a USD 99.000.
- Consultar la alerta.

Resultado esperado: la propiedad ahora coincide con los
criterios y genera una novedad.

## 5. Historial y actividad (3 minutos)

- Ingresar al detalle de la propiedad 278.  http://localhost:5173/propiedades/278
- Mostrar su historial de precios, con subas y bajas.
- Mostrar una propiedad con baja de precio en el home.
- Ingresar al panel del vendedor.
- Mostrar la cantidad de alertas coincidentes.
- Ingresar a Actividad y mostrar los eventos generados.
- Marcar una actividad como leída.

Resultado esperado: los cambios de precio quedan registrados
y el vendedor puede consultar su actividad.

## 6. Administración de alertas (5 minutos)

Consultar la alerta Final demo bandeja.

Mostrar:

- Novedades vistas y sin ver.
- Paginación.
- Filtros de novedades.
- Una propiedad que ya no está disponible.
- Marcar una novedad como vista.
- Marcar todas como vistas.
- Editar los criterios de la alerta.

Consultar también las alertas activa, pausada y vencida.

Reactivar la alerta vencida.

Resultado esperado: se pueden administrar las alertas
y sus novedades según su estado.

## 7. Casos que no generan novedades (3 minutos)

Utilizar la alerta creada en el paso 2.

### Suba de precio

Cambiar el precio de la propiedad 276 de USD 90.000
a USD 95.000.

Resultado esperado: se registra el cambio en el historial,
pero no se genera una novedad.

### Republicación

Pausar la propiedad 275 y volver a publicarla.

Resultado esperado: no se genera una novedad repetida.

### Alerta pausada

- Pausar la alerta.
- Bajar el precio de la propiedad 276 de USD 95.000
  a USD 85.000.
- Reactivar la alerta.

Resultado esperado: no aparece una novedad por el cambio
realizado mientras estaba pausada.

### Eliminación

Eliminar la alerta creada y consultar nuevamente su código.

Resultado esperado: la alerta deja de estar disponible.

## 8. Validaciones y permisos (3 minutos)

Utilizar el archivo request.http.

Mostrar los siguientes casos:

| Caso | Resultado esperado |
|---|---|
| Precio sin moneda | 400 |
| Rango de precios incorrecto | 400 |
| Crear una sexta alerta | 409 |
| Código de seguimiento inexistente | 404 |
| Propietario consulta coincidencias | 200 |
| Otro vendedor consulta coincidencias | 403 |
| Consulta sin autenticación | 401 |

Ejecutar primero los pedidos de login DE LOS DOS VENDEDORES para obtener
los tokens de ambos vendedores.

## 9. Modificaciones simultáneas (2 minutos)

Ejecutar desde la raíz del proyecto:

```bash
node demo-simultaneidad.cjs
```

El script realiza dos modificaciones de precio simultáneas
sobre una misma propiedad.

Mostrar el historial de precios resultante.

Resultado esperado: ambas modificaciones se realizan
correctamente y el historial mantiene la relación entre
el precio anterior y el precio nuevo.

## Duración total

| Caso | Tiempo |
|---|---|
| Listado y filtros | 3 minutos |
| Guardar búsqueda | 3 minutos |
| Publicar propiedad | 3 minutos |
| Bajas de precio | 3 minutos |
| Historial y actividad | 3 minutos |
| Administración de alertas | 5 minutos |
| Casos sin novedades | 3 minutos |
| Validaciones y permisos | 3 minutos |
| Modificaciones simultáneas | 2 minutos |
| **Total** | **28 minutos** |
