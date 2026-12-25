import express from "express";
import * as controller from "./controller.js";
import { verifyToken } from "../../middleware/verifyToken.js";
import { verifyAdmin } from "../../middleware/verifyRole.js";

const router = express.Router();
router.use(verifyToken, verifyAdmin);

router.get("/users", controller.getUsers);
router.get("/users/:id", controller.getUser);
router.patch("/users/:id/role", controller.changeRole);
router.patch("/users/:id/status", controller.changeStatus);

export default router;