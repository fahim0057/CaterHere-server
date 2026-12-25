import Stripe from "stripe";
import { ObjectId } from "mongodb";
import * as Payment from "./model.js";
import { findBooking } from "../booking/model.js";
import { notify } from "../notification/model.js";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

// Marks a payment Paid only if Stripe confirms it. Safe to run twice.
async function fulfil(session) {
  const payment = await Payment.findPayment({ sessionId: session.id });
  const valid =
    payment &&
    session.status === "complete" &&
    session.payment_status === "paid" &&
    session.currency === "bdt" &&
    session.amount_total === Math.round(payment.amount * 100);
  if (!valid) return false;

  const update = await Payment.updatePayment(
    { sessionId: session.id, status: { $ne: "Paid" } },
    {
      status: "Paid",
      payment_status: session.payment_status,
      customer_email: session.customer_email,
      payment_intent: session.payment_intent,
      payment_date: new Date(),
    }
  );
  await Payment.markBookingPaid(new ObjectId(payment.bookingId));

  // Notify only the first time, not when the success page is refreshed
  if (update.modifiedCount) {
    await notify(payment.userId, `Payment of ${payment.amount} BDT was successful`);
    await notify(payment.managerId, `You received a payment of ${payment.amount} BDT`);
  }
  return true;
}

export async function createCheckout(req, res) {
  const bookingId = req.body?.bookingId;
  if (!ObjectId.isValid(bookingId)) return res.status(400).json({ message: "Invalid booking" });

  const booking = await findBooking(bookingId);
  if (!booking || booking.customerId !== req.user.id) {
    return res.status(404).json({ message: "Booking not found" });
  }
  if (booking.status !== "completed") {
    return res.status(409).json({ message: "You can pay after the event is completed" });
  }
  if (booking.paymentStatus === "Paid") return res.status(409).json({ message: "Already paid" });

  const id = booking._id.toString();
  const pending = await Payment.findPayment({ bookingId: id, status: "Pending" });
  if (pending) {
    const old = await stripe.checkout.sessions.retrieve(pending.sessionId);
    if (old.status === "open") return res.json({ url: old.url });
    if (await fulfil(old)) return res.status(409).json({ message: "Already paid" });
    if (old.status !== "expired") {
      return res.status(409).json({ message: "Your payment is still processing" });
    }
    await Payment.updatePayment({ sessionId: old.id }, { status: "Failed" });
  }

  // The same attempt always gets the same ID, so a double click can't create two sessions
  const attempt = await Payment.countPayments({ bookingId: id, status: "Failed" });
  const transactionId = `CH-${id}-${attempt + 1}`;
  const clientURL = process.env.CLIENT_URL.replace(/\/+$/, "");

  const session = await stripe.checkout.sessions.create(
    {
      mode: "payment",
      customer_email: req.user.email,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "bdt",
            unit_amount: Math.round(booking.totalAmount * 100), // from the database
            product_data: { name: `${booking.packageName} (${booking.guests} guests)` },
          },
        },
      ],
      metadata: { userId: req.user.id, bookingId: id, transactionId },
      success_url: `${clientURL}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${clientURL}/dashboard/customer/bookings`,
      integration_identifier: "ph0011",
    },
    { idempotencyKey: transactionId }
  );

  await Payment.savePendingPayment({
    transactionId,
    sessionId: session.id,
    bookingId: id,
    userId: req.user.id,
    customerName: req.user.name,
    managerId: booking.managerId,
    amount: booking.totalAmount,
    paymentMethod: "Stripe",
    status: "Pending",
    createdAt: new Date(),
  });
  res.json({ url: session.url });
}

export async function checkoutVerify(req, res) {
  const sessionId = req.body?.sessionId;
  if (typeof sessionId !== "string" || !sessionId.startsWith("cs_")) {
    return res.status(400).json({ success: false, message: "Session ID is required" });
  }
  const session = await stripe.checkout.sessions.retrieve(sessionId);
  if (session.metadata?.userId !== req.user.id) {
    return res.status(403).json({ success: false, message: "This payment is not yours" });
  }
  if (!(await fulfil(session))) {
    return res.status(400).json({ success: false, message: "Payment verification failed" });
  }
  res.json({ success: true, message: "Payment verified successfully" });
}

export async function getMyPayments(req, res) {
  res.json(await Payment.findPayments({ userId: req.user.id }));
}

export async function getManagerPayments(req, res) {
  res.json(await Payment.findPayments({ managerId: req.user.id }));
}

export async function paymentWebhook(req, res) {
  const signature = req.headers["stripe-signature"];
  let event;
  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (error) {
    console.error("Webhook signature verification failed:", error.message);
    return res.status(400).json({ message: "Invalid signature" });
  }

  if (event.type === "checkout.session.completed") {
    await fulfil(event.data.object);
  } else if (event.type === "checkout.session.expired") {
    await Payment.updatePayment(
      { sessionId: event.data.object.id, status: "Pending" },
      { status: "Failed" }
    );
  }

  res.json({ received: true });
}

export async function refundPayment(req, res) {
  const { id } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ message: "Invalid payment ID" });

  const payment = await Payment.findPayment({ _id: new ObjectId(id) });
  if (!payment || payment.status !== "Paid" || !payment.payment_intent) {
    return res.status(409).json({ message: "Only paid Stripe transactions can be refunded" });
  }

  await stripe.refunds.create(
    { payment_intent: payment.payment_intent },
    { idempotencyKey: `refund-${payment._id}` }
  );
  await Payment.updatePayment({ _id: payment._id }, { status: "Refunded" });
  await Payment.setBookingPaymentStatus(new ObjectId(payment.bookingId), "Refunded");
  await notify(payment.userId, `Refund of ${payment.amount} BDT was completed`);
  await notify(payment.managerId, `A payment of ${payment.amount} BDT was refunded`);

  res.json({ message: "Payment refunded" });
}