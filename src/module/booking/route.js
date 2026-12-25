import express from "express";
import * as controller from "./controller.js";
import { verifyToken } from "../../middleware/verifyToken.js";
import { verifyAdmin, verifyCustomer, verifyManager, verifyRole } from "../../middleware/verifyRole.js";
const router = express.Router();
router.use(verifyToken);

router.post("/", verifyCustomer, controller.createBooking);
router.get("/mine", verifyCustomer, controller.getMyBookings);
router.get("/manager", verifyManager, controller.getManagerBookings);
router.get("/:id", controller.getBooking);
router.patch("/:id/cancel", verifyCustomer, controller.cancelBooking);
router.patch("/:id/status", verifyManager, controller.updateStatus);
router.patch("/:id/report", verifyRole("customer", "manager"), controller.reportIssue);
router.patch("/:id/resolve", verifyAdmin, controller.resolveIssue);

export default router;