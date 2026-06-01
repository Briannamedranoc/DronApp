import mongoose from "mongoose";

const stationConfigSchema = new mongoose.Schema(
  {
    stationId: { type: String, required: true, unique: true },
    enabled: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const StationConfig = mongoose.model("StationConfig", stationConfigSchema);
