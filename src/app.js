import express from "express";
import cors from "cors";
import { databaseMiddleware } from "./middleware/databaseMiddleware.js";
import categoryRoutes from "./module/category/route.js";
import packageRoutes from "./module/package/route.js";
import bookingRoutes from "./module/booking/route.js";
import paymentRoutes from "./module/payment/route.js";
import { paymentWebhook } from "./module/payment/controller.js";
import adminRoutes from "./module/admin/route.js";
import statsRoutes from "./module/stats/route.js";
import reviewRoutes from "./module/review/route.js";
import notificationRoutes from "./module/notification/route.js";
const app = express();

app.use(cors({ origin: process.env.CLIENT_URL?.replace(/\/+$/, "") }));

app.get("/", (req, res) => res.send("CaterHere server is running"));

app.use(databaseMiddleware);

// Stripe needs the raw body for signature verification (no express.json() before this)
app.use("/payments/webhook", express.raw({ type: "application/json" }), paymentWebhook);
app.use(express.json());

app.use("/categories", categoryRoutes);
app.use("/packages", packageRoutes);
app.use("/bookings", bookingRoutes);
app.use("/payments", paymentRoutes);
app.use("/admin", adminRoutes);
app.use("/stats", statsRoutes);
app.use("/reviews", reviewRoutes);
app.use("/notifications", notificationRoutes);
app.use((req, res) => res.status(404).json({ message: "Route not found" }));

app.use((error, req, res, _next) => {
  console.error(error);
  res.status(500).json({ message: "Something went wrong" });
});

export default app;