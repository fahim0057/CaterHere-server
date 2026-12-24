import { randomUUID } from "node:crypto";

const text = (value) => (typeof value === "string" ? value.trim() : "");
const isUrl = (value) => /^https?:\/\/\S+$/.test(value);
const FOOD_TYPES = ["Appetizer", "Main Course", "Dessert", "Beverage"];

export function readPackage(body = {}) {
  const data = {
    name: text(body.name),
    description: text(body.description),
    categoryId: text(body.categoryId),
    image: text(body.image),
    pricePerPerson: Number(body.pricePerPerson),
    minGuests: Number(body.minGuests),
    additionalInfo: text(body.additionalInfo),
    isAvailable: body.isAvailable !== false,
    menuItems: (Array.isArray(body.menuItems) ? body.menuItems : []).map((item) => ({
      id: text(item?.id) || randomUUID(),
      name: text(item?.name),
      description: text(item?.description),
      category: text(item?.category),
      image: text(item?.image),
    })),
  };

  let error;
  if (!data.name || !data.description) error = "Name and description are required";
  else if (!isUrl(data.image)) error = "A valid image URL is required";
  else if (!(data.pricePerPerson > 0 && Number.isFinite(data.pricePerPerson)))
    error = "Price must be greater than 0";
  else if (!(Number.isInteger(data.minGuests) && data.minGuests > 0))
    error = "Minimum guests must be a positive whole number";
  else if (!data.menuItems.length) error = "Add at least one menu item";
  else if (
    data.menuItems.some(
      (i) => !i.name || !i.description || !FOOD_TYPES.includes(i.category) || (i.image && !isUrl(i.image))
    )
  )
    error = "Each menu item needs a name, description and valid food category";

  return { data, error };
}