const baseUrl = "http://localhost:3000";

async function ejecutarDemo() {

  // Iniciamos sesion con el vendedor.
  const respuestaLogin = await fetch(`${baseUrl}/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      email: "final.alertas.1@example.com",
      contrasena: "DemoFinal2026!"
    })
  });

  if (!respuestaLogin.ok) {
    throw new Error("No se pudo iniciar sesion");
  }

  const { token } = await respuestaLogin.json();

  // Buscamos la propiedad de prueba.
  const parametros = new URLSearchParams({
    texto: "Final demo historial",
    page: "1",
    limit: "10"
  });

  const respuestaPropiedades = await fetch(
    `${baseUrl}/propiedades/mis-propiedades?${parametros}`,
    {
      headers: {
        Authorization: `Bearer ${token}`
      }
    }
  );

  if (!respuestaPropiedades.ok) {
    throw new Error("No se pudieron consultar las propiedades");
  }

  const datos = await respuestaPropiedades.json();

  const propiedad = datos.propiedades.find(
    p => p.titulo === "Final demo historial"
  );

  if (!propiedad || propiedad.estado !== "PUBLICADA") {
    throw new Error("No se encontro la propiedad publicada");
  }

  const id = propiedad.id;
  const precioAnterior = Number(propiedad.precio);

  // Preparamos dos precios diferentes del actual.
  const precio1 = precioAnterior + 1000;
  const precio2 = precioAnterior + 2000;

  function modificarPrecio(precio) {
    return fetch(`${baseUrl}/propiedades/${id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ precio })
    });
  }

  // Ejecutamos las dos solicitudes simultaneamente.
  const respuestas = await Promise.all([
    modificarPrecio(precio1),
    modificarPrecio(precio2)
  ]);

  console.log("Precio inicial:", precioAnterior);

  console.log("Respuesta 1:", respuestas[0].status);
  console.log("Respuesta 2:", respuestas[1].status);

  if (respuestas.some(respuesta => !respuesta.ok)) {
    throw new Error("Una modificacion fallo");
  }

  // Consultamos el historial resultante.
  const respuestaHistorial = await fetch(
    `${baseUrl}/propiedades/${id}/historial-precios`
  );

  if (!respuestaHistorial.ok) {
    throw new Error("No se pudo consultar el historial");
  }

  const historial = await respuestaHistorial.json();

  console.table(historial.slice(0, 2));

  const [ultimo, anterior] = historial;

  // Comprobamos que los precios quedaron encadenados.
  if (
    !ultimo ||
    !anterior ||
    Number(anterior.precioAnterior) !== precioAnterior ||
    Number(ultimo.precioAnterior) !== Number(anterior.precioNuevo) ||
    ![precio1, precio2].includes(Number(anterior.precioNuevo)) ||
    ![precio1, precio2].includes(Number(ultimo.precioNuevo)) ||
    Number(anterior.precioNuevo) === Number(ultimo.precioNuevo)
  ) {
    throw new Error("El historial no quedo encadenado correctamente");
  }

  console.log("Historial encadenado correctamente");
}

ejecutarDemo().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});