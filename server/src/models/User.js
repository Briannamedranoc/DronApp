import mongoose from "mongoose";

const ROLES = ["estudiante", "docente", "administrador", "direccion", "sistemas", "operador", "usuario"];

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 120,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "email inválido"],
    },
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
    role: { type: String, enum: ROLES, required: true },
    passwordHash: { type: String, required: true, minlength: 64, maxlength: 256 },
    passwordSalt: { type: String, required: true, minlength: 32, maxlength: 256 },
    passwordUpdatedAt: { type: Date, default: Date.now },
    disabled: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const User = mongoose.model("User", userSchema);
export { ROLES };
