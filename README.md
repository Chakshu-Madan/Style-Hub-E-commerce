# StyleHub – Full-Stack E-Commerce Platform

A fashion store built for the Full-Stack Web Development capstone (Project 3 – E-Commerce Platform).
Customers browse products, keep a cart and wishlist, check out with a clearly labelled **mock payment**, and track orders.
Admins manage inventory, categories and orders and see live statistics.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS 4, Redux Toolkit, React Router, Axios, Recharts |
| Backend | Node.js, Express 5 (REST API), JWT authentication, bcrypt password hashing |
| Database | MongoDB (Atlas) with Mongoose |
| Tools | Git/GitHub, Postman, VS Code |

## Features

**Customer:** register / login / logout, profile and change password, saved addresses, product search + category filter + sort + pagination, product details with stock status, cart (persisted per user), wishlist, checkout with server-side totals, mock payment (success / failure simulation) or cash on delivery, order history, order details with status tracking, order cancellation (before shipping).

**Admin:** role-protected dashboard with real database statistics (sales, orders, customers, 7-day sales chart, best sellers, low stock), product CRUD, category CRUD, order list with search/filter, order status updates (Placed → Confirmed → Shipped → Delivered, or Cancelled).

**Security & quality:** passwords hashed with bcrypt, JWT-protected routes, role checks enforced on the **backend**, input validation on frontend and backend, centralised error handling, prices and totals never trusted from the client, atomic stock reservation, no card data ever collected, secrets only in environment variables.

## Project structure

```
StyleHub/
├── client/                 React frontend
│   └── src/ components/  pages/  pages/admin/  store/  services/  hooks/  utils/
├── server/                 Express backend
│   ├── config/  controllers/  middleware/  models/  routes/  utils/
│   └── server.js
└── docs/                   Postman collection
```

## Run locally

Requirements: Node.js 20+, a MongoDB Atlas database (free tier) or local MongoDB.

```bash
# 1. Backend
cd server
npm install
cp .env.example .env        # then edit .env (Windows: copy .env.example .env)
npm run seed:admin          # creates the admin account from .env
npm run seed:products       # loads sample categories + products (needs internet)
npm run seed:demo           # creates the demo customer + a demo address
npm run dev                 # http://localhost:5000

# 2. Frontend (new terminal)
cd client
npm install
cp .env.example .env
npm run dev                 # http://localhost:5173
```

### Environment variables

`server/.env`

| Name | Purpose |
|---|---|
| `PORT` | API port (default 5000) |
| `CLIENT_URL` | Allowed frontend origin(s), comma separated (CORS) |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Long random secret used to sign tokens |
| `JWT_EXPIRES_IN` | Token lifetime, e.g. `7d` |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Admin account created by `npm run seed:admin` |
| `NODE_ENV` | `production` on the live server |

`client/.env`: `VITE_API_URL` – backend URL ending in `/api`.

### Demo credentials

| Role | Email | Password |
|---|---|---|
| Admin | the `ADMIN_EMAIL` you set in `server/.env` | the `ADMIN_PASSWORD` you set |
| Customer | `customer@stylehub.com` | `Customer@123` (created by `npm run seed:demo`) |

## Database models

| Model | Main fields |
|---|---|
| **User** | name, email (unique), password (hashed, never returned), role (`customer` \| `admin`) |
| **Category** | name, slug (unique) |
| **Product** | name, description, price, images[], category → Category, stock |
| **Cart** | user → User (one per user), items[{ product → Product, quantity }] |
| **Wishlist** | user → User (one per user), products[] → Product |
| **Address** | user → User, fullName, phone, line1, line2, city, state, postalCode, isDefault |
| **Order** | orderNumber (unique), user → User, items[] (snapshot: product, name, image, price, quantity), shippingAddress (snapshot), paymentMethod, paymentStatus, paymentReference, itemsPrice, shippingPrice, taxPrice, totalPrice, orderStatus, statusHistory[], cancelledAt, deliveredAt |

Orders store **snapshots** of the items and address, so later price edits or deleted products never change past orders.

Pricing rules (`server/utils/pricing.js`): shipping is $10, free when items total ≥ $100; tax is 5%.

## API reference

Base URL: `http://localhost:5000/api`. All bodies are JSON. Errors look like `{ "success": false, "message": "..." }`.
Protected routes need the header `Authorization: Bearer <token>`.

### Auth
| Method | Endpoint | Access | Body | Success | Errors |
|---|---|---|---|---|---|
| POST | `/auth/register` | Public | `name, email, password` | 201 `{ token, user }` | 400 invalid, 409 email exists |
| POST | `/auth/login` | Public | `email, password` | 200 `{ token, user }` | 400 missing, 401 wrong credentials |
| GET | `/auth/me` | Logged in | – | 200 `{ user }` | 401 |
| PUT | `/auth/profile` | Logged in | `name` | 200 `{ user }` | 400 |
| PUT | `/auth/password` | Logged in | `currentPassword, newPassword` | 200 | 400 wrong/invalid |

### Categories
| Method | Endpoint | Access | Notes |
|---|---|---|---|
| GET | `/categories` | Public | 200 list |
| POST | `/categories` | Admin | body `name`; 201, 409 duplicate |
| PUT | `/categories/:id` | Admin | body `name`; 200, 404, 409 |
| DELETE | `/categories/:id` | Admin | 200; 409 if it still has products |

### Products
| Method | Endpoint | Access | Notes |
|---|---|---|---|
| GET | `/products?search=&category=<slug>&sort=newest\|price-asc\|price-desc&page=&limit=` | Public | 200 `{ products, total, page, pages }` |
| GET | `/products/:id` | Public | 200, 404, 400 bad id |
| POST | `/products` | Admin | `name, description, price, images[], category, stock`; 201, 400 |
| PUT | `/products/:id` | Admin | any of the fields above; 200, 404 |
| DELETE | `/products/:id` | Admin | 200, 404 |

### Cart (logged in)
| Method | Endpoint | Body | Notes |
|---|---|---|---|
| GET | `/cart` | – | cart with server-calculated subtotal |
| POST | `/cart` | `productId, quantity?` | adds to existing quantity; 400 if above stock |
| PUT | `/cart/:productId` | `quantity` | sets quantity |
| DELETE | `/cart/:productId` | – | removes one item |
| DELETE | `/cart` | – | empties cart |

### Wishlist (logged in)
`GET /wishlist` · `POST /wishlist` (`productId`) · `DELETE /wishlist/:productId`

### Addresses (logged in, own addresses only)
| Method | Endpoint | Notes |
|---|---|---|
| GET | `/addresses` | default address first |
| POST | `/addresses` | 201; max 5 per user; phone = 10 digits, postalCode = 6 digits |
| PUT | `/addresses/:id` | 200, 404 if not yours |
| PATCH | `/addresses/:id/default` | makes it the default |
| DELETE | `/addresses/:id` | 200 |

### Orders (logged in)
| Method | Endpoint | Body | Success | Errors |
|---|---|---|---|---|
| GET | `/orders/summary` | – | 200 cart + server totals + stock `issues` | – |
| POST | `/orders` | `addressId, paymentMethod` (`mock_card` \| `cod`), `simulatePayment?` (`success` \| `failure`) | 201 `{ order }` | 400 empty cart / stock / invalid, 402 simulated payment failed, 404 address, 409 stock taken meanwhile |
| GET | `/orders/my-orders?page=&limit=` | – | 200 own orders | – |
| GET | `/orders/:id` | – | 200 | 403 not yours, 404 |
| PATCH | `/orders/:id/cancel` | – | 200 cancelled, stock restored, paid orders marked refunded | 400 already shipped/delivered/cancelled, 404 |

### Admin (admin only – 403 for customers)
| Method | Endpoint | Body / query | Notes |
|---|---|---|---|
| GET | `/admin/dashboard` | – | totals, sales per day, orders by status, best sellers, low stock, recent orders |
| GET | `/admin/orders?status=&search=&page=&limit=` | – | all orders, newest first |
| GET | `/admin/orders/:id` | – | any order |
| PATCH | `/admin/orders/:id/status` | `status` | allowed: placed→confirmed→shipped→delivered; placed/confirmed→cancelled; others 400 |

### Health
`GET /health` → API and database status.

## Testing

Import `docs/StyleHub.postman_collection.json` into Postman and run it with the Collection Runner (see `docs/TESTING.md`).

## Credits

Sample product data from [FakeStoreAPI](https://fakestoreapi.com). Libraries are listed in the two `package.json` files.
