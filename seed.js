import "dotenv/config";
import { connectDB } from "./src/config/db.js";

const db = await connectDB();
const manager = await db.collection("user").findOne({ email: "manager@caterhere.com" });
if (!manager) throw new Error("Register manager@caterhere.com first");

const samples = [
  ["Wedding Catering", "Royal Wedding Feast", 850],
  ["Corporate Catering", "Office Lunch Box", 350],
  ["Birthday Party Catering", "Birthday Bash", 450],
];

for (const [categoryName, name, pricePerPerson] of samples) {
  await db.collection("categories").updateOne(
    { name: categoryName },
    { $setOnInsert: { description: categoryName, image: "https://placehold.co/600x400", createdAt: new Date() } },
    { upsert: true }
  );
  const category = await db.collection("categories").findOne({ name: categoryName });

  await db.collection("packages").updateOne(
    { name, managerId: manager._id.toString() },
    {
      $setOnInsert: {
        description: `${name}, freshly prepared for your guests`,
        categoryId: category._id.toString(),
        image: "https://placehold.co/600x400",
        pricePerPerson,
        minGuests: 30,
        additionalInfo: "",
        menuItems: [
          { id: "1", name: "Chicken Biryani", description: "Fragrant rice with chicken", category: "Main Course", image: "" },
          { id: "2", name: "Firni", description: "Traditional rice pudding", category: "Dessert", image: "" },
        ],
        isAvailable: true,
        isVisible: true,
        isDeleted: false,
        createdAt: new Date(),
      },
    },
    { upsert: true }
  );
}

console.log("Sample data added");
process.exit(0);