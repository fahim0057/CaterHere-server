import { ObjectId } from "mongodb";
import * as Category from "./model.js";

// Only accept these fields from the client
function readCategory(body = {}) {
  const data = {};
  for (const key of ["name", "description", "image"]) {
    data[key] = typeof body[key] === "string" ? body[key].trim() : "";
  }
  const missing = Object.keys(data).filter((key) => !data[key]);
  return { data, missing };
}

export async function getCategories(req, res) {
  res.json(await Category.findCategories());
}

export async function createCategory(req, res) {
  const { data, missing } = readCategory(req.body);
  if (missing.length) {
    return res.status(400).json({ message: `Required: ${missing.join(", ")}` });
  }
  if (await Category.findCategoryByName(data.name)) {
    return res.status(409).json({ message: "Category already exists" });
  }
  const result = await Category.insertCategory({ ...data, createdAt: new Date() });
  res.status(201).json({ message: "Category created", insertedId: result.insertedId });
}

export async function updateCategory(req, res) {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ message: "Invalid ID" });

  const { data, missing } = readCategory(req.body);
  if (missing.length) {
    return res.status(400).json({ message: `Required: ${missing.join(", ")}` });
  }
  const sameName = await Category.findCategoryByName(data.name);
  if (sameName && sameName._id.toString() !== id) {
    return res.status(409).json({ message: "Category already exists" });
  }

  const result = await Category.updateCategoryById(id, { ...data, updatedAt: new Date() });
  if (!result.matchedCount) return res.status(404).json({ message: "Category not found" });
  res.json({ message: "Category updated" });
}

export async function deleteCategory(req, res) {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ message: "Invalid ID" });

  if (await Category.countPackagesInCategory(id)) {
    return res.status(409).json({ message: "Packages are using this category" });
  }
  const result = await Category.deleteCategoryById(id);
  if (!result.deletedCount) return res.status(404).json({ message: "Category not found" });
  res.json({ message: "Category deleted" });
}