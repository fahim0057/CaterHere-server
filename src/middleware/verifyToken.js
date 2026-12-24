import { createRemoteJWKSet, jwtVerify } from "jose";
import { ObjectId } from "mongodb";
import { getDB } from "../config/db.js";

let JWKS;

function getJWKS() {
  if (!JWKS) {
    const clientURL = process.env.CLIENT_URL.replace(/\/+$/, "");
    JWKS = createRemoteJWKSet(new URL(`${clientURL}/api/auth/jwks`));
  }
  return JWKS;
}

export async function verifyToken(req, res, next) {
  const [scheme, token] = (req.headers.authorization || "").split(" ");
  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ message: "Please log in first" });
  }

  let payload;
  try {
    ({ payload } = await jwtVerify(token, getJWKS()));
  } catch (error) {
    console.error("JWT verification failed:", error.message);
    return res.status(401).json({ message: "Invalid or expired token" });
  }

  // Read the role from the database so changes apply immediately
  const id = payload.id || payload.sub;
  if (!ObjectId.isValid(id)) {
    return res.status(401).json({ message: "Invalid token" });
  }

  const user = await getDB().collection("user").findOne({ _id: new ObjectId(id) });
  if (!user) return res.status(401).json({ message: "User not found" });
  if (user.status === "inactive") {
    return res.status(403).json({ message: "Your account is deactivated" });
  }

  req.user = { id, name: user.name, email: user.email, role: user.role || "customer" };
  next();
}