import { ObjectId } from "mongodb";
import * as Review from "./model.js";
import { findBooking } from "../booking/model.js";

export async function getReviews(req, res) {
  res.json(await Review.findLatestReviews());
}

export async function getBookingReview(req, res) {
  const review = await Review.findReview(req.params.bookingId);
  res.json(review?.customerId === req.user.id ? review : null);
}

export async function createReview(req, res) {
  const { bookingId } = req.body || {};
  const rating = Number(req.body?.rating);
  const comment = typeof req.body?.comment === "string" ? req.body.comment.trim() : "";

  if (!ObjectId.isValid(bookingId)) return res.status(400).json({ message: "Invalid booking" });
  if (!Number.isInteger(rating) || rating < 1 || rating > 5 || !comment || comment.length > 500) {
    return res.status(400).json({ message: "Give 1 to 5 stars and a comment of up to 500 characters" });
  }

  const booking = await findBooking(bookingId);
  if (!booking || booking.customerId !== req.user.id) {
    return res.status(404).json({ message: "Booking not found" });
  }
  if (booking.status !== "completed" || booking.paymentStatus !== "Paid") {
    return res.status(409).json({ message: "You can review after completion and payment" });
  }

  try {
    await Review.insertReview({
      _id: booking._id.toString(),
      customerId: req.user.id,
      customerName: req.user.name,
      managerId: booking.managerId,
      packageId: booking.packageId,
      packageName: booking.packageName,
      rating,
      comment,
      createdAt: new Date(),
    });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: "Already reviewed" });
    throw error;
  }
  res.status(201).json({ message: "Thank you for your review" });
}