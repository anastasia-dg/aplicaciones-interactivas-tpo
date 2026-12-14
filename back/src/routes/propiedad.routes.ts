import { Router } from "express";
import { propiedadController } from "../controllers/propiedad.controller";
import { verificarToken } from "../middlewares/auth.middleware";

export const propiedadRouter = Router();

// GET /propiedades
propiedadRouter.get(
  "/",
  propiedadController.listar
);

// POST /propiedades
propiedadRouter.post(
  "/",
  verificarToken,
  propiedadController.crear
);

// GET /propiedades/mis-propiedades
// Solo muestra las propiedades del vendedor autenticado.
propiedadRouter.get(
  "/mis-propiedades",
  verificarToken,
  propiedadController.listarMisPropiedades
);

// GET /propiedades/mis-propiedades/:id
// Solo el dueño puede consultar el detalle privado.
propiedadRouter.get(
  "/mis-propiedades/:id",
  verificarToken,
  propiedadController.buscarMiPropiedadPorId
);

// GET /propiedades/:id/historial-precios
// Cualquier interesado puede consultar el historial
// de una propiedad publicada.
propiedadRouter.get(
  "/:id/historial-precios",
  propiedadController.buscarHistorialPrecios
);

// GET /propiedades/:id/alertas-coincidentes
// Solo el vendedor dueño de la propiedad
// puede consultar la cantidad de alertas
propiedadRouter.get(
  "/:id/alertas-coincidentes",
  verificarToken,
  propiedadController.contarAlertasCoincidentes
);

// GET /propiedades/:id
propiedadRouter.get(
  "/:id",
  propiedadController.buscarPorId
);

// PATCH /propiedades/:id
propiedadRouter.patch(
  "/:id",
  verificarToken,
  propiedadController.actualizar
);

// PATCH /propiedades/:id/estado
propiedadRouter.patch(
  "/:id/estado",
  verificarToken,
  propiedadController.cambiarEstado
);

// DELETE /propiedades/:id
propiedadRouter.delete(
  "/:id",
  verificarToken,
  propiedadController.eliminar
);