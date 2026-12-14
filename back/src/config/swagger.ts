// DOCUMENTACION DE LA API CON SWAGGER
export const swaggerDocument = {

  // Version de OpenAPI que utilizamos
  openapi: "3.0.3",

  // Informacion general del proyecto
  info: {
    title: "API Marketplace Inmobiliario",
    version: "1.0.0",
    description:
      "Documentación de alertas de búsqueda, novedades e historial de precios.",
  },

  // Utilizamos el mismo puerto que nuestro backend
  servers: [
    {
      url: `http://localhost:${process.env.PORT ?? 3000}`,
      description: "Servidor local",
    },
  ],

  // Agrupamos los endpoints por funcionalidad
  tags: [
    {
      name: "Alertas",
      description: "Gestión de alertas de búsqueda",
    },
    {
      name: "Novedades",
      description: "Novedades de los interesados",
    },
    {
      name: "Propiedades",
      description: "Historial de precios y alertas coincidentes",
    },
  ],


  // COMPONENTES REUTILIZABLES
  components: {

    // Configuramos la autenticacion mediante JWT.
    securitySchemes: {

      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
      },
    },


    // PARAMETROS REUTILIZABLES
    parameters: {

      CodigoSeguimiento: {
        name: "codigo",
        in: "path",
        required: true,
        description: "Código privado de seguimiento de la alerta",
        schema: {
          type: "string",
          pattern: "^[a-f0-9]{64}$",
        },
      },

      PropiedadId: {
        name: "id",
        in: "path",
        required: true,
        description: "ID de la propiedad",
        schema: {
          type: "integer",
          minimum: 1,
          example: 1,
        },
      },
    },


    // ESQUEMAS DE DATOS
    schemas: {

      // Criterios que puede guardar un interesado
      CriteriosAlerta: {

        type: "object",

        required: ["operacion"],

        description:
          "La operación es obligatoria y debe existir al menos otro criterio. Si se informa un precio, la moneda es obligatoria.",

        properties: {

          operacion: {
            type: "string",
            enum: ["VENTA", "ALQUILER"],
            example: "VENTA",
          },

          tipo: {
            type: "string",
            enum: [
              "CASA",
              "DEPARTAMENTO",
              "TERRENO",
              "LOCAL",
            ],
            example: "CASA",
          },

          moneda: {
            type: "string",
            enum: ["ARS", "USD"],
            example: "USD",
          },

          precioMin: {
            type: "number",
            minimum: 0,
            exclusiveMinimum: true,
            example: 50000,
          },

          precioMax: {
            type: "number",
            minimum: 0,
            exclusiveMinimum: true,
            example: 150000,
          },

          zonas: {
            type: "array",
            maxItems: 5,
            items: {
              type: "string",
            },
            example: ["Palermo", "Recoleta"],
          },

          ambientesMin: {
            type: "integer",
            minimum: 1,
            example: 2,
          },

          amenities: {
            type: "array",
            items: {
              type: "string",
              enum: [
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
              ],
            },
            example: ["pileta", "cochera"],
          },
        },
      },


      // Datos necesarios para crear una alerta
      CrearAlerta: {

        allOf: [

          {
            $ref: "#/components/schemas/CriteriosAlerta",
          },

          {
            type: "object",
            required: ["nombre", "telefono"],

            properties: {

              nombre: {
                type: "string",
                example: "Interesado de prueba",
              },

              telefono: {
                type: "string",
                example: "1112345678",
              },
            },
          },
        ],
      },


      // Respuesta al crear una alerta.
      AlertaCreada: {

        type: "object",

        properties: {

          codigoSeguimiento: {
            type: "string",
            description: "Código privado de 64 caracteres",
            example: "a".repeat(64),
          },
        },
      },


      // Respuesta que contiene una cantidad.
      Cantidad: {

        type: "object",

        properties: {

          cantidad: {
            type: "integer",
            minimum: 0,
            example: 5,
          },
        },
      },


      // Estados permitidos para modificar una alerta.
      CambiarEstadoAlerta: {

        type: "object",

        required: ["estado"],

        properties: {

          estado: {
            type: "string",
            enum: ["ACTIVA", "PAUSADA"],
            example: "PAUSADA",
          },
        },
      },


      // Registro del historial de precios.
      HistorialPrecio: {

        type: "object",

        properties: {

          id: {
            type: "integer",
            example: 1,
          },

          precioAnterior: {
            type: "string",
            example: "100000.00",
          },

          precioNuevo: {
            type: "string",
            example: "90000.00",
          },

          monedaAnterior: {
            type: "string",
            enum: ["ARS", "USD"],
            example: "USD",
          },

          moneda: {
            type: "string",
            enum: ["ARS", "USD"],
            example: "USD",
          },

          fechaCreacion: {
            type: "string",
            format: "date-time",
          },
        },
      },


      // Novedad que recibe un interesado.
      Novedad: {

        type: "object",

        properties: {

          id: {
            type: "integer",
            example: 1,
          },

          tipo: {
            type: "string",
            enum: [
              "NUEVA_PUBLICACION",
              "BAJA_DE_PRECIO",
            ],
            example: "BAJA_DE_PRECIO",
          },

          vista: {
            type: "boolean",
            example: false,
          },

          disponible: {
            type: "boolean",
            example: true,
          },

          fechaCreacion: {
            type: "string",
            format: "date-time",
          },

          propiedad: {

            type: "object",

            properties: {

              id: {
                type: "integer",
                example: 1,
              },

              titulo: {
                type: "string",
                example: "Casa en venta",
              },

              precio: {
                type: "string",
                example: "90000.00",
              },

              moneda: {
                type: "string",
                enum: ["ARS", "USD"],
              },

              estado: {
                type: "string",
                enum: [
                  "BORRADOR",
                  "PUBLICADA",
                  "RESERVADA",
                  "PAUSADA",
                  "VENDIDA",
                  "ALQUILADA",
                  "CANCELADA",
                ],
              },
            },
          },

          historialPrecio: {
            type: "object",
            nullable: true,

            allOf: [
              {
                $ref: "#/components/schemas/HistorialPrecio",
              },
            ],

            description:
              "Cambio de precio asociado. Es null en una nueva publicación.",
          },
        },
      },


      // Datos que mostramos en la pagina de seguimiento.
      VistaAlerta: {

        type: "object",

        properties: {

          nombre: {
            type: "string",
            example: "Interesado de prueba",
          },

          telefonoOculto: {
            type: "string",
            example: "******5678",
          },

          codigoSeguimiento: {
            type: "string",
            example: "a".repeat(64),
          },

          estado: {
            type: "string",
            enum: [
              "ACTIVA",
              "PAUSADA",
              "VENCIDA",
            ],
          },

          criterios: {
            $ref: "#/components/schemas/CriteriosAlerta",
          },

          ultimaVisita: {
            type: "string",
            format: "date-time",
          },

          createdAt: {
            type: "string",
            format: "date-time",
          },

          updatedAt: {
            type: "string",
            format: "date-time",
          },

          novedades: {
            type: "array",
            items: {
              $ref: "#/components/schemas/Novedad",
            },
          },

          sinVer: {
            type: "integer",
            example: 2,
          },

          total: {
            type: "integer",
            example: 5,
          },

          page: {
            type: "integer",
            example: 1,
          },

          limit: {
            type: "integer",
            example: 10,
          },

          totalPaginas: {
            type: "integer",
            example: 1,
          },
        },
      },


      // Marcar una, varias o todas las novedades.
      MarcarNovedades: {

        oneOf: [

          {
            type: "object",
            required: ["todas"],

            properties: {

              todas: {
                type: "boolean",
                enum: [true],
              },
            },
          },

          {
            type: "object",
            required: ["todas", "ids"],

            properties: {

              todas: {
                type: "boolean",
                enum: [false],
              },

              ids: {
                type: "array",
                minItems: 1,

                items: {
                  type: "integer",
                  minimum: 1,
                },

                example: [1, 2],
              },
            },
          },
        ],
      },


      // Respuesta de error.
      Error: {

        type: "object",

        properties: {

          mensaje: {
            type: "string",
            example: "Los datos no son válidos",
          },

          errores: {
            type: "array",

            items: {
              type: "object",
              additionalProperties: true,
            },
          },
        },
      },
    },


    // RESPUESTAS DE ERROR REUTILIZABLES

    responses: {

      Error400: {
        description: "Datos o parámetros no válidos",
        content: {
          "application/json": {
            schema: {
              $ref: "#/components/schemas/Error",
            },
          },
        },
      },

      Error401: {
        description: "El vendedor no está autenticado",
        content: {
          "application/json": {
            schema: {
              $ref: "#/components/schemas/Error",
            },
          },
        },
      },

      Error403: {
        description: "El vendedor no tiene permiso",
        content: {
          "application/json": {
            schema: {
              $ref: "#/components/schemas/Error",
            },
          },
        },
      },

      Error404: {
        description: "Recurso no encontrado",
        content: {
          "application/json": {
            schema: {
              $ref: "#/components/schemas/Error",
            },
          },
        },
      },

      Error409: {
        description: "Conflicto con una regla de negocio",
        content: {
          "application/json": {
            schema: {
              $ref: "#/components/schemas/Error",
            },
          },
        },
      },

      Error500: {
        description: "Error interno del servidor",
        content: {
          "application/json": {
            schema: {
              $ref: "#/components/schemas/Error",
            },
          },
        },
      },
    },
  },


  // ENDPOINTS DE NUESTRA API

  paths: {


    // PREVISUALIZAR COINCIDENCIAS

    "/alertas/previsualizar": {

      post: {

        tags: ["Alertas"],

        summary: "Previsualizar una búsqueda",

        description:
          "Cuenta las propiedades publicadas que cumplen los criterios. No crea una alerta ni genera novedades.",

        requestBody: {

          required: true,

          content: {

            "application/json": {

              schema: {
                $ref: "#/components/schemas/CriteriosAlerta",
              },

              example: {
                operacion: "VENTA",
                tipo: "CASA",
              },
            },
          },
        },

        responses: {

          "200": {
            description: "Cantidad de propiedades coincidentes",

            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/Cantidad",
                },
              },
            },
          },

          "400": {
            $ref: "#/components/responses/Error400",
          },

          "500": {
            $ref: "#/components/responses/Error500",
          },
        },
      },
    },


    // CREAR UNA ALERTA

    "/alertas": {

      post: {

        tags: ["Alertas"],

        summary: "Crear una alerta de búsqueda",

        description:
          "Crea una alerta activa y devuelve su código de seguimiento. Se permiten hasta cinco alertas por teléfono.",

        requestBody: {

          required: true,

          content: {

            "application/json": {

              schema: {
                $ref: "#/components/schemas/CrearAlerta",
              },

              example: {
                nombre: "Interesado de prueba",
                telefono: "1112345678",
                operacion: "VENTA",
                tipo: "CASA",
                moneda: "USD",
                precioMax: 150000,
              },
            },
          },
        },

        responses: {

          "201": {

            description: "Alerta creada correctamente",

            content: {

              "application/json": {

                schema: {
                  $ref: "#/components/schemas/AlertaCreada",
                },
              },
            },
          },

          "400": {
            $ref: "#/components/responses/Error400",
          },

          "409": {
            description: "El teléfono ya tiene cinco alertas",

            content: {
              "application/json": {
                example: {
                  mensaje:
                    "Este teléfono ya tiene el máximo de 5 alertas",
                },
              },
            },
          },

          "500": {
            $ref: "#/components/responses/Error500",
          },
        },
      },
    },


    // CONSULTAR, EDITAR Y ELIMINAR ALERTAS

    "/alertas/{codigo}": {


      get: {

        tags: ["Alertas"],

        summary: "Consultar una alerta",

        description:
          "Permite consultar los criterios y las novedades paginadas mediante el código privado. Actualiza la última visita.",

        parameters: [

          {
            $ref: "#/components/parameters/CodigoSeguimiento",
          },

          {
            name: "page",
            in: "query",
            schema: {
              type: "integer",
              minimum: 1,
              default: 1,
            },
          },

          {
            name: "limit",
            in: "query",
            schema: {
              type: "integer",
              minimum: 1,
              maximum: 50,
              default: 10,
            },
          },

          {
            name: "tipo",
            in: "query",
            schema: {
              type: "string",
              enum: [
                "NUEVA_PUBLICACION",
                "BAJA_DE_PRECIO",
              ],
            },
          },
        ],

        responses: {

          "200": {
            description: "Alerta encontrada",

            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/VistaAlerta",
                },
              },
            },
          },

          "400": {
            $ref: "#/components/responses/Error400",
          },

          "404": {
            $ref: "#/components/responses/Error404",
          },

          "500": {
            $ref: "#/components/responses/Error500",
          },
        },
      },


      put: {

        tags: ["Alertas"],

        summary: "Editar los criterios de una alerta",

        description:
          "Reemplaza los criterios sin modificar el teléfono, el nombre ni el código. No genera novedades retroactivas.",

        parameters: [
          {
            $ref: "#/components/parameters/CodigoSeguimiento",
          },
        ],

        requestBody: {

          required: true,

          content: {
            "application/json": {

              schema: {
                $ref: "#/components/schemas/CriteriosAlerta",
              },

              example: {
                operacion: "VENTA",
                tipo: "DEPARTAMENTO",
                moneda: "USD",
                precioMax: 120000,
              },
            },
          },
        },

        responses: {

          "200": {
            description: "Criterios actualizados",

            content: {
              "application/json": {
                example: {
                  mensaje: "Criterios actualizados correctamente",
                },
              },
            },
          },

          "400": {
            $ref: "#/components/responses/Error400",
          },

          "404": {
            $ref: "#/components/responses/Error404",
          },

          "500": {
            $ref: "#/components/responses/Error500",
          },
        },
      },


      delete: {

        tags: ["Alertas"],

        summary: "Eliminar una alerta",

        description:
          "Elimina la alerta y todas sus novedades asociadas.",

        parameters: [
          {
            $ref: "#/components/parameters/CodigoSeguimiento",
          },
        ],

        responses: {

          "204": {
            description: "Alerta eliminada correctamente",
          },

          "404": {
            $ref: "#/components/responses/Error404",
          },

          "500": {
            $ref: "#/components/responses/Error500",
          },
        },
      },
    },


    // CAMBIAR ESTADO DE UNA ALERTA

    "/alertas/{codigo}/estado": {

      patch: {

        tags: ["Alertas"],

        summary: "Pausar o reactivar una alerta",

        description:
          "Una alerta activa puede pausarse. Una alerta pausada o vencida puede reactivarse.",

        parameters: [
          {
            $ref: "#/components/parameters/CodigoSeguimiento",
          },
        ],

        requestBody: {

          required: true,

          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/CambiarEstadoAlerta",
              },
            },
          },
        },

        responses: {

          "200": {
            description: "Estado actualizado correctamente",

            content: {
              "application/json": {
                example: {
                  mensaje: "Estado actualizado correctamente",
                  estado: "PAUSADA",
                },
              },
            },
          },

          "400": {
            $ref: "#/components/responses/Error400",
          },

          "404": {
            $ref: "#/components/responses/Error404",
          },

          "409": {
            $ref: "#/components/responses/Error409",
          },

          "500": {
            $ref: "#/components/responses/Error500",
          },
        },
      },
    },


    // MARCAR NOVEDADES COMO VISTAS

    "/alertas/{codigo}/novedades/vistas": {

      patch: {

        tags: ["Novedades"],

        summary: "Marcar novedades como vistas",

        parameters: [
          {
            $ref: "#/components/parameters/CodigoSeguimiento",
          },
        ],

        requestBody: {

          required: true,

          content: {

            "application/json": {

              schema: {
                $ref: "#/components/schemas/MarcarNovedades",
              },

              examples: {

                todas: {
                  summary: "Marcar todas",
                  value: {
                    todas: true,
                  },
                },

                individuales: {
                  summary: "Marcar novedades seleccionadas",
                  value: {
                    todas: false,
                    ids: [1, 2],
                  },
                },
              },
            },
          },
        },

        responses: {

          "200": {
            description: "Novedades actualizadas",

            content: {
              "application/json": {
                example: {
                  mensaje: "Novedades marcadas como vistas",
                  cantidad: 2,
                },
              },
            },
          },

          "400": {
            $ref: "#/components/responses/Error400",
          },

          "404": {
            $ref: "#/components/responses/Error404",
          },

          "500": {
            $ref: "#/components/responses/Error500",
          },
        },
      },
    },


    // HISTORIAL DE PRECIOS DE UNA PROPIEDAD

    "/propiedades/{id}/historial-precios": {

      get: {

        tags: ["Propiedades"],

        summary: "Consultar el historial de precios",

        description:
          "Devuelve los cambios de precio y moneda de una propiedad publicada, ordenados del más reciente al más antiguo.",

        parameters: [
          {
            $ref: "#/components/parameters/PropiedadId",
          },
        ],

        responses: {

          "200": {
            description: "Historial de precios",

            content: {
              "application/json": {
                schema: {
                  type: "array",

                  items: {
                    $ref: "#/components/schemas/HistorialPrecio",
                  },
                },
              },
            },
          },

          "400": {
            $ref: "#/components/responses/Error400",
          },

          "404": {
            $ref: "#/components/responses/Error404",
          },

          "500": {
            $ref: "#/components/responses/Error500",
          },
        },
      },
    },


    // CANTIDAD DE ALERTAS COINCIDENTES

    "/propiedades/{id}/alertas-coincidentes": {

      get: {

        tags: ["Propiedades"],

        summary: "Consultar cantidad de alertas coincidentes",

        description:
          "Solo el vendedor propietario puede consultar la cantidad de alertas activas coincidentes. No devuelve datos personales.",

        // Este endpoint requiere un token JWT.
        security: [
          {
            bearerAuth: [],
          },
        ],

        parameters: [
          {
            $ref: "#/components/parameters/PropiedadId",
          },
        ],

        responses: {

          "200": {
            description: "Cantidad de alertas coincidentes",

            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/Cantidad",
                },
              },
            },
          },

          "400": {
            $ref: "#/components/responses/Error400",
          },

          "401": {
            $ref: "#/components/responses/Error401",
          },

          "403": {
            $ref: "#/components/responses/Error403",
          },

          "404": {
            $ref: "#/components/responses/Error404",
          },

          "500": {
            $ref: "#/components/responses/Error500",
          },
        },
      },
    },
  },
};
