import mongoose from "mongoose";

// A real id string (the typeof check also blocks objects sent as ids)
const isId = (value) =>
  typeof value === "string" && mongoose.isValidObjectId(value);

export default isId;
