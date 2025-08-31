import { MongoClient, Db, Collection } from "mongodb";

if (!process.env.MONGODB_URI) {
  throw new Error('Invalid/Missing environment variable: "MONGODB_URI"');
}

const uri = process.env.MONGODB_URI;
const options = {};

let client: MongoClient;
let clientPromise: Promise<MongoClient>;

if (process.env.NODE_ENV === "development") {
  // In development mode, use a global variable so that the value
  // is preserved across module reloads caused by HMR (Hot Module Replacement).
  const globalWithMongo = global as typeof globalThis & {
    _mongoClientPromise?: Promise<MongoClient>;
  };

  if (!globalWithMongo._mongoClientPromise) {
    client = new MongoClient(uri, options);
    globalWithMongo._mongoClientPromise = client.connect();
  }
  clientPromise = globalWithMongo._mongoClientPromise;
} else {
  // In production mode, it's best to not use a global variable.
  client = new MongoClient(uri, options);
  clientPromise = client.connect();
}

// Database and collection helpers
export async function getDb(): Promise<Db> {
  const client = await clientPromise;
  return client.db("eve_esi");
}

export async function getCollection(
  collectionName: string
): Promise<Collection> {
  const db = await getDb();
  return db.collection(collectionName);
}

// Specific collection helpers
export async function getCategoriesCollection(): Promise<Collection> {
  return getCollection("item_categories");
}

export async function getCategoryDetailsCollection(): Promise<Collection> {
  return getCollection("item_category_details");
}

export async function getItemGroupsCollection(): Promise<Collection> {
  return getCollection("item_groups");
}

export async function getItemGroupDetailsCollection(): Promise<Collection> {
  return getCollection("item_group_details");
}

export async function getMarketItemGroupsCollection(): Promise<Collection> {
  return getCollection("market_item_groups");
}

// Connection testing
export async function testConnection(): Promise<boolean> {
  try {
    const client = await clientPromise;
    await client.db("eve_esi").admin().ping();
    console.log("✅ MongoDB connection successful");
    return true;
  } catch (error) {
    console.error("❌ MongoDB connection failed:", error);
    return false;
  }
}

export default clientPromise;
