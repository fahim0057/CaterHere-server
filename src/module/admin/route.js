import express from "express";
import * as controller from "./controller.js";
import { verifyToken } from "../../middleware/verifyToken.js";
import { verifyAdmin } from "../../middleware/verifyRole.js";
import { refundPayment } from "../payment/controller.js";

const router = express.Router();
router.use(verifyToken, verifyAdmin);

router.get("/users", controller.getUsers);
router.get("/users/:id", controller.getUser);
router.patch("/users/:id/role", controller.changeRole);
router.patch("/users/:id/status", controller.changeStatus);
router.get("/packages", controller.getPackages);
router.put("/packages/:id", controller.updatePackage);
router.patch("/packages/:id/visibility", controller.setVisibility);
router.delete("/packages/:id", controller.removePackage);
router.get("/managers", controller.getManagers);
router.get("/bookings", controller.getBookings);
router.patch("/bookings/:id/cancel", controller.cancelBooking);
router.get("/payments", controller.getPayments);
router.post("/payments/:id/refund", refundPayment);

export default router;