import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { AppDataSource } from "../config/data-source";
import { Vendedor } from "../entities/vendedor.entity";
import { Inmobiliaria } from "../entities/inmobiliaria.entity";
import { Propiedad } from "../entities/propiedad.entity";
import { FotoPropiedad } from "../entities/foto-propiedad.entity";
import { Alerta } from "../entities/alerta.entity";
import { HistorialPrecio } from "../entities/historial-precio.entity";
import { Novedad } from "../entities/novedad.entity";
import {
  EstadoPropiedad,
  TipoOperacion,
  TipoPropiedad,
  EstadoAlerta,
  TipoNovedad,
} from "../entities/enums";


// OBTENER UNA FECHA ANTERIOR

function haceDias(dias: number): Date {

  const fecha = new Date();

  fecha.setDate(fecha.getDate() - dias);

  return fecha;
}


// SEED DEL FINAL

async function seed(): Promise<void> {

  try {

    // Conectamos con PostgreSQL.
    await AppDataSource.initialize();

    console.log("Cargando datos del final...");


    // Iniciamos una transaccion.
    await AppDataSource.transaction(async (manager) => {


      // Obtenemos los repositorios.

      const vendedorRepo =
        manager.getRepository(Vendedor);

      const inmobiliariaRepo =
        manager.getRepository(Inmobiliaria);

      const propiedadRepo =
        manager.getRepository(Propiedad);

      const fotoRepo =
        manager.getRepository(FotoPropiedad);

      const alertaRepo =
        manager.getRepository(Alerta);

      const historialRepo =
        manager.getRepository(HistorialPrecio);

      const novedadRepo =
        manager.getRepository(Novedad);


      // Evitamos que se ejecuten dos seeds
      // simultaneamente.

      await manager.query(
        "SELECT pg_advisory_xact_lock(8102, 1)"
      );


      // =========================================
      // CREAR VENDEDORES E INMOBILIARIAS
      // =========================================

      async function prepararVendedor(
        numero: number
      ): Promise<Inmobiliaria> {

        const email =
          `final.alertas.${numero}@example.com`;


        // Buscamos si el vendedor ya existe.
        let vendedor = await vendedorRepo.findOne({

          where: { email },

        });


        // Si no existe, lo creamos.
        if (!vendedor) {

          const contrasenaHash =
            await bcrypt.hash("DemoFinal2026!", 10);

          vendedor = vendedorRepo.create({

            nombreCompleto: `Vendedor demo ${numero}`,

            email,

            contrasenaHash,

            telefono: `110000000${numero}`,

          });

          vendedor =
            await vendedorRepo.save(vendedor);
        }


        // Buscamos su inmobiliaria.
        let inmobiliaria =
          await inmobiliariaRepo.findOne({

            where: {

              vendedor: {
                id: vendedor.id,
              },

            },

          });


        // Si no existe, la creamos.
        if (!inmobiliaria) {

          inmobiliaria = inmobiliariaRepo.create({

            nombre: `Inmobiliaria demo alertas ${numero}`,

            descripcion: "Inmobiliaria de prueba del final",

            urlLogo: null,

            telefonoContacto: `110000000${numero}`,

            emailContacto: email,

            direccionOficina: null,

            vendedor,

          });

          inmobiliaria =
            await inmobiliariaRepo.save(inmobiliaria);
        }


        return inmobiliaria;
      }


      // Creamos dos vendedores diferentes.

      const inmobiliaria =
        await prepararVendedor(1);

      const otraInmobiliaria =
        await prepararVendedor(2);


      // =========================================
      // FUNCION PARA CREAR PROPIEDADES
      // =========================================

      async function prepararPropiedad(

        titulo: string,

        tipo: TipoPropiedad,

        operacion: TipoOperacion,

        zona: string,

        precio: number,

        estado: EstadoPropiedad =
          EstadoPropiedad.PUBLICADA,

        inmobiliariaDuena: Inmobiliaria =
          inmobiliaria

      ): Promise<Propiedad> {


        // Comprobamos si la propiedad ya existe.

        let propiedad = await propiedadRepo.findOne({

          where: {

            titulo,

            inmobiliaria: {
              id: inmobiliariaDuena.id,
            },

          },

        });


        // Si no existe, la creamos.

        if (!propiedad) {


          // Comprobamos si es un terreno.

          const esTerreno =
            tipo === TipoPropiedad.TERRENO;


          // Elegimos la moneda segun la operacion.

          const moneda: "ARS" | "USD" =
            operacion === TipoOperacion.VENTA
              ? "USD"
              : "ARS";


          propiedad = propiedadRepo.create({

            titulo,

            descripcion:
              "Propiedad de prueba para el final.",

            tipo,

            operacion,

            precio: precio.toFixed(2),

            moneda,

            zona,

            direccion: "Calle Demo 100",

            superficieTotalM2: "120.00",

            superficieCubiertaM2:
              esTerreno ? null : "80.00",

            ambientes:
              esTerreno ? null : 3,

            dormitorios:
              esTerreno ? null : 2,

            banios:
              esTerreno ? null : 1,

            antiguedadAnios:
              esTerreno ? null : 5,

            tags:
              esTerreno
                ? []
                : ["cochera", "parrilla"],

            estado,

            inmobiliaria: inmobiliariaDuena,

          });


          // Guardamos la propiedad.

          propiedad =
            await propiedadRepo.save(propiedad);
        }


        // Comprobamos si tiene fotos.

        const cantidadFotos =
          await fotoRepo.count({

            where: {

              propiedad: {
                id: propiedad.id,
              },

            },

          });


        // Si no tiene fotos, agregamos una portada.

        if (cantidadFotos === 0) {

          const foto = fotoRepo.create({

            propiedad,

            orden: 1,

            esPortada: true,

            url: "https://placehold.co/800x500?text=Propiedad+demo",

          });

          await fotoRepo.save(foto);
        }


        return propiedad;
      }


      // =========================================
      // CREAR PROPIEDADES PARA EL CATALOGO
      // =========================================

      const operaciones = [

        TipoOperacion.VENTA,

        TipoOperacion.ALQUILER,

      ];


      const tipos = [

        TipoPropiedad.CASA,

        TipoPropiedad.DEPARTAMENTO,

        TipoPropiedad.TERRENO,

        TipoPropiedad.LOCAL,

      ];


      const zonas = [

        "Centro",

        "Sur",

        "Norte",

        "Mar Azul",

      ];


      const catalogo: Propiedad[] = [];


      // Creamos propiedades para cada combinacion
      // de operacion, tipo y zona.

      for (const operacion of operaciones) {

        for (const tipo of tipos) {

          for (const zona of zonas) {

            for (let i = 1; i <= 8; i++) {


              // Calculamos precios diferentes.

              const precio =
                operacion === TipoOperacion.VENTA
                  ? 80000 + i * 10000
                  : 200000 + i * 50000;


              const titulo =
                `Final demo ${operacion} ${tipo} ${zona} ${i}`;


              const propiedad =
                await prepararPropiedad(

                  titulo,

                  tipo,

                  operacion,

                  zona,

                  precio

                );

                // Variamos las amenities de las propiedades del catálogo.
                const opcionesAmenities = [
                ["cochera", "parrilla"],
                ["pileta", "jardin"],
                ["balcon", "ascensor"],
                ["aire acondicionado", "calefaccion"],
                ["patio", "admite mascotas"],
                ["cochera", "seguridad 24 hs"],
                ["terraza", "parrilla"],
                ["gimnasio", "sum"],
                ];

                const amenities =
                tipo === TipoPropiedad.TERRENO
                    ? []
                    : opcionesAmenities[i - 1];

                // Actualizamos las características sin duplicar propiedades.
                propiedad.tags = amenities;

                await propiedadRepo.save(propiedad);


              catalogo.push(propiedad);
            }
          }
        }
      }


      console.log("Catalogo de 256 propiedades preparado");


      // =========================================
      // PROPIEDADES ESPECIALES PARA LA DEMO
      // =========================================


      // Propiedad lista para publicarse.

      const borrador = await prepararPropiedad(

        "Final demo publicar",

        TipoPropiedad.CASA,

        TipoOperacion.VENTA,

        "Centro",

        95000,

        EstadoPropiedad.BORRADOR

      );


      // Propiedad publicada lista para bajar de precio.

      const propiedadBaja = await prepararPropiedad(

        "Final demo bajar precio",

        TipoPropiedad.CASA,

        TipoOperacion.VENTA,

        "Centro",

        100000

      );


      // Propiedad que inicialmente supera
      // el precio maximo de la alerta.

      const propiedadSuperior = await prepararPropiedad(

        "Final demo encima del rango",

        TipoPropiedad.CASA,

        TipoOperacion.VENTA,

        "Centro",

        105000

      );


      // Propiedad con varios cambios de precio.

      const propiedadHistorial = await prepararPropiedad(

        "Final demo historial",

        TipoPropiedad.CASA,

        TipoOperacion.VENTA,

        "Centro",

        90000

      );


      // Propiedad que ya no se encuentra publicada.

      const propiedadNoDisponible =
        await prepararPropiedad(

          "Final demo no disponible",

          TipoPropiedad.CASA,

          TipoOperacion.VENTA,

          "Centro",

          85000,

          EstadoPropiedad.PAUSADA

        );


      // Propiedad perteneciente a otro vendedor.

      const propiedadAjena = await prepararPropiedad(

        "Final demo propiedad ajena",

        TipoPropiedad.CASA,

        TipoOperacion.VENTA,

        "Centro",

        95000,

        EstadoPropiedad.PUBLICADA,

        otraInmobiliaria

      );


      // =========================================
      // FUNCION PARA CREAR ALERTAS
      // =========================================

      async function prepararAlerta(

        nombre: string,

        telefono: string,

        estado: EstadoAlerta,

        busquedaAmplia: boolean = false

      ): Promise<Alerta> {


        // Comprobamos si la alerta ya existe.

        let alerta = await alertaRepo.findOne({

          where: {

            nombre,

            telefono,

          },

        });


        // Si no existe, la creamos.

        if (!alerta) {

          alerta = alertaRepo.create({

            nombre,

            telefono,

            codigoSeguimiento:
              randomBytes(32).toString("hex"),

            operacion: TipoOperacion.VENTA,

            tipo: TipoPropiedad.CASA,

            moneda:
              busquedaAmplia ? null : "USD",

            precioMin: null,

            precioMax:
              busquedaAmplia ? null : "100000.00",

            zonas:
              busquedaAmplia ? [] : ["centro"],

            ambientesMin: null,

            amenities: [],

            estado,

            // Si esta vencida,
            // simulamos una visita hace 100 dias.

            ultimaVisita:
              estado === EstadoAlerta.VENCIDA
                ? haceDias(100)
                : new Date(),

          });


          alerta = await alertaRepo.save(alerta);
        }


        return alerta;
      }


      // =========================================
      // ALERTAS EN LOS TRES ESTADOS
      // =========================================

      const alertaActiva = await prepararAlerta(

        "Final demo activa",

        "1100000101",

        EstadoAlerta.ACTIVA

      );


      const alertaPausada = await prepararAlerta(

        "Final demo pausada",

        "1100000102",

        EstadoAlerta.PAUSADA

      );


      const alertaVencida = await prepararAlerta(

        "Final demo vencida",

        "1100000103",

        EstadoAlerta.VENCIDA

      );


      // Alerta con varias paginas de novedades.

      const alertaBandeja = await prepararAlerta(

        "Final demo bandeja",

        "1100000104",

        EstadoAlerta.ACTIVA,

        true

      );


      // =========================================
      // TELEFONO CON CINCO ALERTAS
      // =========================================

      for (let i = 1; i <= 5; i++) {

        await prepararAlerta(

          `Final demo limite ${i}`,

          "1100000105",

          EstadoAlerta.ACTIVA

        );
      }


      // =========================================
      // HISTORIAL DE PRECIOS
      // =========================================


      // Comprobamos si ya tiene historial.

      const cantidadHistorial =
        await historialRepo.count({

          where: {

            propiedad: {

              id: propiedadHistorial.id,

            },

          },

        });


      // Si no tiene historial,
      // cargamos tres cambios de precio.

      if (cantidadHistorial === 0) {


        const precios = [

          120000,

          100000,

          110000,

          90000,

        ];


        for (let i = 1; i < precios.length; i++) {


          const historial = historialRepo.create({

            propiedad: propiedadHistorial,

            precioAnterior:
              precios[i - 1].toFixed(2),

            precioNuevo:
              precios[i].toFixed(2),

            monedaAnterior: "USD",

            moneda: "USD",

            fechaCreacion: haceDias(10 - i),

          });


          await historialRepo.save(historial);
        }
      }


      // =========================================
      // NOVEDADES DE NUEVAS PUBLICACIONES
      // =========================================


      // Obtenemos las casas en venta del catalogo.

      const casasVenta = catalogo.filter(

        (propiedad) =>

          propiedad.tipo === TipoPropiedad.CASA &&

          propiedad.operacion === TipoOperacion.VENTA

      );


      // Seleccionamos 24 casas.

      const propiedadesNovedades =
        casasVenta.slice(0, 24);


      // Agregamos una propiedad no disponible.

      propiedadesNovedades.push(
        propiedadNoDisponible
      );


      // Creamos las novedades.

      for (
        let i = 0;
        i < propiedadesNovedades.length;
        i++
      ) {


        const propiedad =
          propiedadesNovedades[i];


        // Buscamos si la novedad ya existe.

        const existente =
          await novedadRepo.findOne({

            where: {

              alerta: {

                id: alertaBandeja.id,

              },

              propiedad: {

                id: propiedad.id,

              },

              tipo: TipoNovedad.NUEVA_PUBLICACION,

            },

          });


        // Si ya existe, no la duplicamos.

        if (!existente) {

          const novedad = novedadRepo.create({

            alerta: alertaBandeja,

            propiedad,

            tipo: TipoNovedad.NUEVA_PUBLICACION,

            historialPrecio: null,

            // Algunas vistas y otras sin ver.
            vista: i % 3 === 0,

            fechaCreacion: haceDias(4),

          });


          await novedadRepo.save(novedad);
        }
      }


      // =========================================
      // NOVEDADES POR BAJAS DE PRECIO
      // =========================================


      // Obtenemos el historial de la propiedad.

      const cambios = await historialRepo.find({

        where: {

          propiedad: {

            id: propiedadHistorial.id,

          },

        },

        order: {

          id: "ASC",

        },

      });


      // Recorremos los cambios.

      for (const cambio of cambios) {


        // Comprobamos si fue una baja.

        const bajoPrecio =

          Number(cambio.precioNuevo) <
          Number(cambio.precioAnterior);


        // Si no bajo, no generamos novedad.

        if (!bajoPrecio) {
          continue;
        }


        // Si cambio de moneda, tampoco.

        if (cambio.monedaAnterior !== cambio.moneda) {
          continue;
        }


        // Comprobamos si ya existe la novedad.

        const existente =
          await novedadRepo.findOne({

            where: {

              alerta: {

                id: alertaBandeja.id,

              },

              tipo: TipoNovedad.BAJA_DE_PRECIO,

              historialPrecio: {

                id: cambio.id,

              },

            },

          });


        if (!existente) {

          const novedad = novedadRepo.create({

            alerta: alertaBandeja,

            propiedad: propiedadHistorial,

            tipo: TipoNovedad.BAJA_DE_PRECIO,

            historialPrecio: cambio,

            vista: false,

            fechaCreacion: cambio.fechaCreacion,

          });


          await novedadRepo.save(novedad);
        }
      }


      // =========================================
      // MOSTRAR DATOS PARA LA DEMOSTRACION
      // =========================================

      console.log("");

      console.log("==============================");

      console.log("SEED DEL FINAL COMPLETADO");

      console.log("==============================");


      console.log("");

      console.log("VENDEDOR 1");

      console.log("Email: final.alertas.1@example.com");

      console.log("Contrasena: DemoFinal2026!");


      console.log("");

      console.log("VENDEDOR 2");

      console.log("Email: final.alertas.2@example.com");

      console.log("Contrasena: DemoFinal2026!");


      console.log("");

      console.log("IDS DE PROPIEDADES");

      console.log("Borrador:", borrador.id);

      console.log("Bajar precio:", propiedadBaja.id);

      console.log("Encima del rango:", propiedadSuperior.id);

      console.log("Historial:", propiedadHistorial.id);

      console.log("No disponible:", propiedadNoDisponible.id);

      console.log("Propiedad ajena:", propiedadAjena.id);


      console.log("");

      console.log("CODIGOS DE SEGUIMIENTO");

      console.log(
        "ACTIVA:",
        alertaActiva.codigoSeguimiento
      );

      console.log(
        "PAUSADA:",
        alertaPausada.codigoSeguimiento
      );

      console.log(
        "VENCIDA:",
        alertaVencida.codigoSeguimiento
      );

      console.log(
        "BANDEJA:",
        alertaBandeja.codigoSeguimiento
      );


      console.log("");

      console.log(
        "Telefono con cinco alertas: 1100000105"
      );

      console.log("==============================");

    });

  } catch (error) {

    console.error("ERROR AL EJECUTAR EL SEED");

    console.error(error);

    process.exitCode = 1;

  } finally {

    // Cerramos la conexion con PostgreSQL.

    if (AppDataSource.isInitialized) {

      await AppDataSource.destroy();
    }
  }
}


seed();
