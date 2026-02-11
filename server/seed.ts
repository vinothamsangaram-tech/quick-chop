import { db } from "./storage";
import { products, users } from "@shared/schema";
import { eq } from "drizzle-orm";

const sampleProducts = [
  { name: "Fresh Onions (Chopped)", price: 45, weight: "500g", imageUrl: "https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?w=400", category: "vegetables" },
  { name: "Tomatoes (Diced)", price: 40, weight: "500g", imageUrl: "https://images.unsplash.com/photo-1546470427-0d4db154ceb8?w=400", category: "vegetables" },
  { name: "Green Capsicum (Sliced)", price: 60, weight: "250g", imageUrl: "https://images.unsplash.com/photo-1563565375-f3fdfdbefa83?w=400", category: "vegetables" },
  { name: "Carrots (Julienne)", price: 50, weight: "500g", imageUrl: "https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?w=400", category: "vegetables" },
  { name: "Cabbage (Shredded)", price: 35, weight: "500g", imageUrl: "https://images.unsplash.com/photo-1594282486552-05b4d80fbb9f?w=400", category: "vegetables" },
  { name: "Potatoes (Cubed)", price: 40, weight: "1kg", imageUrl: "https://images.unsplash.com/photo-1518977676601-b53f82ber7d5?w=400", category: "vegetables" },
  { name: "Cauliflower (Florets)", price: 55, weight: "500g", imageUrl: "https://images.unsplash.com/photo-1568702846914-96b305d2aaeb?w=400", category: "vegetables" },
  { name: "Spinach (Washed & Cut)", price: 30, weight: "250g", imageUrl: "https://images.unsplash.com/photo-1576045057995-568f588f82fb?w=400", category: "vegetables" },
  { name: "Beans (Chopped)", price: 65, weight: "250g", imageUrl: "https://images.unsplash.com/photo-1567375698348-5d9d5ae10c4e?w=400", category: "vegetables" },
  { name: "Mixed Vegetables", price: 80, weight: "500g", imageUrl: "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=400", category: "vegetables" },
  { name: "Beetroot (Sliced)", price: 45, weight: "500g", imageUrl: "https://images.unsplash.com/photo-1593105544559-ecb03bf76f82?w=400", category: "vegetables" },
  { name: "Mushrooms (Sliced)", price: 90, weight: "200g", imageUrl: "https://images.unsplash.com/photo-1504545102780-26774c1bb073?w=400", category: "vegetables" },
];

export async function seedProducts() {
  const existing = await db.select().from(products);
  if (existing.length === 0) {
    await db.insert(products).values(sampleProducts);
    console.log("Seeded products table with sample data");
  } else {
    console.log("Products table already has data, skipping seed");
  }
}

export async function seedAdmin() {
  const existing = await db.select().from(users).where(eq(users.mobile, "9999999999"));
  if (existing.length === 0) {
    await db.insert(users).values({
      name: "Admin",
      mobile: "9999999999",
      pin: "1234",
      role: "admin",
    });
    console.log("Seeded admin account (mobile: 9999999999, PIN: 1234)");
  } else {
    if (existing[0].role !== "admin") {
      await db.update(users).set({ role: "admin" }).where(eq(users.mobile, "9999999999"));
      console.log("Updated existing user to admin role");
    } else {
      console.log("Admin account already exists, skipping seed");
    }
  }
}
