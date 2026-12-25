import { ObjectId } from "mongodb";
import * as Booking from "./model.js";
import * as Package from "../package/model.js";
import { notify } from "../notification/model.js";

const text = (value) => (typeof value === "string" ? value.trim() : "");
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });

// Which status each new status is allowed to come from
const NEXT = {
  confirmed: "pending",
  rejected: "pending",
  preparation: "confirmed",
  in_progress: "preparation",
  completed: "in_progress",
};

export async function createBooking(req, res) {
  const body = req.body || {};
  const packageId = text(body.packageId);
  const eventType = text(body.eventType);
  const eventDate = text(body.eventDate);
  const location = text(body.location);
  const phone = text(body.phone);
  const guests = Number(body.guests);

  if (!ObjectId.isValid(packageId)) return res.status(400).json({ message: "Invalid package" });
  if (!eventType || !location || !phone) {
    return res.status(400).json({ message: "Event type, location and phone are required" });
  }
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(eventDate) && !Number.isNaN(Date.parse(eventDate));
  if (!validDate || eventDate <= today()) {
    return res.status(400).json({ message: "Choose a future event date" });
  }

  const filter = await Package.publicFilter();
  const item = await Package.findOnePackage({ ...filter, _id: new ObjectId(packageId) });
  if (!item) return res.status(404).json({ message: "Package is not available" });
  if (!Number.isInteger(guests) || guests < item.minGuests) {
    return res.status(400).json({ message: `Minimum ${item.minGuests} guests required` });
  }

  const result = await Booking.insertBooking({
    customerId: req.user.id,
    customerName: req.user.name,
    customerEmail: req.user.email,
    managerId: item.managerId,
    packageId,
    // Copies, so later package edits don't change old bookings
    packageName: item.name,
    menuItems: item.menuItems,
    pricePerPerson: item.pricePerPerson,
    guests,
    totalAmount: item.pricePerPerson * guests,
    eventType,
    eventDate,
    location,
    phone,
    instructions: text(body.instructions),
    status: "pending",
    paymentStatus: "Pending",
    createdAt: new Date(),
  });
  await notify(req.user.id, `Your request for ${item.name} was submitted. Total: ${item.pricePerPerson * guests} BDT`);
  await notify(item.managerId, `New booking request for ${item.name}`);
  res.status(201).json({ message: "Booking request sent", insertedId: result.insertedId });
}

export async function getMyBookings(req, res) {
  res.json(await Booking.findBookings({ customerId: req.user.id }));
}

export async function getManagerBookings(req, res) {
  res.json(await Booking.findBookings({ managerId: req.user.id }));
}

export async function getBooking(req, res) {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ message: "Invalid ID" });
  const booking = await Booking.findBooking(id);
  const allowed =
    booking &&
    (req.user.role === "admin" || [booking.customerId, booking.managerId].includes(req.user.id));
  if (!allowed) return res.status(404).json({ message: "Booking not found" });
  res.json(booking);
}

export async function cancelBooking(req, res) {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ message: "Invalid ID" });
  const result = await Booking.changeStatus(
    { _id: new ObjectId(id), customerId: req.user.id, status: "pending" },
    "cancelled"
  );
  if (!result.matchedCount) {
    return res.status(409).json({ message: "Only your pending bookings can be cancelled" });
  }
  res.json({ message: "Booking cancelled" });
}

export async function updateStatus(req, res) {
  const { id } = req.params;
  const status = text(req.body?.status);
  if (!ObjectId.isValid(id) || !Object.hasOwn(NEXT, status)) {
    return res.status(400).json({ message: "Invalid request" });
  }
  const result = await Booking.changeStatus(
    { _id: new ObjectId(id), managerId: req.user.id, status: NEXT[status] },
    status
  );
  if (!result.matchedCount) return res.status(409).json({ message: "This status change is not allowed" });
  const booking = await Booking.findBooking(id);
  const words = status === "confirmed" ? "accepted" : status.replace("_", " ");
  await notify(booking.customerId, `Your booking for ${booking.packageName} is now: ${words}`);
  res.json({ message: "Status updated" });
}
export async function reportIssue(req, res) {
  const { id } = req.params;
  const reason = text(req.body?.reason);
  if (!ObjectId.isValid(id) || reason.length < 10 || reason.length > 500) {
    return res.status(400).json({ message: "Describe the issue in 10 to 500 characters" });
  }
  const booking = await Booking.findBooking(id);
  if (!booking || ![booking.customerId, booking.managerId].includes(req.user.id)) {
    return res.status(404).json({ message: "Booking not found" });
  }
  if (booking.issue?.status === "open") {
    return res.status(409).json({ message: "An issue is already open" });
  }
  await Booking.setIssue(id, { reason, reportedBy: req.user.name, role: req.user.role, status: "open", createdAt: new Date() });
  res.json({ message: "Issue reported to the admin" });
}

export async function resolveIssue(req, res) {
  const { id } = req.params;
  const booking = ObjectId.isValid(id) && (await Booking.findBooking(id));
  if (booking?.issue?.status !== "open") return res.status(404).json({ message: "No open issue" });
  await Booking.setIssue(id, { ...booking.issue, status: "resolved", resolvedAt: new Date() });
  res.json({ message: "Issue resolved" });
}