import express from "express";
import * as controller from "./controller.js";
import { verifyToken } from "../../middleware/verifyToken.js";
import { verifyCustomer, verifyManager } from "../../middleware/verifyRole.js";

const router = express.Router();
router.use(verifyToken);

router.post("/checkout", verifyCustomer, controller.createCheckout);
router.post("/checkout-verify", verifyCustomer, controller.checkoutVerify);
router.get("/mine", verifyCustomer, controller.getMyPayments);
router.get("/manager", verifyManager, controller.getManagerPayments);

export default router;