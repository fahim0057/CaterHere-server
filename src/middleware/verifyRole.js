export const verifyRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user?.role)) {
    return res.status(403).json({ message: "You do not have permission" });
  }
  next();
};

export const verifyAdmin = verifyRole("admin");
export const verifyManager = verifyRole("manager");
export const verifyCustomer = verifyRole("customer");