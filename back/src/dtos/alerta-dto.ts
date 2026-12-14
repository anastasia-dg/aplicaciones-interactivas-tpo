import { z } from "zod";

import {
  TipoOperacion,
  TipoPropiedad,
  EstadoAlerta,
  TipoNovedad,
  EstadoPropiedad,
} from "../entities/enums";


// AMENITIES
export const amenitiesValidas = [
  "pileta",
  "cochera",
  "balcon",
  "terraza",
  "patio",
  "jardin",
  "parrilla",
  "sum",
  "gimnasio",
  "seguridad 24 hs",
  "ascensor",
  "aire acondicionado",
  "calefaccion",
  "amoblado",
  "admite mascotas",
  "apto profesional",
] as const;


// VALIDACION DE PRECIOS

// El precio tiene que ser mayor a cero
// y respetar la precision de la base de datos

const precioSchema = z
  .number()
  .positive("El precio debe ser mayor a 0")
  .max(999999999999.99, "El precio supera el máximo permitido")
  .refine(
    (precio) => Number(precio.toFixed(2)) === precio,
    "El precio puede tener hasta 2 decimales"
  );


// CAMPOS DE LOS CRITERIOS DE BUSQUEDA

const camposCriteriosSchema = z.object({

  // Operacion obligatoria.
  operacion: z.nativeEnum(TipoOperacion),

  // Tipo de propiedad opcional.
  tipo: z.nativeEnum(TipoPropiedad).optional(),

  // Moneda opcional.
  moneda: z.enum(["ARS", "USD"]).optional(),

  // Rango de precios opcional.
  precioMin: precioSchema.optional(),

  precioMax: precioSchema.optional(),

  // Se permiten hasta 5 zonas.
  zonas: z
    .array(
      z.string()
        .trim()
        .min(1, "La zona no puede estar vacía")
        .max(120)
    )
    .max(5, "Solo se permiten hasta 5 zonas")
    .default([])
    .transform((zonas) => [...new Set(zonas)]),

  // Cantidad minima de ambientes.
  ambientesMin: z
    .number()
    .int("La cantidad de ambientes debe ser un número entero")
    .positive("La cantidad de ambientes debe ser mayor a 0")
    .max(32767)
    .optional(),

  // Solo se permiten amenities validas del TPO.
  amenities: z
    .array(z.enum(amenitiesValidas))
    .default([])
    .transform((amenities) => [...new Set(amenities)]),

}).strict();


// TIPO DE LOS CRITERIOS

export type CriteriosAlertaDto =
  z.infer<typeof camposCriteriosSchema>;


// VALIDACIONES ENTRE DISTINTOS CAMPOS

function validarCriterios(
  datos: CriteriosAlertaDto,
  ctx: z.RefinementCtx
) {

  // Ademas de la operacion, debe existir
  // por lo menos otro criterio.

  const tieneOtroCriterio =
    datos.tipo !== undefined ||
    datos.moneda !== undefined ||
    datos.precioMin !== undefined ||
    datos.precioMax !== undefined ||
    datos.zonas.length > 0 ||
    datos.ambientesMin !== undefined ||
    datos.amenities.length > 0;

  if (!tieneOtroCriterio) {
    ctx.addIssue({
      code: "custom",
      message: "Debés seleccionar al menos un criterio además de la operación",
      path: ["operacion"],
    });
  }

  // Si se indica algun precio,
  // la moneda es obligatoria.

  const tienePrecio =
    datos.precioMin !== undefined ||
    datos.precioMax !== undefined;

  if (tienePrecio && !datos.moneda) {
    ctx.addIssue({
      code: "custom",
      message: "La moneda es obligatoria si indicás un precio",
      path: ["moneda"],
    });
  }


  // El precio minimo no puede superar
  // al precio maximo.

  if (
    datos.precioMin !== undefined &&
    datos.precioMax !== undefined &&
    datos.precioMin > datos.precioMax
  ) {
    ctx.addIssue({
      code: "custom",
      message: "El precio mínimo no puede ser mayor al precio máximo",
      path: ["precioMin"],
    });
  }
}


// DTO PARA PREVISUALIZAR COINCIDENCIAS

// No requiere nombre ni telefono
// Solamente recibe los criterios

export const criteriosAlertaSchema =
  camposCriteriosSchema.superRefine(validarCriterios);


// DTO PARA CREAR UNA ALERTA

export const crearAlertaSchema =
  camposCriteriosSchema.extend({

    // Nombre obligatorio.
    nombre: z
      .string()
      .trim()
      .min(1, "El nombre es obligatorio")
      .max(120),

    // Telefono obligatorio.
    telefono: z
      .string()
      .trim()
      .min(1, "El teléfono es obligatorio")
      .max(30)
      .regex(
        /^\+?[\d\s().-]+$/,
        "El teléfono contiene caracteres inválidos"
      )
      // Eliminamos espacios, guiones y parentesis
      // para guardar el telefono de forma uniforme.
      .transform((telefono) =>
        telefono.replace(/\D/g, "")
      )
      .refine(
        (telefono) =>
          telefono.length >= 7 &&
          telefono.length <= 15,
        "El teléfono debe tener entre 7 y 15 dígitos"
      ),

  }).superRefine(validarCriterios);


// DTO PARA EDITAR LOS CRITERIOS

// Se reciben nuevamente todos los criterios
// No permitimos cambiar el nombre, telefono
// ni codigo de seguimiento desde este DTO.

export const editarAlertaSchema =
  criteriosAlertaSchema;


// DTO PARA CAMBIAR EL ESTADO

// El interesado puede pausar o reactivar.
// El estado VENCIDA lo determina el sistema.

export const cambiarEstadoAlertaSchema = z.object({

  estado: z.enum([
    EstadoAlerta.ACTIVA,
    EstadoAlerta.PAUSADA,
  ]),

}).strict();


// DTO PARA VALIDAR EL CODIGO DE SEGUIMIENTO

// Utilizamos un codigo aleatorio
// de 64 caracteres hexadecimales.

export const codigoSeguimientoSchema = z
  .string()
  .regex(
    /^[a-f0-9]{64}$/,
    "Código de seguimiento inválido"
  );


// DTO PARA PAGINAR LAS NOVEDADES

export const listarNovedadesSchema = z.object({

  page: z.coerce
    .number()
    .int()
    .positive()
    .default(1),

  limit: z.coerce
    .number()
    .int()
    .positive()
    .max(50)
    .default(10),

  // Permite consultar novedades por tipo.
  tipo: z.nativeEnum(TipoNovedad).optional(),

});


// DTO PARA MARCAR NOVEDADES COMO VISTAS

// Se pueden marcar todas las novedades
// o seleccionar una o varias por su ID.

export const marcarNovedadesSchema =
  z.discriminatedUnion("todas", [

    z.object({
      todas: z.literal(true),
    }).strict(),

    z.object({
      todas: z.literal(false),

      ids: z.array(
        z.number().int().positive()
      ).min(1, "Debés indicar alguna novedad"),
    }).strict(),

  ]);


// TIPOS DE TYPESCRIPT PARA LAS ENTRADAS

export type CrearAlertaDto =
  z.infer<typeof crearAlertaSchema>;

export type EditarAlertaDto =
  z.infer<typeof editarAlertaSchema>;

export type CambiarEstadoAlertaDto =
  z.infer<typeof cambiarEstadoAlertaSchema>;

export type ListarNovedadesDto =
  z.infer<typeof listarNovedadesSchema>;

export type MarcarNovedadesDto =
  z.infer<typeof marcarNovedadesSchema>;


// DTO DE RESPUESTA DE PREVISUALIZACION

export type PrevisualizarAlertaDto = {
  cantidad: number;
};


// DTO DE RESPUESTA DEL ALTA

export type AlertaCreadaDto = {
  codigoSeguimiento: string;
};


// DTO DE RESPUESTA DEL HISTORIAL DE PRECIOS

export type HistorialPrecioDto = {
  id: number;
  precioAnterior: string;
  precioNuevo: string;
  monedaAnterior: "ARS" | "USD";
  moneda: "ARS" | "USD";
  fechaCreacion: Date;
};


// DTO DE RESPUESTA DE UNA NOVEDAD

export type NovedadDto = {

  id: number;
  tipo: TipoNovedad;
  vista: boolean;
  fechaCreacion: Date;

  propiedad: {
    id: number;
    titulo: string;
    estado: EstadoPropiedad;
    precio: string;
    moneda: "ARS" | "USD";
  };

  disponible: boolean;

  historialPrecio: HistorialPrecioDto | null;
};


// DTO DE RESPUESTA DE LA ALERTA

// No devolvemos el telefono completo.

export type VistaAlertaDto = {

  nombre: string;
  telefonoOculto: string;

  codigoSeguimiento: string;
  estado: EstadoAlerta;
  criterios: CriteriosAlertaDto;

  ultimaVisita: Date;
  createdAt: Date;
  updatedAt: Date;

  novedades: NovedadDto[];

  sinVer: number;

  total: number;
  page: number;
  limit: number;
  totalPaginas: number;
};
