import type { Express } from "express";
import { createServer, type Server } from "node:http";
import { storage } from "./storage";
import { insertUserSchema, loginSchema, insertProductSchema, insertOrderSchema, ORDER_STATUSES } from "@shared/schema";
import { seedProducts, seedAdmin } from "./seed";

export async function registerRoutes(app: Express): Promise<Server> {
  await seedProducts();
  await seedAdmin();

  app.post("/api/auth/register", async (req, res) => {
    try {
      const parsed = insertUserSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid input. Name, mobile (10+ digits), and 4-digit PIN required." });
      }
      const existing = await storage.getUserByMobile(parsed.data.mobile);
      if (existing) {
        return res.status(409).json({ message: "An account with this mobile number already exists." });
      }
      const user = await storage.createUser({ ...parsed.data, role: "customer" });
      return res.json({ id: user.id, name: user.name, mobile: user.mobile, role: user.role });
    } catch (error) {
      console.error("Register error:", error);
      return res.status(500).json({ message: "Registration failed. Please try again." });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const parsed = loginSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Please enter a valid mobile number and 4-digit PIN." });
      }
      const user = await storage.getUserByMobile(parsed.data.mobile);
      if (!user || user.pin !== parsed.data.pin) {
        return res.status(401).json({ message: "Invalid mobile number or PIN." });
      }
      return res.json({ id: user.id, name: user.name, mobile: user.mobile, role: user.role });
    } catch (error) {
      console.error("Login error:", error);
      return res.status(500).json({ message: "Login failed. Please try again." });
    }
  });

  // ---- Products (public read, admin write) ----
  app.get("/api/products", async (_req, res) => {
    try {
      const allProducts = await storage.getProducts();
      return res.json(allProducts);
    } catch (error) {
      console.error("Products error:", error);
      return res.status(500).json({ message: "Failed to fetch products." });
    }
  });

  app.get("/api/products/:id", async (req, res) => {
    try {
      const product = await storage.getProduct(parseInt(req.params.id));
      if (!product) return res.status(404).json({ message: "Product not found." });
      return res.json(product);
    } catch (error) {
      return res.status(500).json({ message: "Failed to fetch product." });
    }
  });

  app.post("/api/admin/products", async (req, res) => {
    try {
      const parsed = insertProductSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ message: "Invalid product data." });
      const product = await storage.createProduct(parsed.data);
      return res.json(product);
    } catch (error) {
      console.error("Create product error:", error);
      return res.status(500).json({ message: "Failed to create product." });
    }
  });

  app.put("/api/admin/products/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const updated = await storage.updateProduct(id, req.body);
      if (!updated) return res.status(404).json({ message: "Product not found." });
      return res.json(updated);
    } catch (error) {
      return res.status(500).json({ message: "Failed to update product." });
    }
  });

  app.delete("/api/admin/products/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const deleted = await storage.deleteProduct(id);
      if (!deleted) return res.status(404).json({ message: "Product not found." });
      return res.json({ success: true });
    } catch (error) {
      return res.status(500).json({ message: "Failed to delete product." });
    }
  });

  // ---- Agents (admin manages) ----
  app.get("/api/admin/agents", async (_req, res) => {
    try {
      const agents = await storage.getUsersByRole("agent");
      return res.json(agents.map(a => ({ id: a.id, name: a.name, mobile: a.mobile, role: a.role })));
    } catch (error) {
      return res.status(500).json({ message: "Failed to fetch agents." });
    }
  });

  app.post("/api/admin/agents", async (req, res) => {
    try {
      const parsed = insertUserSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ message: "Invalid input. Name, mobile, and 4-digit PIN required." });
      const existing = await storage.getUserByMobile(parsed.data.mobile);
      if (existing) return res.status(409).json({ message: "An account with this mobile number already exists." });
      const agent = await storage.createUser({ ...parsed.data, role: "agent" });
      return res.json({ id: agent.id, name: agent.name, mobile: agent.mobile, role: agent.role });
    } catch (error) {
      console.error("Create agent error:", error);
      return res.status(500).json({ message: "Failed to create agent." });
    }
  });

  // ---- Orders ----
  app.post("/api/orders", async (req, res) => {
    try {
      const { userId, ...body } = req.body;
      const parsed = insertOrderSchema.safeParse(body);
      if (!parsed.success) return res.status(400).json({ message: "Invalid order data." });
      const user = await storage.getUser(userId);
      if (!user) return res.status(404).json({ message: "User not found." });
      const order = await storage.createOrder(
        {
          customerId: user.id,
          totalAmount: parsed.data.totalAmount,
          deliveryFee: parsed.data.deliveryFee,
          customerName: user.name,
          customerMobile: user.mobile,
        },
        parsed.data.items
      );
      return res.json(order);
    } catch (error) {
      console.error("Create order error:", error);
      return res.status(500).json({ message: "Failed to place order." });
    }
  });

  app.get("/api/orders/customer/:customerId", async (req, res) => {
    try {
      const customerOrders = await storage.getOrdersByCustomer(parseInt(req.params.customerId));
      return res.json(customerOrders);
    } catch (error) {
      return res.status(500).json({ message: "Failed to fetch orders." });
    }
  });

  app.get("/api/orders/agent/:agentId", async (req, res) => {
    try {
      const agentOrders = await storage.getOrdersByAgent(parseInt(req.params.agentId));
      return res.json(agentOrders);
    } catch (error) {
      return res.status(500).json({ message: "Failed to fetch orders." });
    }
  });

  app.get("/api/admin/orders", async (_req, res) => {
    try {
      const allOrders = await storage.getAllOrders();
      return res.json(allOrders);
    } catch (error) {
      return res.status(500).json({ message: "Failed to fetch orders." });
    }
  });

  app.get("/api/orders/:id/items", async (req, res) => {
    try {
      const items = await storage.getOrderItems(parseInt(req.params.id));
      return res.json(items);
    } catch (error) {
      return res.status(500).json({ message: "Failed to fetch order items." });
    }
  });

  app.patch("/api/orders/:id/status", async (req, res) => {
    try {
      const { status } = req.body;
      if (!ORDER_STATUSES.includes(status)) {
        return res.status(400).json({ message: "Invalid order status." });
      }
      const updated = await storage.updateOrderStatus(parseInt(req.params.id), status);
      if (!updated) return res.status(404).json({ message: "Order not found." });
      return res.json(updated);
    } catch (error) {
      return res.status(500).json({ message: "Failed to update order status." });
    }
  });

  app.patch("/api/admin/orders/:id/assign", async (req, res) => {
    try {
      const { agentId } = req.body;
      if (!agentId) return res.status(400).json({ message: "Agent ID is required." });
      const updated = await storage.assignOrderToAgent(parseInt(req.params.id), agentId);
      if (!updated) return res.status(404).json({ message: "Order not found." });
      return res.json(updated);
    } catch (error) {
      return res.status(500).json({ message: "Failed to assign order." });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
