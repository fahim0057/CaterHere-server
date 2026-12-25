import { ObjectId } from "mongodb";
import * as Admin from "./model.js";

export async function getUsers(req, res) {
  const role = req.query.role === "manager" ? "manager" : "customer";
  const filter = { role };
  if (req.query.search) {
    const safe = String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = ["name", "email"].map((key) => ({ [key]: { $regex: safe, $options: "i" } }));
  }
  res.json(await Admin.findUsers(filter));
}

export async function getUser(req, res) {
  const { id } = req.params;
  const user = ObjectId.isValid(id) && (await Admin.findUser(id));
  if (!user) return res.status(404).json({ message: "User not found" });
  const [packages, bookings] = await Promise.all([Admin.findUserPackages(id), Admin.findUserBookings(id)]);
  res.json({ user, packages, bookings });
}

export async function changeRole(req, res) {
  const { id } = req.params;
  const role = req.body?.role;
  const user = ObjectId.isValid(id) && (await Admin.findUser(id));
  if (!user) return res.status(404).json({ message: "User not found" });
  if (user.role !== "customer" || !["manager", "admin"].includes(role)) {
    return res.status(400).json({ message: "Only customers can be made manager or admin" });
  }
  await Admin.updateUser(id, { role });
  res.json({ message: `User is now ${role}` });
}

export async function changeStatus(req, res) {
  const { id } = req.params;
  const status = req.body?.status;
  const user = ObjectId.isValid(id) && (await Admin.findUser(id));
  if (!user) return res.status(404).json({ message: "User not found" });
  if (user.role !== "manager" || !["active", "inactive"].includes(status)) {
    return res.status(400).json({ message: "Invalid request" });
  }
  await Admin.updateUser(id, { status });
  res.json({ message: `Manager is now ${status}` });
}