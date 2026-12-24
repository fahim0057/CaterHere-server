import express from "express";
import * as controller from "./controller.js";
import { verifyToken } from "../../middleware/verifyToken.js";
import { verifyAdmin } from "../../middleware/verifyRole.js";

const router = express.Router();

router.get("/", controller.getCategories);
router.post("/", verifyToken, verifyAdmin, controller.createCategory);
router.put("/:id", verifyToken, verifyAdmin, controller.updateCategory);
router.delete("/:id", verifyToken, verifyAdmin, controller.deleteCategory);

export default router;