import express from "express";
import * as controller from "./controller.js";
import { verifyToken } from "../../middleware/verifyToken.js";
import { verifyCustomer } from "../../middleware/verifyRole.js";

const router = express.Router();

router.get("/", controller.getReviews);
router.get("/booking/:bookingId", verifyToken, verifyCustomer, controller.getBookingReview);
router.post("/", verifyToken, verifyCustomer, controller.createReview);

export default router;