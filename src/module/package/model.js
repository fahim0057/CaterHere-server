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

  const users = () => getDB().collection("user");

export async function publicFilter() {
  // Hide packages of deactivated managers
  const inactive = await users().find({ role: "manager", status: "inactive" }).toArray();
  return {
    isDeleted: false,
    isVisible: true,
    isAvailable: true,
    managerId: { $nin: inactive.map((u) => u._id.toString()) },
  };
}

export async function addCategoryNames(items) {
  const categories = await getDB().collection("categories").find().toArray();
  const names = new Map(categories.map((c) => [c._id.toString(), c.name]));
  return items.map((p) => ({ ...p, categoryName: names.get(p.categoryId) || "Other" }));
}

export const searchPackages = (filter, sort, skip, limit) =>
  packages().find(filter).sort(sort).skip(skip).limit(limit).toArray();
export const countPackages = (filter) => packages().countDocuments(filter);
export const findOnePackage = (filter) => packages().findOne(filter);
export const findManagerInfo = (id) =>
  users().findOne(
    { _id: new ObjectId(id) },
    { projection: { _id: 0, name: 1, email: 1, phone: 1, businessName: 1, address: 1 } }
  );