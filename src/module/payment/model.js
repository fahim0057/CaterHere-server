import { getDB } from "../../config/db.js";

const payments = () => getDB().collection("payments");

export const findPayment = (filter) => payments().findOne(filter);
export const findPayments = (filter) => payments().find(filter).sort({ createdAt: -1 }).toArray();
export const countPayments = (filter) => payments().countDocuments(filter);
export const updatePayment = (filter, data) => payments().updateOne(filter, { $set: data });
export const savePendingPayment = (data) =>
  payments().updateOne({ transactionId: data.transactionId }, { $setOnInsert: data }, { upsert: true });
export const markBookingPaid = (_id) =>
  getDB().collection("bookings").updateOne({ _id }, { $set: { paymentStatus: "Paid" } });
export const setBookingPaymentStatus = (_id, status) =>
  getDB().collection("bookings").updateOne({ _id }, { $set: { paymentStatus: status } });