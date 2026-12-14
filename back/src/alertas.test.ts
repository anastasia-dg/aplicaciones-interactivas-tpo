import request from "supertest";
import { app } from "./index";
import { AppDataSource } from "./config/data-source";
import { Alerta } from "./entities/alerta.entity";
import { Novedad } from "./entities/novedad.entity";
import { Inmobiliaria } from "./entities/inmobiliaria.entity";
import { novedadService } from "./services/novedad-service";
import { novedadRepository } from "./repositories/novedad.repository";
import {
  EstadoAlerta,
  EstadoPropiedad,
  TipoNovedad,
} from "./entities/enums";


jest.setTimeout(30000);


// CONFIGURACION DE LA BASE DE DATOS DE PRUEBA

beforeAll(async () => {

  // Comprobamos que estamos utilizando
  // el entorno de pruebas.

  if (process.env.NODE_ENV !== "test") {

    throw new Error(
      "Las pruebas requieren NODE_ENV=test"
    );
  }


  if (
    AppDataSource.options.database !==
    "tpo_inmobiliario_test"
  ) {

    throw new Error(
      "La base de datos debe ser la de pruebas"
    );
  }


  if (!process.env.JWT_SECRET) {

    process.env.JWT_SECRET =
      "clave-de-pruebas-de-integracion";
  }


  // Inicializamos la conexion.

  if (!AppDataSource.isInitialized) {

    await AppDataSource.initialize();
  }


  // Ejecutamos las migraciones pendientes.

  await AppDataSource.runMigrations();

});


// LIMPIAR LA BASE ANTES DE CADA PRUEBA

beforeEach(async () => {

  const tablas = AppDataSource.entityMetadatas

    .map(
      (entidad) => `"${entidad.tableName}"`
    )

    .join(", ");


  if (tablas.length > 0) {

    await AppDataSource.query(

      `TRUNCATE ${tablas} RESTART IDENTITY CASCADE`

    );
  }
});


// CERRAR LA CONEXION

afterAll(async () => {

  if (AppDataSource.isInitialized) {

    await AppDataSource.destroy();
  }
});


// Restauramos los metodos simulados
// despues de cada prueba.

afterEach(() => {

  jest.restoreAllMocks();

});


// DATOS AUXILIARES PARA LAS PRUEBAS

let contador = 0;


// CREAR UN VENDEDOR Y SU INMOBILIARIA

async function crearVendedor() {

  contador++;


  const datos = {

    vendedor: {

      nombreCompleto: `Vendedor ${contador}`,

      email: `alertas${contador}@test.com`,

      contrasena: "ClaveSegura123",

      telefono: null,

    },

    inmobiliaria: {

      nombre: `Inmobiliaria ${contador}`,

      descripcion: "Inmobiliaria de prueba",

      telefonoContacto: "2255123456",

      emailContacto: `contacto${contador}@test.com`,

      urlLogo: null,

      direccionOficina: null,

    },
  };


  const registro = await request(app)

    .post("/registro")

    .send(datos);


  expect(registro.status).toBe(201);


  const login = await request(app)

    .post("/login")

    .send({

      email: datos.vendedor.email,

      contrasena: datos.vendedor.contrasena,

    });


  expect(login.status).toBe(200);


  const inmobiliaria = await AppDataSource

    .getRepository(Inmobiliaria)

    .findOne({

      where: {

        nombre: datos.inmobiliaria.nombre,

      },

    });


  expect(inmobiliaria).not.toBeNull();


  return {

    token: login.body.token as string,

    inmobiliariaId: inmobiliaria!.id,

  };
}



// CREAR UNA PROPIEDAD EN BORRADOR

async function crearPropiedad(

  token: string,

  inmobiliariaId: number,

  precio: number = 100000

) {


  const respuesta = await request(app)

    .post("/propiedades")

    .set("Authorization", `Bearer ${token}`)

    .send({

      titulo: "Casa de prueba",

      descripcion: "Casa para probar alertas",

      tipo: "CASA",

      operacion: "VENTA",

      precio,

      moneda: "USD",

      direccion: "Avenida 3 1234",

      zona: "Centro",

      superficieTotalM2: 120,

      superficieCubiertaM2: 80,

      ambientes: 3,

      dormitorios: 2,

      banios: 1,

      tags: ["cochera", "parrilla"],

      inmobiliariaId,

    });


  expect(respuesta.status).toBe(201);


  return respuesta.body.id as number;
}



// AGREGAR UNA FOTO DE PORTADA

async function agregarFoto(

  token: string,

  propiedadId: number

) {


  const respuesta = await request(app)

    .post(`/fotos-propiedad/propiedad/${propiedadId}`)

    .set("Authorization", `Bearer ${token}`)

    .send({

      url: "https://ejemplo.com/casa.jpg",

      orden: 0,

      esPortada: true,

    });


  expect(respuesta.status).toBe(201);
}



// PUBLICAR UNA PROPIEDAD

async function publicarPropiedad(

  token: string,

  propiedadId: number

) {


  await agregarFoto(token, propiedadId);


  const respuesta = await request(app)

    .patch(`/propiedades/${propiedadId}/estado`)

    .set("Authorization", `Bearer ${token}`)

    .send({

      estado: EstadoPropiedad.PUBLICADA,

    });


  expect(respuesta.status).toBe(200);
}



// DATOS DE UNA ALERTA

function datosAlerta(

  telefono: string = "2267400000"

) {


  return {

    nombre: "Interesado de prueba",

    telefono,

    operacion: "VENTA",

    tipo: "CASA",

    moneda: "USD",

    precioMax: 100000,

    zonas: [],

    amenities: [],

  };
}



// CREAR UNA ALERTA

async function crearAlerta(

  telefono: string = "2267400000"

) {


  const respuesta = await request(app)

    .post("/alertas")

    .send(datosAlerta(telefono));


  expect(respuesta.status).toBe(201);


  return respuesta.body.codigoSeguimiento as string;
}



// CONSULTAR UNA ALERTA

async function consultarAlerta(codigo: string) {


  const respuesta = await request(app)

    .get(`/alertas/${codigo}`);


  expect(respuesta.status).toBe(200);


  return respuesta.body;
}



// MODIFICAR EL PRECIO

async function modificarPrecio(

  token: string,

  propiedadId: number,

  precio: number

) {


  return request(app)

    .patch(`/propiedades/${propiedadId}`)

    .set("Authorization", `Bearer ${token}`)

    .send({ precio });
}



// ==================================================
// CREACION Y VALIDACION DE ALERTAS
// ==================================================

describe("Creacion y validacion de alertas", () => {


  test("Crea una alerta y devuelve su codigo", async () => {


    const codigo = await crearAlerta();


    expect(codigo).toMatch(/^[a-f0-9]{64}$/);


    const alerta = await consultarAlerta(codigo);


    expect(alerta.estado).toBe(
      EstadoAlerta.ACTIVA
    );


    expect(alerta.novedades).toHaveLength(0);
  });



  test("No devuelve el telefono completo", async () => {


    const codigo = await crearAlerta();


    const alerta = await consultarAlerta(codigo);


    expect(alerta.telefono).toBeUndefined();


    expect(alerta.telefonoOculto).toBe(
      "******0000"
    );
  });



  test("Rechaza una alerta sin criterios adicionales", async () => {


    const respuesta = await request(app)

      .post("/alertas")

      .send({

        nombre: "Interesado",

        telefono: "2267400000",

        operacion: "VENTA",

      });


    expect(respuesta.status).toBe(400);
  });



  test("Rechaza un precio negativo", async () => {


    const respuesta = await request(app)

      .post("/alertas")

      .send({

        ...datosAlerta(),

        precioMax: -100,

      });


    expect(respuesta.status).toBe(400);
  });



  test("Rechaza un rango de precios incorrecto", async () => {


    const respuesta = await request(app)

      .post("/alertas")

      .send({

        ...datosAlerta(),

        precioMin: 150000,

        precioMax: 100000,

      });


    expect(respuesta.status).toBe(400);
  });



  test("Rechaza un precio sin moneda", async () => {


    const respuesta = await request(app)

      .post("/alertas")

      .send({

        nombre: "Interesado",

        telefono: "2267400000",

        operacion: "VENTA",

        precioMax: 100000,

      });


    expect(respuesta.status).toBe(400);
  });



  test("Rechaza una amenity inexistente", async () => {


    const respuesta = await request(app)

      .post("/alertas")

      .send({

        ...datosAlerta(),

        amenities: ["inexistente"],

      });


    expect(respuesta.status).toBe(400);
  });



  test("Rechaza una zona inexistente", async () => {


    const respuesta = await request(app)

      .post("/alertas")

      .send({

        ...datosAlerta(),

        zonas: ["Zona inexistente"],

      });


    expect(respuesta.status).toBe(400);
  });



  test("No permite mas de cinco zonas", async () => {


    const respuesta = await request(app)

      .post("/alertas")

      .send({

        ...datosAlerta(),

        zonas: [

          "Centro",

          "Norte",

          "Sur",

          "Mar Azul",

          "Las Gaviotas",

          "Mar de las Pampas",

        ],

      });


    expect(respuesta.status).toBe(400);
  });



  test("Devuelve 404 si el codigo no existe", async () => {


    const codigo = "a".repeat(64);


    const respuesta = await request(app)

      .get(`/alertas/${codigo}`);


    expect(respuesta.status).toBe(404);
  });

});



// ==================================================
// LIMITE DE ALERTAS POR TELEFONO
// ==================================================

describe("Limite de alertas por telefono", () => {


  test("No permite crear una sexta alerta", async () => {


    for (let i = 0; i < 5; i++) {

      await crearAlerta();
    }


    const respuesta = await request(app)

      .post("/alertas")

      .send(datosAlerta());


    expect(respuesta.status).toBe(409);
  });



  test("Normaliza espacios y guiones del telefono", async () => {


    for (let i = 0; i < 5; i++) {

      await crearAlerta("2267400000");
    }


    const respuesta = await request(app)

      .post("/alertas")

      .send(

        datosAlerta("2267-400000")

      );


    expect(respuesta.status).toBe(409);
  });



  test("Controla seis creaciones simultaneas", async () => {


    // Ejecutamos seis solicitudes al mismo tiempo.

    const solicitudes = Array.from(

      { length: 6 },

      () => request(app)

        .post("/alertas")

        .send(datosAlerta())

    );


    const respuestas = await Promise.all(
      solicitudes
    );


    const creadas = respuestas.filter(

      (respuesta) => respuesta.status === 201

    );


    const rechazadas = respuestas.filter(

      (respuesta) => respuesta.status === 409

    );


    expect(creadas).toHaveLength(5);


    expect(rechazadas).toHaveLength(1);


    const cantidad = await AppDataSource

      .getRepository(Alerta)

      .count();


    expect(cantidad).toBe(5);
  });

});



// ==================================================
// PREVISUALIZACION DE COINCIDENCIAS
// ==================================================

describe("Previsualizacion", () => {


  test("Cuenta solamente propiedades publicadas", async () => {


    const vendedor = await crearVendedor();


    const publicada = await crearPropiedad(

      vendedor.token,

      vendedor.inmobiliariaId

    );


    await publicarPropiedad(

      vendedor.token,

      publicada

    );


    // Creamos otra propiedad que queda en borrador.

    await crearPropiedad(

      vendedor.token,

      vendedor.inmobiliariaId

    );


    const respuesta = await request(app)

      .post("/alertas/previsualizar")

      .send({

        operacion: "VENTA",

        tipo: "CASA",

        moneda: "USD",

        precioMax: 100000,

      });


    expect(respuesta.status).toBe(200);


    expect(respuesta.body.cantidad).toBe(1);
  });



  test("Exige todas las amenities solicitadas", async () => {


    const vendedor = await crearVendedor();


    const propiedadId = await crearPropiedad(

      vendedor.token,

      vendedor.inmobiliariaId

    );


    await publicarPropiedad(

      vendedor.token,

      propiedadId

    );


    const respuesta = await request(app)

      .post("/alertas/previsualizar")

      .send({

        operacion: "VENTA",

        amenities: ["cochera", "pileta"],

      });


    expect(respuesta.status).toBe(200);


    expect(respuesta.body.cantidad).toBe(0);
  });

});



// ==================================================
// CICLO DE VIDA DE LAS ALERTAS
// ==================================================

describe("Ciclo de vida", () => {


  test("Permite pausar y reactivar una alerta", async () => {


    const codigo = await crearAlerta();


    const pausa = await request(app)

      .patch(`/alertas/${codigo}/estado`)

      .send({

        estado: EstadoAlerta.PAUSADA,

      });


    expect(pausa.status).toBe(200);


    const pausada = await consultarAlerta(codigo);


    expect(pausada.estado).toBe(
      EstadoAlerta.PAUSADA
    );


    const reactivacion = await request(app)

      .patch(`/alertas/${codigo}/estado`)

      .send({

        estado: EstadoAlerta.ACTIVA,

      });


    expect(reactivacion.status).toBe(200);


    const activa = await consultarAlerta(codigo);


    expect(activa.estado).toBe(
      EstadoAlerta.ACTIVA
    );
  });



  test("Rechaza una transicion incorrecta", async () => {


    const codigo = await crearAlerta();


    const respuesta = await request(app)

      .patch(`/alertas/${codigo}/estado`)

      .send({

        estado: EstadoAlerta.ACTIVA,

      });


    expect(respuesta.status).toBe(409);
  });



  test("Vence una alerta despues de 90 dias", async () => {


    const codigo = await crearAlerta();


    const fechaAnterior = new Date(

      Date.now() - 91 * 24 * 60 * 60 * 1000

    );


    await AppDataSource

      .getRepository(Alerta)

      .update(

        { codigoSeguimiento: codigo },

        { ultimaVisita: fechaAnterior }

      );


    const alerta = await consultarAlerta(codigo);


    expect(alerta.estado).toBe(
      EstadoAlerta.VENCIDA
    );
  });



  test("Permite reactivar una alerta vencida", async () => {


    const codigo = await crearAlerta();


    await AppDataSource

      .getRepository(Alerta)

      .update(

        { codigoSeguimiento: codigo },

        { estado: EstadoAlerta.VENCIDA }

      );


    const respuesta = await request(app)

      .patch(`/alertas/${codigo}/estado`)

      .send({

        estado: EstadoAlerta.ACTIVA,

      });


    expect(respuesta.status).toBe(200);
  });



  test("Permite eliminar una alerta", async () => {


    const codigo = await crearAlerta();


    const respuesta = await request(app)

      .delete(`/alertas/${codigo}`);


    expect(respuesta.status).toBe(204);


    const consulta = await request(app)

      .get(`/alertas/${codigo}`);


    expect(consulta.status).toBe(404);
  });

});



// ==================================================
// GENERACION DE NOVEDADES
// ==================================================

describe("Generacion de novedades", () => {


  test("Una publicacion genera una novedad", async () => {


    const codigo = await crearAlerta();


    const vendedor = await crearVendedor();


    const propiedadId = await crearPropiedad(

      vendedor.token,

      vendedor.inmobiliariaId

    );


    await publicarPropiedad(

      vendedor.token,

      propiedadId

    );


    const alerta = await consultarAlerta(codigo);


    expect(alerta.novedades).toHaveLength(1);


    expect(alerta.novedades[0].tipo).toBe(

      TipoNovedad.NUEVA_PUBLICACION

    );


    expect(alerta.sinVer).toBe(1);
  });



  test("No genera novedades si la propiedad no coincide", async () => {


    const codigo = await crearAlerta();


    const vendedor = await crearVendedor();


    const propiedadId = await crearPropiedad(

      vendedor.token,

      vendedor.inmobiliariaId,

      150000

    );


    await publicarPropiedad(

      vendedor.token,

      propiedadId

    );


    const alerta = await consultarAlerta(codigo);


    expect(alerta.novedades).toHaveLength(0);
  });



  test("Una alerta pausada no recibe novedades", async () => {


    const codigo = await crearAlerta();


    await request(app)

      .patch(`/alertas/${codigo}/estado`)

      .send({

        estado: EstadoAlerta.PAUSADA,

      });


    const vendedor = await crearVendedor();


    const propiedadId = await crearPropiedad(

      vendedor.token,

      vendedor.inmobiliariaId

    );


    await publicarPropiedad(

      vendedor.token,

      propiedadId

    );


    const alerta = await consultarAlerta(codigo);


    expect(alerta.novedades).toHaveLength(0);
  });



  test("No genera novedades por publicaciones anteriores", async () => {


    const vendedor = await crearVendedor();


    const propiedadId = await crearPropiedad(

      vendedor.token,

      vendedor.inmobiliariaId

    );


    await publicarPropiedad(

      vendedor.token,

      propiedadId

    );


    // La alerta se crea despues de publicar.

    const codigo = await crearAlerta();


    const alerta = await consultarAlerta(codigo);


    expect(alerta.novedades).toHaveLength(0);
  });



  test("Reactivar una alerta no genera novedades retroactivas", async () => {


    const codigo = await crearAlerta();


    await request(app)

      .patch(`/alertas/${codigo}/estado`)

      .send({

        estado: EstadoAlerta.PAUSADA,

      });


    const vendedor = await crearVendedor();


    const propiedadId = await crearPropiedad(

      vendedor.token,

      vendedor.inmobiliariaId

    );


    await publicarPropiedad(

      vendedor.token,

      propiedadId

    );


    await request(app)

      .patch(`/alertas/${codigo}/estado`)

      .send({

        estado: EstadoAlerta.ACTIVA,

      });


    const alerta = await consultarAlerta(codigo);


    expect(alerta.novedades).toHaveLength(0);
  });

});



// ==================================================
// HISTORIAL DE PRECIOS
// ==================================================

describe("Historial de precios", () => {


  test("Una baja de precio genera una novedad", async () => {


    const codigo = await crearAlerta();


    const vendedor = await crearVendedor();


    const propiedadId = await crearPropiedad(

      vendedor.token,

      vendedor.inmobiliariaId,

      120000

    );


    await publicarPropiedad(

      vendedor.token,

      propiedadId

    );


    const modificacion = await modificarPrecio(

      vendedor.token,

      propiedadId,

      90000

    );


    expect(modificacion.status).toBe(200);


    const alerta = await consultarAlerta(codigo);


    expect(alerta.novedades).toHaveLength(1);


    expect(alerta.novedades[0].tipo).toBe(

      TipoNovedad.BAJA_DE_PRECIO

    );


    const historial =
      alerta.novedades[0].historialPrecio;


    expect(Number(historial.precioAnterior))

      .toBe(120000);


    expect(Number(historial.precioNuevo))

      .toBe(90000);
  });



  test("Una suba de precio se registra pero no genera novedad", async () => {


    const vendedor = await crearVendedor();


    const propiedadId = await crearPropiedad(

      vendedor.token,

      vendedor.inmobiliariaId

    );


    await publicarPropiedad(

      vendedor.token,

      propiedadId

    );


    const codigo = await crearAlerta();


    const modificacion = await modificarPrecio(

      vendedor.token,

      propiedadId,

      110000

    );


    expect(modificacion.status).toBe(200);


    const alerta = await consultarAlerta(codigo);


    expect(alerta.novedades).toHaveLength(0);


    const historial = await request(app)

      .get(`/propiedades/${propiedadId}/historial-precios`);


    expect(historial.status).toBe(200);


    expect(historial.body).toHaveLength(1);
  });



  test("No genera historial si el precio permanece igual", async () => {


    const vendedor = await crearVendedor();


    const propiedadId = await crearPropiedad(

      vendedor.token,

      vendedor.inmobiliariaId,

      100000

    );


    await publicarPropiedad(

      vendedor.token,

      propiedadId

    );


    const modificacion = await modificarPrecio(

      vendedor.token,

      propiedadId,

      100000

    );


    expect(modificacion.status).toBe(200);


    const historial = await request(app)

      .get(`/propiedades/${propiedadId}/historial-precios`);


    expect(historial.status).toBe(200);


    expect(historial.body).toHaveLength(0);
  });



  test("Las modificaciones simultaneas conservan la cadena de precios", async () => {


    const vendedor = await crearVendedor();


    const propiedadId = await crearPropiedad(

      vendedor.token,

      vendedor.inmobiliariaId,

      150000

    );


    await publicarPropiedad(

      vendedor.token,

      propiedadId

    );


    // Modificamos el precio simultaneamente.

    const respuestas = await Promise.all([

      modificarPrecio(

        vendedor.token,

        propiedadId,

        130000

      ),

      modificarPrecio(

        vendedor.token,

        propiedadId,

        110000

      ),

    ]);


    expect(respuestas[0].status).toBe(200);


    expect(respuestas[1].status).toBe(200);


    const respuesta = await request(app)

      .get(`/propiedades/${propiedadId}/historial-precios`);


    expect(respuesta.status).toBe(200);


    const historial = respuesta.body;


    expect(historial).toHaveLength(2);


    // El historial viene ordenado del mas
    // reciente al mas antiguo.

    expect(

      Number(historial[1].precioAnterior)

    ).toBe(150000);


    // El precio final del primer cambio
    // debe ser el precio inicial del segundo.

    expect(

      Number(historial[0].precioAnterior)

    ).toBe(

      Number(historial[1].precioNuevo)

    );
  });

});



// ==================================================
// REINTENTOS Y CONSISTENCIA
// ==================================================

describe("Reintentos de novedades", () => {


  test("Un error al generar novedades no impide publicar", async () => {


    const codigo = await crearAlerta();


    const vendedor = await crearVendedor();


    const propiedadId = await crearPropiedad(

      vendedor.token,

      vendedor.inmobiliariaId

    );


    // Simulamos un error durante la insercion
    // de las novedades.

    const simulacion = jest.spyOn(

      novedadRepository,

      "crear"

    ).mockRejectedValue(

      new Error("Error simulado")

    );


    // La publicacion debe funcionar igualmente.

    await publicarPropiedad(

      vendedor.token,

      propiedadId

    );


    expect(simulacion).toHaveBeenCalled();


    const alertaSinNovedades =
      await consultarAlerta(codigo);


    expect(
      alertaSinNovedades.novedades
    ).toHaveLength(0);


    // Restauramos el funcionamiento original.

    simulacion.mockRestore();


    // Volvemos a procesar los eventos pendientes.

    await novedadService.procesarPendientes();


    const alerta = await consultarAlerta(codigo);


    expect(alerta.novedades).toHaveLength(1);


    // Repetimos el procesamiento.

    await novedadService.procesarPendientes();


    const alertaFinal = await consultarAlerta(codigo);


    // La novedad no debe duplicarse.

    expect(alertaFinal.novedades).toHaveLength(1);
  });



  test("Un error al generar novedades conserva el precio actualizado", async () => {


    const codigo = await crearAlerta();


    const vendedor = await crearVendedor();


    const propiedadId = await crearPropiedad(

      vendedor.token,

      vendedor.inmobiliariaId,

      120000

    );


    await publicarPropiedad(

      vendedor.token,

      propiedadId

    );


    const simulacion = jest.spyOn(

      novedadRepository,

      "crear"

    ).mockRejectedValue(

      new Error("Error simulado")

    );


    const respuesta = await modificarPrecio(

      vendedor.token,

      propiedadId,

      90000

    );


    expect(respuesta.status).toBe(200);


    expect(

      Number(respuesta.body.precio)

    ).toBe(90000);


    const historial = await request(app)

      .get(`/propiedades/${propiedadId}/historial-precios`);


    expect(historial.status).toBe(200);


    expect(historial.body).toHaveLength(1);


    simulacion.mockRestore();


    await novedadService.procesarPendientes();


    const alerta = await consultarAlerta(codigo);


    expect(alerta.novedades).toHaveLength(1);


    expect(alerta.novedades[0].tipo).toBe(

      TipoNovedad.BAJA_DE_PRECIO

    );
  });

});



// ==================================================
// NOVEDADES VISTAS
// ==================================================

describe("Novedades vistas", () => {


  test("Permite marcar todas las novedades como vistas", async () => {


    const codigo = await crearAlerta();


    const vendedor = await crearVendedor();


    const propiedadId = await crearPropiedad(

      vendedor.token,

      vendedor.inmobiliariaId

    );


    await publicarPropiedad(

      vendedor.token,

      propiedadId

    );


    const respuesta = await request(app)

      .patch(`/alertas/${codigo}/novedades/vistas`)

      .send({

        todas: true,

      });


    expect(respuesta.status).toBe(200);


    const alerta = await consultarAlerta(codigo);


    expect(alerta.sinVer).toBe(0);


    expect(alerta.novedades[0].vista).toBe(true);
  });



  test("Eliminar una alerta elimina sus novedades", async () => {


    const codigo = await crearAlerta();


    const vendedor = await crearVendedor();


    const propiedadId = await crearPropiedad(

      vendedor.token,

      vendedor.inmobiliariaId

    );


    await publicarPropiedad(

      vendedor.token,

      propiedadId

    );


    const respuesta = await request(app)

      .delete(`/alertas/${codigo}`);


    expect(respuesta.status).toBe(204);


    const cantidad = await AppDataSource

      .getRepository(Novedad)

      .count();


    expect(cantidad).toBe(0);
  });

});



// ==================================================
// PERMISOS DEL VENDEDOR
// ==================================================

describe("Permisos del vendedor", () => {


  test("El propietario puede consultar las alertas coincidentes", async () => {


    await crearAlerta();


    const vendedor = await crearVendedor();


    const propiedadId = await crearPropiedad(

      vendedor.token,

      vendedor.inmobiliariaId

    );


    await publicarPropiedad(

      vendedor.token,

      propiedadId

    );


    const respuesta = await request(app)

      .get(`/propiedades/${propiedadId}/alertas-coincidentes`)

      .set("Authorization", `Bearer ${vendedor.token}`);


    expect(respuesta.status).toBe(200);


    expect(respuesta.body).toEqual({

      cantidad: 1,

    });
  });



  test("Otro vendedor no puede consultar las coincidencias", async () => {


    const propietario = await crearVendedor();


    const otroVendedor = await crearVendedor();


    const propiedadId = await crearPropiedad(

      propietario.token,

      propietario.inmobiliariaId

    );


    await publicarPropiedad(

      propietario.token,

      propiedadId

    );


    const respuesta = await request(app)

      .get(`/propiedades/${propiedadId}/alertas-coincidentes`)

      .set(

        "Authorization",

        `Bearer ${otroVendedor.token}`

      );


    expect(respuesta.status).toBe(403);
  });



  test("No permite consultar coincidencias sin autenticacion", async () => {


    const respuesta = await request(app)

      .get("/propiedades/1/alertas-coincidentes");


    expect(respuesta.status).toBe(401);
  });



  test("No permite consultar el historial de un borrador", async () => {


    const vendedor = await crearVendedor();


    const propiedadId = await crearPropiedad(

      vendedor.token,

      vendedor.inmobiliariaId

    );


    const respuesta = await request(app)

      .get(`/propiedades/${propiedadId}/historial-precios`);


    expect(respuesta.status).toBe(404);
  });

});
