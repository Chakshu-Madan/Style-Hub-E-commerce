# StyleHub – Testing Guide

## Before you start
1. Backend running (`npm run dev` in `server`), frontend running (`npm run dev` in `client`).
2. Seeds done: `npm run seed:admin`, `npm run seed:products`, `npm run seed:demo`.

## A. Postman (API tests)
1. Postman → **Import** → `docs/StyleHub.postman_collection.json`.
2. Open the collection → **Variables** tab → fill **Current value** of `adminEmail` and `adminPassword` (the admin from your `server/.env`). Leave `baseUrl` as `http://localhost:5000/api` (change it for the deployed backend). Save.
3. Click **Run collection** → keep the order → **Run**. Every request has automatic checks; all should be green.
   The collection creates its own test customers, category and products, and (last folder) deletes them again.
4. To demonstrate any single API in the viva, open that request and press **Send**.

| Folder | What it proves |
|---|---|
| 0 Health | server + database connected |
| 1 Authentication | register, duplicate email (409), invalid input (400), wrong password (401), unknown user (401), `/auth/me`, no token (401) |
| 2 Authorization | customer blocked (403) from admin APIs, no/garbage token blocked (401) |
| 3 Admin products | category + product creation, invalid product rejected, public listing, 404/400 ids |
| 4 Cart | add, above-stock rejected, invalid id/quantity rejected |
| 5 Addresses | validation, default address, other users cannot touch your address |
| 6 Checkout and orders | server-calculated totals, failed payment changes nothing, successful payment creates order, stock reduced, cart emptied, order history, owner-only access |
| 7 Stock validation | out-of-stock item blocks checkout |
| 8 Admin order management | filters, invalid/skipped status rejected, full Placed → Confirmed → Shipped → Delivered flow, cannot cancel shipped/delivered |
| 9 Cancellation | stock restored on cancel, double cancel rejected |
| 10 Dashboard | real statistics from the database |

## B. Website tests (browser)
Use a normal window for the customer and a private/incognito window for the admin.

| # | Test | Expected |
|---|---|---|
| 1 | Register a new account | Logged in, redirected home |
| 2 | Register again with the same email | Error "account already exists" |
| 3 | Login with a wrong password | Error "Invalid email or password" |
| 4 | Visit `/cart`, `/orders`, `/profile` while logged out | Redirected to login |
| 5 | Logged in as customer, type `/admin/dashboard` in the address bar | Redirected to home |
| 6 | Browse Products: search, category filter, sort, pagination | Results change correctly |
| 7 | Add to cart, change quantity, try to exceed stock | Server message shown; quantity capped |
| 8 | Add / remove wishlist items, refresh the page | Wishlist persists |
| 9 | Refresh the browser while the cart has items | Cart still there (stored in database) |
| 10 | Profile → add address with a 5-digit postal code | Validation error |
| 11 | Profile → add, edit, set default, delete addresses | All work; default moves correctly |
| 12 | Checkout → choose "Simulate a failed payment" → Pay | Red error, **no order created**, cart unchanged |
| 13 | Checkout → "Simulate a successful payment" → Pay | Order confirmation page with order number |
| 14 | After the order: cart badge | Back to 0 |
| 15 | Checkout with cash on delivery | Order placed, payment "pending" |
| 16 | My Orders → open an order | Details, address, totals, tracking timeline |
| 17 | Customer cancels a "placed" order | Becomes "cancelled"; product stock goes back up (check in admin) |
| 18 | Admin login → Orders → change status step by step | Only valid next statuses are offered |
| 19 | Customer refreshes the order page | Timeline shows the new status |
| 20 | Admin → Dashboard | Sales, orders, customers, charts match what you did |
| 21 | Admin → Inventory: add / edit / delete a product, refresh | Changes persist |
| 22 | Admin → Categories: add, rename, delete one that has products | Delete refused with a message |
| 23 | Open a non-existent URL such as `/abc` | 404 page |
| 24 | Resize the browser / use phone view | Menu becomes ☰, pages stay usable |
| 25 | Two browsers, last item in stock: both add it, both pay | One order succeeds, the other gets "just went out of stock" |
| 26 | Stop the backend, reload a page | A clear "cannot reach the server" message |

## C. Persistence and security checks
* Create data, restart the backend (`Ctrl+C`, `npm run dev`), reload the site: users, products, carts, orders are still there (MongoDB Atlas → Browse Collections shows them).
* In Atlas, open a user document: `password` is a long `$2a$…` hash, never plain text.
* Browser DevTools → Network on the checkout request: the request body contains only `addressId`, `paymentMethod`, `simulatePayment` – no prices and no card data.
* In Postman, `GET /admin/orders` with the customer token → **403**; this proves permissions are enforced on the backend, not just hidden in the UI.
