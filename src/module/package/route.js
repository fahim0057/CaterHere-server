import express from "express";
import * as controller from "./controller.js";
import { verifyToken } from "../../middleware/verifyToken.js";
import { verifyManager } from "../../middleware/verifyRole.js";

const router = express.Router();
const manager = [verifyToken, verifyManager];

router.get("/mine", manager, controller.getMyPackages);
router.get("/", controller.getPackages);
router.get("/:id", controller.getPackage);
router.post("/", manager, controller.createPackage);
router.put("/:id", manager, controller.updatePackage);
router.delete("/:id", manager, controller.deletePackage);

export default router;