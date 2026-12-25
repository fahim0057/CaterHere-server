import * as Stats from "./model.js";

export async function getStats(req, res) {
  const { id, role } = req.user;
  const match = role === "admin" ? {} : role === "manager" ? { managerId: id } : { customerId: id };
  const paymentMatch = role === "customer" ? { userId: id } : match;

  const [data, monthly] = await Promise.all([Stats.bookingStats(match), Stats.monthlyRevenue(paymentMatch)]);
  const by = Object.fromEntries(data.statuses.map((s) => [s._id, s.count]));
  const total = data.statuses.reduce((sum, s) => sum + s.count, 0);
  const confirmed = (by.confirmed || 0) + (by.preparation || 0) + (by.in_progress || 0);
  const completed = by.completed || 0;
  const revenue = monthly.reduce((sum, m) => sum + m.revenue, 0);
  const transactions = monthly.reduce((sum, m) => sum + m.transactions, 0);

  let cards;
  if (role === "customer") {
    cards = [["Total bookings", total], ["Pending requests", by.pending || 0], ["Confirmed", confirmed],
      ["Completed events", completed], ["Total paid (BDT)", revenue]];
  } else if (role === "manager") {
    cards = [
      ["Packages", await Stats.count("packages", { managerId: id, isDeleted: false })],
      ["Booking requests", total], ["Confirmed", confirmed], ["Completed events", completed],
      ["Revenue received (BDT)", revenue], ["Successful transactions", transactions],
      ["Awaiting payment", data.awaiting.length],
      ["Pending payments (BDT)", data.awaiting.reduce((sum, b) => sum + b.totalAmount, 0)],
    ];
  } else {
    cards = [
      ["Customers", await Stats.count("user", { role: "customer" })],
      ["Managers", await Stats.count("user", { role: "manager" })],
      ["Packages", await Stats.count("packages", { isDeleted: false })],
      ["Bookings", total], ["Completed events", completed], ["Revenue received (BDT)", revenue],
    ];
  }

  res.json({
    cards,
    statuses: data.statuses.map((s) => ({ name: s._id.replace("_", " "), count: s.count })),
    monthly,
    popular: data.popular,
    awaiting: data.awaiting,
    recent: data.recent,
    byManager: role === "admin" ? await Stats.bookingsByManager() : [],
  });
}