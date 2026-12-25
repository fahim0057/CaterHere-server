import { getDB } from "../../config/db.js";

const notifications = () => getDB().collection("notifications");

export const notify = (userId, message) =>
  notifications().insertOne({ userId, message, read: false, createdAt: new Date() });
export const findForUser = (userId) =>
  notifications().find({ userId }).sort({ createdAt: -1 }).limit(10).toArray();
export const markAllRead = (userId) =>
  notifications().updateMany({ userId, read: false }, { $set: { read: true } });