import mongoose from "mongoose";

/** Valida que req.params[paramName] sea un ObjectId de MongoDB. */
export function validateObjectIdParam(paramName = "id") {
  return (req, res, next) => {
    const id = req.params[paramName];
    if (!mongoose.Types.ObjectId.isValid(String(id))) {
      return res.status(400).json({ error: "Identificador inválido" });
    }
    next();
  };
}
