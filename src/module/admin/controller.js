import { ObjectId } from "mongodb";
import * as Admin from "./model.js";
import * as Package from "../package/model.js";
import { readPackage } from "../package/validate.js";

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
export async function getPackages(req, res) {
  const filter = { isDeleted: false };
  if (req.query.category) filter.categoryId = String(req.query.category);
  if (req.query.search) {
    const safe = String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.name = { $regex: safe, $options: "i" };
  }
  res.json(await Package.addCategoryNames(await Admin.findAllPackages(filter)));
}

async function savePackage(req, res, data, message) {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ message: "Invalid ID" });
  const result = await Admin.updateAnyPackage(id, { ...data, updatedAt: new Date() });
  if (!result.matchedCount) return res.status(404).json({ message: "Package not found" });
  res.json({ message });
}

export async function updatePackage(req, res) {
  const { data, error } = readPackage(req.body);
  if (error) return res.status(400).json({ message: error });
  if (!(await Package.categoryExists(data.categoryId))) {
    return res.status(400).json({ message: "Choose a valid category" });
  }
  return savePackage(req, res, data, "Package updated");
}

export const setVisibility = (req, res) =>
  savePackage(req, res, { isVisible: req.body?.isVisible === true }, "Visibility updated");

export const removePackage = (req, res) =>
  savePackage(req, res, { isDeleted: true }, "Package removed");
async function withManagerNames(items) {
  const managers = await Admin.findManagers();
  const names = new Map(managers.map((m) => [m._id.toString(), m.name]));
  return items.map((item) => ({ ...item, managerName: names.get(item.managerId) || "Unknown" }));
}

export async function getBookings(req, res) {
  const { search, managerId, eventDate, status, paymentStatus } = req.query;
  const filter = {};
  if (search) {
    const safe = String(search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.customerName = { $regex: safe, $options: "i" };
  }
  if (managerId) filter.managerId = String(managerId);
  if (eventDate) filter.eventDate = String(eventDate);
  if (status) filter.status = String(status);
  if (paymentStatus) filter.paymentStatus = String(paymentStatus);
  if (req.query.issue === "open") filter["issue.status"] = "open";
  res.json(await withManagerNames(await Admin.findAllBookings(filter)));
}

export async function getManagers(req, res) {
  res.json(await Admin.findManagers());
}

export async function cancelBooking(req, res) {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ message: "Invalid ID" });
  const result = await Admin.cancelAnyBooking(id);
  if (!result.matchedCount) return res.status(409).json({ message: "This booking cannot be cancelled" });
  res.json({ message: "Booking cancelled" });
}

export async function getPayments(req, res) {
  const filter = req.query.status ? { status: String(req.query.status) } : {};
  res.json(await withManagerNames(await Admin.findAllPayments(filter)));
}