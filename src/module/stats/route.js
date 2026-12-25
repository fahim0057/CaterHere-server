import express from "express";
import { getStats } from "./controller.js";
import { verifyToken } from "../../middleware/verifyToken.js";

const router = express.Router();
router.get("/", verifyToken, getStats);
export default router;