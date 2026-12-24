# Thikana — Hostel Booking Management Backend

REST API for **Thikana**, a full-stack student hostel discovery, room/seat booking, Stripe payment, and automated PDF invoice management system built with **Node.js, Express 5, TypeScript, Prisma 7, and PostgreSQL**.

## Live Links & Repositories

| Resource | URL |
| --- | --- |
| **Live Backend API** | https://hostel-booking-backend-7jme.onrender.com |
| **API Base URL** | https://hostel-booking-backend-7jme.onrender.com/api/v1 |
| **Swagger API Docs** | https://hostel-booking-backend-7jme.onrender.com/api/v1/docs |
| **OpenAPI Spec JSON** | https://hostel-booking-backend-7jme.onrender.com/api/v1/docs.json |
| **Live Frontend App** | https://hostel-booking-frontend-weld.vercel.app |
| **Backend GitHub Repo** | https://github.com/Rokon-Khan/hostel-booking-backend.git |
| **Frontend GitHub Repo** | https://github.com/Rokon-Khan/hostel-booking-frontend.git |

---

## Core Features

- **Authentication & Security**
  - Student registration with mandatory **Gender (`MALE` / `FEMALE`)** selection and email OTP verification (always assigns `STUDENT` role; only `ADMIN` can promote to `MANAGER` or `ADMIN`).
  - JWT `accessToken` + `refreshToken` stored in `httpOnly` cookies (and supported via `Authorization: Bearer <token>`).
  - Forgot password / reset password / resend OTP flow with cooldown gating and OTP attempt logging.
  - Password hashing with `bcryptjs`, security headers via `helmet`, CORS protection, and tiered rate limiting (`express-rate-limit`).
- **Role-Based Access Control (RBAC)**
  - Three roles: `STUDENT`, `MANAGER`, and `ADMIN`.
  - Every authenticated request re-verifies the user's live `role` and `status` from PostgreSQL (`BLOCKED`, `INACTIVE`, and `DELETED` users are rejected immediately).
  - `ADMIN` has full platform access across all management endpoints.
- **Hostel, Room & Seat Management**
  - Publish/draft hostels, manage rooms (AC/fan, floor, monthly rent stored in poisha), and activate/deactivate individual seats.
  - Public search, multi-facet filtering (`city`, `gender`, `minRent`, `maxRent`, `isAc`), sorting (`newest`, `rent_asc`, `rent_desc`, `rating`), and pagination (`limit` capped at 50).
  - Soft deletes with `409 Conflict` protection when active bookings exist.
- **Smart Booking Workflow & Business Rules**
  - Validates published hostel, active seat, past-date prevention, and strict **gender matching** (male students cannot book girls hostels; female students cannot book boys hostels).
  - **Same-hostel duplicate guard:** students cannot book another seat in the *same* hostel while they have a `PENDING`, `APPROVED`, or unexpired `PAID` booking there (UTC stay end-date check). Students **can** book seats in *other* hostels.
  - Server-side rent snapshot and `totalAmount` calculation.
  - Manager approval sets a **48-hour payment deadline** (`paymentDueAt`); BullMQ scheduler automatically expires overdue `APPROVED` bookings every 15 minutes and cancels open Stripe Checkout sessions.
  - Email notifications for OTP verification, password reset, booking approval, booking rejection, payment invoices, and refunds.
- **Stripe Payments & Automated PDF Invoices**
  - Webhook-first Stripe Checkout integration (`POST /api/v1/webhooks/stripe` using raw body signature verification and `StripeEvent` idempotency).
  - Automatic PDF invoice generation (`pdf-lib`), optional Cloudinary archive, and email delivery with PDF attachment via **BullMQ + ioredis** workers.
  - Admin-only server-to-server Stripe reconciliation (`POST /api/v1/admin/payments/:id/sync`) for missed webhooks, plus full Stripe refund support.
- **Verified Resident Reviews**
  - Students with a `PAID` or `COMPLETED` booking at a hostel can submit reviews (published immediately as `APPROVED`), edit, or delete their own reviews. Admin can moderate/delete any review.
- **Admin, Manager & Student Dashboards**
  - Full search, status/role/action filtering, date-range filtering (`dateFrom`, `dateTo`), and pagination across users, hostels, bookings, payments, and audit logs.
  - Immutable audit logging for sensitive actions (role changes, blocking/unblocking, refunds, cancellations, hostel publish/delete, payment syncs).
- **Cloud Media Uploads**
  - Cloudinary integration (`multer` + Cloudinary SDK) for user profile photos (all roles), hostel cover images, banners, and archived invoice PDFs.
- **Observability & Documentation**
  - Structured logging with **Pino + pino-pretty** (`httpLogger` with secret redaction for tokens, cookies, passwords, and OTPs).
  - Interactive OpenAPI 3 / Swagger UI at `/api/v1/docs`.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Runtime & Language** | Node.js (v20+), TypeScript 5.9 |
| **Web Framework** | Express 5.2 |
| **ORM & Database** | Prisma ORM 7 (`@prisma/adapter-pg`), PostgreSQL (Neon compatible) |
| **Validation** | Zod 4 |
| **Authentication** | JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `cookie-parser` |
| **Payments** | Stripe Node SDK v23 (Checkout Sessions, Webhooks, Refunds) |
| **Queues & Cache** | BullMQ 6, `ioredis` 6 (Redis / Redis Cloud) |
| **Email & PDF** | Nodemailer 7 (SMTP), `pdf-lib` |
| **Media Storage** | Cloudinary 2, Multer 2 |
| **Security & Rate Limiting** | Helmet 8, CORS, `express-rate-limit` 8 |
| **Logging & Docs** | Pino 10, `pino-http`, `pino-pretty`, Swagger (`swagger-jsdoc`, `swagger-ui-express`) |
| **Tooling** | `pnpm`, `tsx`, ESLint 10 |

---

## Payment Method

- **Stripe Checkout (Test/Live Card & configured Stripe methods)**
  - Currency: **`bdt`** (stored in smallest unit — **poisha**, e.g. `৳3,500` = `350000` poisha).
  - Checkout flow:
    1. Student calls `POST /api/v1/payments/checkout-session` with `{ bookingId }`.
    2. Server verifies ownership, `APPROVED` status, and non-overdue payment window, then creates (or reuses) a Stripe Checkout session with `expires_at` bounded by the booking due date (30 min – 24 hrs ahead).
    3. Payment record is saved as `PENDING` and the student is redirected to Stripe Checkout.
    4. Stripe calls `POST /api/v1/webhooks/stripe` (`checkout.session.completed`, `checkout.session.expired`, `payment_intent.payment_failed`, `charge.refunded`).
    5. On `checkout.session.completed`, the server atomically marks the payment `SUCCEEDED`, booking `PAID`, creates an `Invoice`, and queues a BullMQ job to generate the PDF and email it automatically.
    6. `/api/v1/payments/session/:sessionId` is read-only for the frontend success page. Admins can use `POST /api/v1/admin/payments/:id/sync` as a fallback if a webhook was missed.

---

## Rate Limiting

All `/api/v1/*` routes are protected by tiered rate limiters (returning `429 Too Many Requests` with standard `RateLimit` headers):

| Limiter | Scope | Default Window | Prod Limit | Dev Limit |
| --- | --- | --- | --- | --- |
| `globalApiLimiter` | All `/api/v1/*` (skips Stripe webhook & docs) | 15 min | 300 req/IP | 1000 req/IP |
| `mutationLimiter` | `POST`/`PATCH`/`PUT`/`DELETE` outside `/auth/*` & webhook | 15 min | 100 req/IP | 300 req/IP |
| `authLimiter` | `/auth/login`, `/register`, `/registration`, `/verify-email`, `/refresh-token` | 15 min | 25 req/IP | 60 req/IP |
| `otpLimiter` | `/auth/forgot-password`, `/reset-password`, `/resend-otp` | 15 min | 10 req/IP | 30 req/IP |

---

## API Endpoints

Base path: `/api/v1`

### Health & Public Stats

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/` (root) | Public | Health check & uptime |
| `GET` | `/public/stats` | Public | Landing page aggregate statistics |
| `GET` | `/docs` | Public | Swagger UI interactive docs |
| `GET` | `/docs.json` | Public | Raw OpenAPI JSON spec |

### Auth (`/auth`)

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/auth/registration` | Public | Register a student account (requires `gender`: `MALE` or `FEMALE`) |
| `POST` | `/auth/register` | Public | Alias for `/auth/registration` |
| `POST` | `/auth/verify-email` | Public | Verify account email with 6-digit OTP |
| `POST` | `/auth/login` | Public | Sign in, set `httpOnly` JWT cookies & return tokens |
| `POST` | `/auth/refresh-token` | Public | Issue a new access token from refresh token cookie/body |
| `POST` | `/auth/logout` | Public | Clear auth cookies |
| `GET` | `/auth/me` | Student, Manager, Admin | Current authenticated user profile & role |
| `POST` | `/auth/change-password` | Student, Manager, Admin | Change current user's password |
| `POST` | `/auth/forgot-password` | Public | Send password reset OTP to email |
| `POST` | `/auth/reset-password` | Public | Reset password using 6-digit OTP |
| `POST` | `/auth/resend-otp` | Public | Resend email verification or password reset OTP |

### Users (`/users` & alias `/user`)

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/users/me` | Student, Manager, Admin | Get own profile |
| `PATCH` | `/users/me` | Student, Manager, Admin | Update own profile details & Cloudinary `profilePhoto` |
| `PATCH` | `/users/update-my-profile` | Student, Manager, Admin | Backwards-compatible alias for `PATCH /users/me` |
| `PATCH` | `/users/me/password` | Student, Manager, Admin | Change own password |
| `GET` | `/users/public-profile/:id` | Public | View public profile info |
| `GET` | `/users` | Admin | List users (legacy endpoint) |
| `GET` | `/users/users` | Admin | List all users |
| `GET` | `/users/:id` | Admin | Get user by ID |
| `PATCH` | `/users/:id/status` | Admin | Update user account status |

### Hostels, Rooms & Seats (`/hostels`, `/rooms`, `/seats`)

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/hostels` | Public | Published hostels with `search`, `city`, `gender`, `minRent`, `maxRent`, `isAc`, `sort`, `page`, `limit` |
| `GET` | `/hostels/:id` | Public (draft visible to owner/Admin) | Hostel details |
| `GET` | `/hostels/:id/rooms` | Public (draft visible to owner/Admin) | Rooms with live seat availability |
| `POST` | `/hostels` | Manager, Admin | Create hostel (supports multipart `image` upload to Cloudinary) |
| `PATCH` | `/hostels/:id` | Manager (own), Admin | Update hostel details, cover photo, or publish status |
| `DELETE` | `/hostels/:id` | Manager (own), Admin | Soft delete (`409` if active bookings exist) |
| `POST` | `/hostels/:id/rooms` | Manager (own), Admin | Add room (with initial seats) |
| `PATCH` | `/rooms/:id` | Manager (own), Admin | Update room details/rent |
| `DELETE` | `/rooms/:id` | Manager (own), Admin | Soft delete room (`409` if active bookings exist) |
| `POST` | `/rooms/:id/seats` | Manager (own), Admin | Add seat to room |
| `PATCH` | `/seats/:id` | Manager (own), Admin | Update seat label or activate/deactivate |
| `DELETE` | `/seats/:id` | Manager (own), Admin | Delete/deactivate seat |

### Bookings (`/bookings`)

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/bookings` | Student | Apply for a seat (`seatId`, `startDate`, `months`, `note`) |
| `GET` | `/bookings/me` | Student, Admin | Own bookings with `search`, `status`, `dateFrom`, `dateTo`, `page`, `limit` |
| `GET` | `/bookings/:id` | Student (own), Manager (own), Admin | Booking details (ownership checked) |
| `PATCH` | `/bookings/:id` | Student (own), Admin | Edit booking while `PENDING` |
| `PATCH` | `/bookings/:id/cancel` | Student (own), Admin | Cancel booking & expire open Stripe session |
| `DELETE` | `/bookings/:id` | Student (own), Admin | Delete `REJECTED` / `CANCELLED` booking with no payment rows |
| `PATCH` | `/bookings/:id/approve` | Manager (own), Admin | Approve `PENDING` → `APPROVED` & set 48-hr due date |
| `PATCH` | `/bookings/:id/reject` | Manager (own), Admin | Reject `PENDING` → `REJECTED` with reason |
| `PATCH` | `/bookings/:id/complete` | Manager (own), Admin | Complete `PAID` → `COMPLETED` |

### Payments & Invoices (`/payments`, `/webhooks`, `/invoices`)

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/payments/checkout-session` | Student (own), Admin | Create or reuse Stripe Checkout Session for an `APPROVED` booking |
| `GET` | `/payments/session/:sessionId` | Student (own), Manager (own), Admin | Read-only status lookup for success page |
| `GET` | `/payments/me` | Student, Admin | Own payment history & summary with search/status/date/pagination |
| `POST` | `/webhooks/stripe` | Stripe Signature | Raw-body webhook confirming/expiring/refunding payments |
| `GET` | `/invoices/me` | Student, Admin | List own invoices |
| `GET` | `/invoices/:id/pdf` | Student (own), Manager (own), Admin | Download PDF invoice |
| `POST` | `/invoices/:id/resend` | Student (own), Admin | Re-queue invoice PDF email job via BullMQ |

### Reviews (`/hostels/:id/reviews`, `/reviews`)

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/hostels/:id/reviews` | Public | List reviews & rating distribution summary |
| `POST` | `/hostels/:id/reviews` | Student (`PAID` / `COMPLETED` booking) | Submit review (defaults to `APPROVED`) |
| `PATCH` | `/reviews/:id` | Student (own), Admin | Update review |
| `DELETE` | `/reviews/:id` | Student (own), Admin | Delete review |

### Admin, Manager & Student Dashboards (`/admin`, `/manager`, `/student`)

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/admin/users` | Admin | Search, filter (`role`, `status`, `dateFrom`, `dateTo`) & paginate users |
| `PATCH` | `/admin/users/:id/role` | Admin | Change user role (`STUDENT`, `MANAGER`, `ADMIN`) |
| `PATCH` | `/admin/users/:id/status` | Admin | Block or unblock user |
| `GET` | `/admin/hostels` | Admin | List all hostels with search, city, gender, status, date & pagination |
| `GET` | `/admin/bookings` | Admin | List all bookings with search, status, date & pagination |
| `GET` | `/admin/payments` | Admin | List all payments & revenue summary with search, status, date & pagination |
| `POST` | `/admin/payments/:id/sync` | Admin | Server-to-server Stripe Checkout reconciliation (fallback for missed webhooks) |
| `POST` | `/admin/payments/:id/refund` | Admin | Issue Stripe refund, mark invoice refunded & cancel booking |
| `GET` | `/admin/audit-logs` | Admin | Filter & paginate audit trail (`search`, `action`, `dateFrom`, `dateTo`) |
| `GET` | `/admin/stats` | Admin | Platform-wide KPIs, monthly revenue & recent activity |
| `GET` | `/manager/hostels` | Manager, Admin | Manager's hostels with search, filter, date & pagination |
| `GET` | `/manager/bookings` | Manager, Admin | Applications for own hostels with search, status, date & pagination |
| `GET` | `/manager/payments` | Manager, Admin | Payments & summary for own hostels with search, status, date & pagination |
| `GET` | `/manager/stats` | Manager, Admin | Seats, pending requests & revenue stats |
| `GET` | `/student/stats` | Student, Admin | Own bookings summary & total paid |

### Media Uploads (`/images`)

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/images/:userId/avatar` | Student, Manager, Admin | Upload profile avatar to Cloudinary |
| `DELETE` | `/images/:userId/avatar` | Student, Manager, Admin | Delete profile avatar from Cloudinary |
| `POST` | `/images/hostels/:hostelId/image` | Manager, Admin | Upload hostel cover photo |
| `POST` | `/images/banners/image` | Admin | Upload banner image |
| `POST` | `/images/blogs/:blogId/image` | Manager, Admin | Upload blog cover image |

### CMS Modules (`/banners`, `/faqs`, `/settings`)

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/banners`, `/banners/:id` | Public | List/view public banners |
| `GET` | `/banners/admin` | Admin | List all banners |
| `POST` / `PATCH` / `DELETE` | `/banners`, `/banners/:id` | Admin | Create, update, delete banners |
| `GET` | `/faqs`, `/faqs/:id` | Public | List/view public FAQs |
| `GET` | `/faqs/admin` | Admin | List all FAQs |
| `POST` / `DELETE` | `/faqs`, `/faqs/:id` | Admin | Create or delete FAQs |
| `GET` | `/settings`, `/logo-url`, `/social-links`, `/contact-info` | Public | Read site settings |
| `POST` / `PATCH` | `/settings` | Admin | Create/update site settings & logos |

---

## Local Installation & Setup

### Prerequisites

- **Node.js** `>= 20`
- **pnpm** (`npm install -g pnpm`)
- **PostgreSQL** database (e.g., [Neon](https://neon.tech))
- **Redis** instance (local or [Redis Cloud](https://redis.io))
- **Cloudinary** account
- **Stripe** account (Test mode keys)
- **SMTP** credentials (e.g., Gmail App Password)

### 1. Clone the Repository

```bash
git clone https://github.com/Rokon-Khan/hostel-booking-backend.git
cd hostel-booking-backend
```

### 2. Install Dependencies

```bash
pnpm install
```

### 3. Configure Environment Variables

Create a `.env` file in the root directory:

```env
NODE_ENV=development
PORT=5000
SALT_ROUND=12
FRONTEND_URL=http://localhost:3000

# PostgreSQL (Prisma)
DATABASE_URL=postgresql://USER:PASSWORD@HOST/DB?sslmode=require

# JWT
JWT_ACCESS_SECRET=your_access_secret
EXPIRES_IN=15m
JWT_REFRESH_SECRET=your_refresh_secret
REFRESH_TOKEN_EXPIRES_IN=7d
RESET_PASS_TOKEN=your_reset_secret
RESET_PASS_TOKEN_EXPIRES_IN=10m
RESET_PASS_LINK=http://localhost:3000/reset-password

# Email (SMTP / Nodemailer)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
EMAIL_FROM=your_email@gmail.com

# Cloudinary
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Redis (BullMQ + OTP storage)
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
REDIS_USERNAME=
REDIS_PASSWORD=
REDIS_TLS=false
REDIS_KEY_PREFIX=thikana

# Stripe
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Optional: Rate limiting & logging
RATE_LIMIT_MAX=300
RATE_LIMIT_MUTATION_MAX=100
LOG_LEVEL=info
LOG_PRETTY=false
```

### 4. Push Schema, Generate Client & Seed Database

```bash
pnpm prisma generate
pnpm push
pnpm seed
```

### 5. Run the Development Server

```bash
pnpm dev
```

The API starts at `http://localhost:5000` (Swagger UI at `http://localhost:5000/api/v1/docs`).

### 6. Automatic Stripe Webhooks (Local Development)

Install [Stripe CLI](https://docs.stripe.com/stripe-cli) and forward events to your local backend:

```bash
stripe listen --forward-to http://localhost:5000/api/v1/webhooks/stripe
```

Copy the printed `whsec_...` value into `STRIPE_WEBHOOK_SECRET` in `.env` and restart `pnpm dev`.

---

## Build & Production Scripts

| Script | Purpose |
| --- | --- |
| `pnpm dev` | Run dev server with `tsx watch` |
| `pnpm build` | Compile TypeScript (`tsc`) |
| `pnpm start` | Start compiled server (`node dist/src/server.js`) |
| `pnpm push` | Push Prisma schema to PostgreSQL (`prisma db push`) |
| `pnpm prisma:generate` | Regenerate Prisma client |
| `pnpm seed` | Seed sample hostels, rooms, seats, users, bookings & reviews |
| `pnpm studio` | Open Prisma Studio |
| `pnpm lint` | Run ESLint across `src/` |
