import express from "express";
import { findForUser, markAllRead } from "./model.js";
import { verifyToken } from "../../middleware/verifyToken.js";

const router = express.Router();
router.use(verifyToken);
router.get("/", async (req, res) => res.json(await findForUser(req.user.id)));
router.patch("/read", async (req, res) => {
  await markAllRead(req.user.id);
  res.json({ message: "Marked as read" });
});
export default router;