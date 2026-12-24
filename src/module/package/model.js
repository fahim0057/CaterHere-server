import { ObjectId } from "mongodb";
import { getDB } from "../../config/db.js";

const packages = () => getDB().collection("packages");
// A manager can only touch their own, non-deleted packages
const owned = (id, managerId) => ({ _id: new ObjectId(id), managerId, isDeleted: false });

export const insertPackage = (data) => packages().insertOne(data);
export const findByManager = (managerId) =>
  packages().find({ managerId, isDeleted: false }).sort({ createdAt: -1 }).toArray();
export const updateOwned = (id, managerId, data) =>
  packages().updateOne(owned(id, managerId), { $set: data });
// Soft delete keeps old booking records intact
export const softDeleteOwned = (id, managerId) =>
  packages().updateOne(owned(id, managerId), { $set: { isDeleted: true, deletedAt: new Date() } });
export const categoryExists = async (id) =>
  ObjectId.isValid(id) &&
  Boolean(await getDB().collection("categories").findOne({ _id: new ObjectId(id) }));