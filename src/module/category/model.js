import { ObjectId } from "mongodb";
import { getDB } from "../../config/db.js";

const categories = () => getDB().collection("categories");

export const findCategories = () => categories().find().sort({ name: 1 }).toArray();
export const findCategoryByName = (name) =>
  categories().findOne({ name }, { collation: { locale: "en", strength: 2 } });
export const insertCategory = (data) => categories().insertOne(data);
export const updateCategoryById = (id, data) =>
  categories().updateOne({ _id: new ObjectId(id) }, { $set: data });
export const deleteCategoryById = (id) => categories().deleteOne({ _id: new ObjectId(id) });
export const countPackagesInCategory = (categoryId) =>
  getDB().collection("packages").countDocuments({ categoryId, isDeleted: false });