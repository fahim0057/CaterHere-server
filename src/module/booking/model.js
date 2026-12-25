import { ObjectId } from "mongodb";
import { getDB } from "../../config/db.js";

const bookings = () => getDB().collection("bookings");

export const insertBooking = (data) => bookings().insertOne(data);
export const findBookings = (filter) => bookings().find(filter).sort({ createdAt: -1 }).toArray();
export const findBooking = (id) => bookings().findOne({ _id: new ObjectId(id) });
// The update only happens if the filter still matches, including the current status
export const changeStatus = (filter, status) =>
  bookings().updateOne(filter, { $set: { status, updatedAt: new Date() } });
export const setIssue = (id, issue) => bookings().updateOne({ _id: new ObjectId(id) }, { $set: { issue } });