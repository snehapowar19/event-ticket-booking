import "dotenv/config";
import mongoose from "mongoose";
import { app } from "./app";

const port = process.env.PORT || 5000;

// Connect to the database first, then start listening
mongoose
  .connect(process.env.MONGO_URI!)
  .then(() => {
    app.listen(port, () => console.log(`Server running on port ${port}`));
  })
  .catch((err) => {
    console.error("Could not connect to the database", err);
    process.exit(1);
  });