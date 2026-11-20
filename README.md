# KOREX - Full-Stack E-Commerce Platform

A complete online shop with a customer storefront, an admin panel and a REST API. Customers can browse, search and filter products, pay with Razorpay or cash on delivery, and track their orders. The shop owner manages products, orders, payments, coupons and customers from the admin panel.

Built as a solo project during my development internship at Karon IT, Surat (22 July - 22 September 2026).

**Stack:** React, Node.js, Express, MySQL, Sequelize, Tailwind CSS, Razorpay

## Features

**Customer storefront**

- Register, log in, change password, deactivate account
- Product list with search, category and brand filters, price range and sorting
- Product page with images, ratings and reviews (one review per customer, masked names)
- Wishlist, cart (free shipping above 999 rupees) and coupon codes
- Checkout with saved addresses, Razorpay online payment or cash on delivery
- My Orders, order tracking by order number, and a My Account page with payment history
- Dark and light theme, responsive layout, Indian price format

**Admin panel**

- Dashboard with revenue and order charts, low-stock alerts and recent orders
- Products, categories, subcategories, brands (image upload with type and size checks)
- Orders with status rules, payments, users, reviews and customer messages
- Coupons with discount type, minimum amount, expiry date, total-use limit and per-customer limit
- Notifications, admin profile and password change

## Tech stack

| Part                            | Technology                                                                 |
| ------------------------------- | -------------------------------------------------------------------------- |
| Frontend (storefront and admin) | React 19, React Router, Vite, Tailwind CSS, Axios, Recharts (admin charts) |
| Backend                         | Node.js, Express                                                           |
| Database                        | MySQL with Sequelize (15 tables)                                           |
| Authentication                  | JWT in HttpOnly cookies, bcrypt password hashing                           |
| Payments                        | Razorpay (online) and cash on delivery                                     |
| Images                          | Cloudinary                                                                 |
| Email                           | Resend                                                                     |
| Security                        | Helmet, CORS allowlist, rate limiting, input validation                    |

## How it works

```mermaid
flowchart LR
  U[Customer storefront<br/>React] -->|REST + cookies| API
  A[Admin panel<br/>React] -->|REST + cookies| API
  API[Express API<br/>business rules] --> DB[(MySQL)]
  API --> RZP[Razorpay]
  API --> CLD[Cloudinary]
  API --> EM[Resend email]
```

The browser never decides prices, stock or permissions. The API calculates totals from the database, checks the login on every protected route, and applies all business rules.

## Key engineering decisions

- **Prices are calculated on the server.** The browser sends only product ids and quantities, so a customer cannot change what they pay.
- **Orders are created inside a database transaction.** The order, order items, payment and stock change are saved together or not at all.
- **Stock cannot go below zero.** Stock is reduced with one conditional update (`WHERE stock_quantity >= qty`). If two customers buy the last item at the same moment, only one succeeds.
- **Coupon limits are safe under concurrent orders.** Each order records its coupon. The coupon row is locked inside the order transaction and the usage is counted again with a locking read, so simultaneous orders cannot exceed a limit. Cancelled orders give their use back.
- **Razorpay payments are verified on the server** by checking the payment signature before an order is created. If saving the order fails after a verified payment, the code tries to refund automatically.
- **Login tokens are HttpOnly cookies.** JavaScript in the browser cannot read them. Admin and customer logins use separate rate limiters.
- **Linux-safe imports.** `check-case.mjs` checks that every import matches the real file name, because Windows ignores letter case and Linux does not.

## Project structure

```
E-commerce/
  backend/            Express API
    config/           database and Cloudinary setup
    controllers/      business logic
    middleware/       authentication, uploads, error handling
    models/           Sequelize models (15 tables)
    routes/           API routes
    services/         email service
    utils/            validation and upload helpers
    server.js
  frontend-user/      Customer storefront (React + Vite)
  frontend-admin/     Admin panel (React + Vite)
  check-case.mjs      checks import file-name case
```

## Getting started

### Requirements

- Node.js 20.19 or newer
- MySQL 8 (or MariaDB)
- Accounts (free test mode is enough) for Razorpay, Cloudinary and Resend

### 1. Clone and install

```bash
git clone https://github.com/parthvasava08/E-commerce.git
cd E-commerce

cd backend && npm install
cd ../frontend-user && npm install
cd ../frontend-admin && npm install
```

### 2. Create the database

```sql
CREATE DATABASE korex CHARACTER SET utf8mb4;
```

The tables are created automatically the first time the backend starts (Sequelize `sync`).

### 3. Environment variables

Copy each example file and fill in your own values. The real `.env` files are in `.gitignore`. Never commit them.

```bash
cp backend/.env.example backend/.env
cp frontend-user/.env.example frontend-user/.env
cp frontend-admin/.env.example frontend-admin/.env
```

**backend/.env**

| Variable                                                               | Description                                                    |
| ---------------------------------------------------------------------- | -------------------------------------------------------------- |
| `PORT`                                                                 | API port (default 5000)                                        |
| `NODE_ENV`                                                             | `development` or `production` (production uses secure cookies) |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`              | MySQL connection                                               |
| `DB_SSL`                                                               | `true` only if your database host requires SSL                 |
| `JWT_SECRET`                                                           | Long random secret used to sign login tokens                   |
| `FRONTEND_URL`                                                         | Admin panel URL, allowed by CORS                               |
| `FRONTEND_USER_URL`                                                    | Storefront URL, allowed by CORS and used in emails             |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`                               | Razorpay keys (use test keys)                                  |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Image storage                                                  |
| `RESEND_API_KEY`, `FROM_EMAIL`                                         | Email sending                                                  |

**frontend-user/.env** and **frontend-admin/.env**

| Variable       | Description                                         |
| -------------- | --------------------------------------------------- |
| `VITE_API_URL` | URL of the API, for example `http://localhost:5000` |

### 4. Start the three apps

Use three terminals.

```bash
# API (creates the tables on first start)
cd backend
node server.js

# Admin panel  -> http://localhost:5173
cd frontend-admin
npm run dev

# Storefront   -> http://localhost:5174
cd frontend-user
npm run dev
```

If you start the storefront first, Vite gives it port 5173 and the admin panel 5174. In that case swap `FRONTEND_URL` and `FRONTEND_USER_URL` in `backend/.env`.

### 5. Create the first admin

There is no public admin registration. Create the first admin directly in the database.

1. Generate a bcrypt hash of your password (run inside the `backend` folder):

```bash
node -e "console.log(require('bcrypt').hashSync('ChangeThisPassword1', 10))"
```

2. Insert the admin:

```sql
INSERT INTO tbl_admin (admin_name, email, contact, password)
VALUES ('Admin', 'admin@example.com', '9999999999', 'PASTE_THE_HASH_HERE');
```

3. Log in to the admin panel with that email and password, then add categories, brands and products.

### Existing database from an older version

If your database was created before the coupon usage limits were added, run this once (a fresh database already has these columns):

```sql
ALTER TABLE tbl_coupons
  ADD COLUMN max_uses INT NULL,
  ADD COLUMN per_user_limit INT NOT NULL DEFAULT 1;

ALTER TABLE tbl_orders
  ADD COLUMN coupon_id INT NULL,
  ADD COLUMN coupon_code VARCHAR(50) NULL,
  ADD INDEX idx_orders_coupon (coupon_id);
```

## API overview

| Prefix                                                                                                       | Purpose                                              | Access                |
| ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------- | --------------------- |
| `/api/users`                                                                                                 | register, login, profile, deactivate                 | public / customer     |
| `/api/products`, `/api/categories`, `/api/brands`                                                            | catalogue                                            | public (write: admin) |
| `/api/cart`, `/api/wishlist`                                                                                 | cart and wishlist                                    | customer              |
| `/api/checkout`                                                                                              | totals, cash on delivery, Razorpay create and verify | customer              |
| `/api/my-orders`                                                                                             | customer's own orders and payments                   | customer              |
| `/api/track`                                                                                                 | track an order by number                             | public                |
| `/api/reviews`, `/api/contact`                                                                               | reviews and contact messages                         | customer / public     |
| `/api/admin`                                                                                                 | admin login, profile, password                       | admin                 |
| `/api/orders`, `/api/payments`, `/api/coupons`, `/api/subcategories`, `/api/dashboard`, `/api/notifications` | management                                           | admin only            |

## Security

- Passwords hashed with bcrypt, never stored as plain text
- JWT in HttpOnly cookies, CORS allowlist with credentials
- Every admin route requires a valid admin login
- Rate limiting on login, register, reviews, contact and the general API (admin and customer logins are separate)
- Server-side price calculation, input validation, image type and 5 MB size checks
- Helmet security headers, no secrets in the code or the Git history
- Account deactivation needs the password and is blocked while orders are in progress

## Testing

The main flows (authentication, cart, checkout, order status, reviews, coupons) were tested by hand against a real database, including concurrent orders for the coupon limit. Automated tests are planned.

## Known limitations and next steps

- No Razorpay webhook yet: a customer who pays and closes the browser before verification gets no order
- No refund tracking in the admin panel
- No "forgot password" for customers or admins
- Orders, Payments and Users lists still load all rows (server-side paging is planned)
- No cost price, so no profit report
- Not deployed yet. For deployment (for example Render and Vercel), the apps need one parent domain (such as `app.example.com` and `api.example.com`), or Safari and Chrome can block the login cookies
- Add automated tests for the order and coupon flows

## Author

**Parth Vasava** - MERN stack developer, Surat, India

- LinkedIn: https://www.linkedin.com/in/parth-vasava
- GitHub: https://github.com/parthvasava08
- Other project: [MediCare](https://github.com/parthvasava08/MediCare), a hospital appointment booking platform
