import { ObjectId } from "mongodb";
import * as Package from "./model.js";
import { readPackage } from "./validate.js";

async function validate(body) {
  const { data, error } = readPackage(body);
  if (error) return { error };
  if (!(await Package.categoryExists(data.categoryId))) return { error: "Choose a valid category" };
  return { data };
}

export async function createPackage(req, res) {
  const { data, error } = await validate(req.body);
  if (error) return res.status(400).json({ message: error });

  const result = await Package.insertPackage({
    ...data,
    managerId: req.user.id,
    isVisible: true, // only the admin changes this
    isDeleted: false,
    createdAt: new Date(),
  });
  res.status(201).json({ message: "Package created", insertedId: result.insertedId });
}

export async function getMyPackages(req, res) {
  res.json(await Package.findByManager(req.user.id));
}

export async function updatePackage(req, res) {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ message: "Invalid ID" });
  const { data, error } = await validate(req.body);
  if (error) return res.status(400).json({ message: error });

  const result = await Package.updateOwned(id, req.user.id, { ...data, updatedAt: new Date() });
  if (!result.matchedCount) return res.status(404).json({ message: "Package not found" });
  res.json({ message: "Package updated" });
}

export async function deletePackage(req, res) {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ message: "Invalid ID" });
  const result = await Package.softDeleteOwned(id, req.user.id);
  if (!result.matchedCount) return res.status(404).json({ message: "Package not found" });
  res.json({ message: "Package deleted" });
}

const SORTS = {
  newest: { createdAt: -1, _id: -1 },
  price_asc: { pricePerPerson: 1, _id: 1 },
  price_desc: { pricePerPerson: -1, _id: -1 },
};

export async function getPackages(req, res) {
  const { search, category, minPrice, maxPrice, sort } = req.query;
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 9, 1), 24);
  const filter = await Package.publicFilter();

  if (search) {
    const safe = String(search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.name = { $regex: safe, $options: "i" };
  }
  if (category) filter.categoryId = String(category);
  const price = {};
  if (Number(minPrice) > 0) price.$gte = Number(minPrice);
  if (Number(maxPrice) > 0) price.$lte = Number(maxPrice);
  if (Object.keys(price).length) filter.pricePerPerson = price;

  const [items, total] = await Promise.all([
    Package.searchPackages(filter, SORTS[sort] || SORTS.newest, (page - 1) * limit, limit),
    Package.countPackages(filter),
  ]);

  res.json({
    packages: await Package.addCategoryNames(items),
    total,
    page,
    totalPages: Math.ceil(total / limit),
  });
}

export async function getPackage(req, res) {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ message: "Invalid ID" });

  const filter = await Package.publicFilter();
  const item = await Package.findOnePackage({ ...filter, _id: new ObjectId(id) });
  if (!item) return res.status(404).json({ message: "Package not found" });

  const [withCategory] = await Package.addCategoryNames([item]);
  res.json({ ...withCategory, manager: await Package.findManagerInfo(item.managerId) });
}