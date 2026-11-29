import mongoose from "mongoose";
import { toJSONTransform } from "./toJSON.js";

const authorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Author name is required"],
      trim: true,
      minLength: [1, "Author name must be at least 1 character"],
      maxLength: [100, "Author name must be at most 100 characters"],
      unique: true,
    },
    born: {
      type: Number,
      min: [1000, "Birth year must be at least 1000"],
      max: [
        () => new Date().getFullYear(),
        "Birth year cannot be in the future",
      ],
      validate: {
        validator: (value) => value == null || Number.isInteger(value),
        message: "Birth year must be an integer",
      },
    },
  },
  {
    timestamps: true,
    strict: true,
    toJSON: toJSONTransform,
  },
);

const Author = mongoose.model("Author", authorSchema);

export default Author;
