import { getDB } from "../../config/db.js";

const col = (name) => getDB().collection(name);
export const count = (name, filter) => col(name).countDocuments(filter);

export const bookingStats = (match) =>
  col("bookings").aggregate([
    { $match: match },
    { $facet: {
      statuses: [{ $group: { _id: "$status", count: { $sum: 1 } } }],
      popular: [
        { $match: { status: { $nin: ["rejected", "cancelled"] } } },
        { $group: { _id: "$packageId", name: { $first: "$packageName" }, count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 5 },
      ],
      awaiting: [{ $match: { status: "completed", paymentStatus: { $ne: "Paid" } } }],
      recent: [{ $sort: { createdAt: -1 } }, { $limit: 5 }],
    } },
  ]).next();

export const monthlyRevenue = (match) =>
  col("payments").aggregate([
    { $match: { ...match, status: "Paid" } },
    { $group: {
      _id: { $dateToString: { format: "%Y-%m", date: "$payment_date", timezone: "Asia/Dhaka" } },
      revenue: { $sum: "$amount" },
      transactions: { $sum: 1 },
    } },
    { $sort: { _id: 1 } },
  ]).toArray();

export const bookingsByManager = () =>
  col("bookings").aggregate([
    { $group: { _id: "$managerId", count: { $sum: 1 } } },
    { $lookup: {
      from: "user",
      let: { id: "$_id" },
      pipeline: [{ $match: { $expr: { $eq: [{ $toString: "$_id" }, "$$id"] } } }],
      as: "manager",
    } },
    { $project: { count: 1, name: { $first: "$manager.name" } } },
    { $sort: { count: -1 } },
  ]).toArray();