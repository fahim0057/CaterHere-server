import { ObjectId } from "mongodb";
import { getDB } from "../../config/db.js";

const users = () => getDB().collection("user");
const fields = { name: 1, email: 1, image: 1, phone: 1, role: 1, status: 1, createdAt: 1,
  businessName: 1, businessDescription: 1, address: 1, businessImage: 1 };

export const findUsers = (filter) =>
  users().find(filter, { projection: fields }).sort({ createdAt: -1 }).toArray();
export const findUser = (id) => users().findOne({ _id: new ObjectId(id) }, { projection: fields });
export const updateUser = (id, data) => users().updateOne({ _id: new ObjectId(id) }, { $set: data });
export const findUserPackages = (id) =>
  getDB().collection("packages").find({ managerId: id, isDeleted: false }).toArray();
export const findUserBookings = (id) =>
  getDB().collection("bookings").find({ $or: [{ customerId: id }, { managerId: id }] }).toArray();
export const findAllPackages = (filter) =>
  getDB().collection("packages").find(filter).sort({ createdAt: -1 }).toArray();
export const updateAnyPackage = (id, data) =>
  getDB().collection("packages").updateOne({ _id: new ObjectId(id), isDeleted: false }, { $set: data });
const bookings = () => getDB().collection("bookings");

export const findAllBookings = (filter) => bookings().find(filter).sort({ createdAt: -1 }).toArray();
export const findAllPayments = (filter) =>
  getDB().collection("payments").find(filter).sort({ createdAt: -1 }).toArray();
export const findManagers = () =>
  users().find({ role: "manager" }, { projection: { name: 1 } }).toArray();
export const cancelAnyBooking = (id) =>
  bookings().updateOne(
    { _id: new ObjectId(id), status: { $in: ["pending", "confirmed", "preparation", "in_progress"] } },
    { $set: { status: "cancelled", cancelledBy: "admin", updatedAt: new Date() } }
  );