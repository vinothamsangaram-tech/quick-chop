# Quick & Chop

## Overview

Quick & Chop is a mobile-first food delivery application for pre-cut vegetables and meal prep items. It's built as an Expo React Native app with an Express.js backend and PostgreSQL database. The app supports three user roles: **customers** (browse/order products), **admins** (manage products, orders, and delivery agents), and **delivery agents** (view and update assigned orders). Authentication uses a simple mobile number + 4-digit PIN system stored in the database.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend (Expo / React Native)
- **Framework**: Expo SDK 54 with expo-router for file-based routing
- **Navigation**: File-based routing with three main route groups:
  - `(tabs)` — Customer-facing: product listing, cart, order history
  - `(admin)` — Admin dashboard: products CRUD, order management, agent management
  - `(agent)` — Delivery agent: assigned orders and status updates
- **State Management**:
  - `@tanstack/react-query` for server state (API data fetching and caching)
  - React Context for auth (`lib/auth-context.tsx`) and cart (`lib/cart-context.tsx`)
  - AsyncStorage for persisting auth session locally
- **UI Libraries**: expo-linear-gradient, expo-image, react-native-reanimated for animations, expo-haptics for tactile feedback, Poppins font family
- **Styling**: StyleSheet-based with a centralized color theme in `constants/colors.ts`

### Backend (Express.js)
- **Server**: Express 5 running on Node.js (`server/index.ts`)
- **API Pattern**: RESTful JSON API under `/api/` prefix
- **Key Routes** (`server/routes.ts`):
  - Auth: `POST /api/auth/register`, `POST /api/auth/login`
  - Products: `GET /api/products` (public), admin CRUD under `/api/admin/products`
  - Orders: Customer order creation, status tracking; admin order management and agent assignment
  - Agents: Admin can create and list delivery agents
- **CORS**: Dynamic origin handling supporting Replit dev/deploy domains and localhost
- **Seeding**: Auto-seeds sample products and an admin account on startup (`server/seed.ts`)
  - Default admin: mobile `9999999999`, PIN `1234`

### Database (PostgreSQL + Drizzle ORM)
- **ORM**: Drizzle ORM with `drizzle-zod` for schema validation
- **Schema** (`shared/schema.ts`): Four tables:
  - `users` — id, mobile (unique), pin, name, role (customer/admin/agent)
  - `products` — id, name, price (integer, INR), weight, imageUrl, category
  - `orders` — id, customerId, agentId, status, totalAmount, deliveryFee, customerName, customerMobile, timestamps
  - `order_items` — id, orderId, productId, productName, productPrice, productWeight, quantity
- **Migrations**: Managed via `drizzle-kit push` (schema push approach, not migration files)
- **Connection**: `DATABASE_URL` environment variable required, uses `pg` Pool

### Shared Code
- `shared/schema.ts` contains both database schema definitions and Zod validation schemas, shared between frontend and backend via path aliases (`@shared/*`)

### Authentication
- No session/token-based auth — the client stores user info locally after login and sends userId with requests
- PIN is stored as plain text in the database (simple/prototype-level security)
- Role-based access: admin routes are prefixed with `/api/admin/`, agent routes with `/api/orders/agent`

### Build & Deployment
- **Development**: Two processes — `expo:dev` for the mobile app, `server:dev` for the Express backend
- **Production**: Static web export via custom build script (`scripts/build.js`), server bundled with esbuild
- **Environment**: Relies on Replit environment variables (`REPLIT_DEV_DOMAIN`, `REPLIT_DOMAINS`, `DATABASE_URL`)

## External Dependencies

### Database
- **PostgreSQL** — Primary data store, connected via `DATABASE_URL` environment variable

### Key NPM Packages
- **expo** (~54.0.27) — React Native framework
- **expo-router** (~6.0.17) — File-based navigation
- **express** (^5.0.1) — HTTP server
- **drizzle-orm** (^0.39.3) — Database ORM
- **drizzle-zod** (^0.7.0) — Schema validation bridge
- **pg** (^8.16.3) — PostgreSQL client
- **@tanstack/react-query** (^5.83.0) — Data fetching and caching
- **zod** — Runtime validation (via drizzle-zod)

### External Services
- **Unsplash** — Product images are sourced from Unsplash URLs (seeded data)
- No payment gateway, push notifications, or third-party auth integrations are currently implemented