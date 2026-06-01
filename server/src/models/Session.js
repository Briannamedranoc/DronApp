import mongoose from "mongoose";

const sessionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    tokenHash: { type: String, required: true, unique: true, index: true },
    ip: { type: String, default: "" },
    userAgent: { type: String, default: "" },
    loggedInAt: { type: Date, default: Date.now },
    lastSeenAt: { type: Date, default: Date.now },
    loggedOutAt: { type: Date, default: null },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

export const Session = mongoose.model("Session", sessionSchema);
