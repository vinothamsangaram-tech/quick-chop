import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, serial, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  mobile: varchar("mobile", { length: 15 }).notNull().unique(),
  pin: varchar("pin", { length: 4 }).notNull(),
  name: text("name").notNull(),
  role: text("role").notNull().default("customer"),
});

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  price: integer("price").notNull(),
  weight: text("weight").notNull(),
  imageUrl: text("image_url").notNull(),
  category: text("category").default("vegetables"),
});

export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id").notNull(),
  agentId: integer("agent_id"),
  status: text("status").notNull().default("pending"),
  totalAmount: integer("total_amount").notNull(),
  deliveryFee: integer("delivery_fee").notNull().default(30),
  customerName: text("customer_name").notNull(),
  customerMobile: text("customer_mobile").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const orderItems = pgTable("order_items", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull(),
  productId: integer("product_id").notNull(),
  productName: text("product_name").notNull(),
  productPrice: integer("product_price").notNull(),
  productWeight: text("product_weight").notNull(),
  quantity: integer("quantity").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  mobile: true,
  pin: true,
  name: true,
});

export const loginSchema = z.object({
  mobile: z.string().min(10).max(15),
  pin: z.string().length(4),
});

export const insertProductSchema = createInsertSchema(products).pick({
  name: true,
  price: true,
  weight: true,
  imageUrl: true,
  category: true,
});

export const insertOrderSchema = z.object({
  items: z.array(z.object({
    productId: z.number(),
    productName: z.string(),
    productPrice: z.number(),
    productWeight: z.string(),
    quantity: z.number().min(1),
  })),
  totalAmount: z.number(),
  deliveryFee: z.number(),
});

export const ORDER_STATUSES = ["pending", "confirmed", "preparing", "out_for_delivery", "delivered", "cancelled"] as const;
export type OrderStatus = typeof ORDER_STATUSES[number];

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertProduct = z.infer<typeof insertProductSchema>;
export type Product = typeof products.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
