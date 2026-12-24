import express from "express";
import cors from "cors";
import { databaseMiddleware } from "./middleware/databaseMiddleware.js";
import { verifyToken } from "./middleware/verifyToken.js";
import categoryRoutes from "./module/category/route.js";

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());
app.use(categoryRoutes);

app.get("/", (req, res) => res.send("CaterHere server is running"));

app.use(databaseMiddleware);
app.use("/categories", categoryRoutes);

// Temporary test route, we will remove it later
app.get("/protected", verifyToken, (req, res) => res.json(req.user));

app.use((req, res) => res.status(404).json({ message: "Route not found" }));

app.use((error, req, res, _next) => {
  console.error(error);
  res.status(500).json({ message: "Something went wrong" });
});

export default app;