import { MongoClient } from "mongodb";

let database;
let connectionPromise;

export async function connectDB() {
  if (database) return database;
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is not configured");

  if (!connectionPromise) {
    const client = new MongoClient(process.env.MONGODB_URI);
    connectionPromise = client
      .connect()
      .then(async () => {
        const db = client.db(process.env.DB_NAME || "CaterHere");
        // Each payment must have a unique transaction ID
        await db.collection("payments").createIndex({ transactionId: 1 }, { unique: true });
        database = db;
        console.log("Connected to MongoDB");
        return database;
      })
      .catch((error) => {
        connectionPromise = undefined;
        throw error;
      });
  }
  return connectionPromise;
}

export function getDB() {
  if (!database) throw new Error("Database is not connected");
  return database;
}