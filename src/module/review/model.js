import { getDB } from "../../config/db.js";

const reviews = () => getDB().collection("reviews");

// The booking ID is used as _id, so each booking can have only one review
export const insertReview = (data) => reviews().insertOne(data);
export const findReview = (bookingId) => reviews().findOne({ _id: bookingId });
export const findLatestReviews = () =>
  reviews()
    .find({}, { projection: { customerName: 1, packageName: 1, rating: 1, comment: 1 } })
    .sort({ createdAt: -1 })
    .limit(6)
    .toArray();