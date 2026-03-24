# 🏦 Fintech Training Invoice Management System

A production-ready **NestJS** backend for managing freelance training invoices with full **JWT role-based security**, **MySQL**, and **Indian tax compliance** (GST + TDS u/s 194J).

---

## 📋 Table of Contents
- [Architecture Overview](#architecture-overview)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Roles & Permissions](#roles--permissions)
- [Invoice Workflow](#invoice-workflow)
- [Indian Tax System](#indian-tax-system)
- [Setup & Installation](#setup--installation)
- [API Reference](#api-reference)
- [Environment Variables](#environment-variables)
- [Predefined Accounts](#predefined-accounts)

---

## 🏗️ Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    CLIENT (Postman / Frontend)               │
└─────────────────────────┬───────────────────────────────────┘
                          │ HTTP
┌─────────────────────────▼───────────────────────────────────┐
│                      NestJS API (Port 3000)                  │
│                                                              │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌────────────┐  │
│  │   Auth   │  │ Invoices │  │  Users   │  │  Notifs    │  │
│  │ Module   │  │  Module  │  │  Module  │  │  Module    │  │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └─────┬──────┘  │
│       │              │              │               │         │
│  ┌────▼──────────────▼──────────────▼───────────────▼──────┐ │
│  │         Global: JwtAuthGuard + RolesGuard               │ │
│  │         Global: ValidationPipe + ExceptionFilter        │ │
│  │         Global: TransformInterceptor                    │ │
│  └─────────────────────────┬────────────────────────────────┘ │
└────────────────────────────┼────────────────────────────────┘
                             │
┌────────────────────────────▼────────────────────────────────┐
│                    MySQL Database                            │
│   users | invoices | notifications                          │
└─────────────────────────────────────────────────────────────┘
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | NestJS 10 |
| Language | TypeScript 5 |
| Database | MySQL 8 |
| ORM | TypeORM 0.3 |
| Auth | JWT (Passport.js) |
| Validation | class-validator + class-transformer |
| Email | Nodemailer |
| Rate Limiting | @nestjs/throttler |
| API Docs | Swagger (OpenAPI 3) |
| Password | bcryptjs (12 rounds) |

---

## 📁 Project Structure

```
fintech-dashboard/
├── src/
│   ├── main.ts                          # Bootstrap + Swagger
│   ├── app.module.ts                    # Root module
│   │
│   ├── auth/
│   │   ├── dto/auth.dto.ts              # Register, Login, ForgotPassword, ResetPassword DTOs
│   │   ├── strategies/
│   │   │   ├── jwt.strategy.ts          # JWT validation strategy
│   │   │   └── local.strategy.ts        # Local (email/password) strategy
│   │   ├── auth.controller.ts           # Auth routes
│   │   ├── auth.service.ts              # Business logic
│   │   └── auth.module.ts
│   │
│   ├── users/
│   │   ├── user.entity.ts               # Full trainer profile + tax fields
│   │   ├── users.controller.ts
│   │   ├── users.service.ts
│   │   └── users.module.ts
│   │
│   ├── invoices/
│   │   ├── dto/invoice.dto.ts           # Create, Acknowledge, Approve, Reject, Payment DTOs
│   │   ├── invoice.entity.ts            # Full invoice with Indian tax breakdown
│   │   ├── invoices.controller.ts       # All workflow endpoints
│   │   ├── invoices.service.ts          # Tax calc + workflow logic
│   │   └── invoices.module.ts
│   │
│   ├── notifications/
│   │   ├── notification.entity.ts
│   │   ├── notifications.controller.ts
│   │   ├── notifications.service.ts
│   │   ├── mail.service.ts              # HTML email templates
│   │   └── notifications.module.ts
│   │
│   ├── common/
│   │   ├── decorators/
│   │   │   ├── roles.decorator.ts       # @Roles(Role.ADMIN)
│   │   │   ├── current-user.decorator.ts # @CurrentUser()
│   │   │   └── public.decorator.ts      # @Public()
│   │   ├── guards/
│   │   │   ├── jwt-auth.guard.ts        # JWT validation guard
│   │   │   └── roles.guard.ts           # Role-based access guard
│   │   ├── filters/
│   │   │   └── http-exception.filter.ts # Global error handler
│   │   ├── interceptors/
│   │   │   └── transform.interceptor.ts # Standardize all responses
│   │   └── enums/
│   │       └── index.ts                 # Role, InvoiceStatus, TaxType, etc.
│   │
│   ├── config/
│   │   ├── app.config.ts
│   │   └── database.config.ts
│   │
│   └── database/
│       └── seeds/
│           └── seed.ts                  # Seeds Admin, Accountant, Manager
│
├── .env.example
├── nest-cli.json
├── package.json
├── tsconfig.json
└── README.md
```

---

## 👥 Roles & Permissions

| Action | TRAINER | ACCOUNTANT | MANAGER | ADMIN |
|--------|---------|------------|---------|-------|
| Self-register | ✅ | ❌ | ❌ | ❌ |
| Create invoice | ✅ | ❌ | ❌ | ❌ |
| Submit invoice | ✅ | ❌ | ❌ | ❌ |
| Acknowledge invoice | ❌ | ✅ | ❌ | ❌ |
| Request revision | ❌ | ✅ | ❌ | ❌ |
| Send missing-details note | ❌ | ✅ | ❌ | ❌ |
| Approve invoice | ❌ | ❌ | ✅ | ❌ |
| Reject invoice | ❌ | ✅ | ✅ | ❌ |
| Process payment | ❌ | ✅ | ❌ | ❌ |
| View own invoices | ✅ | ❌ | ❌ | ❌ |
| View all invoices | ❌ | ✅ | ✅ | ✅ |
| Manage users | ❌ | ❌ | ❌ | ✅ |
| Create managers | ❌ | ❌ | ❌ | ✅ |

---

## 🔄 Invoice Workflow

```
TRAINER
  │
  ├─ POST /invoices          → Creates DRAFT
  │
  └─ PATCH /invoices/:id/submit
             │
             ▼
           SUBMITTED ──── Email sent to all Accountants
             │
ACCOUNTANT   │
  │          ├─ PATCH /invoices/:id/request-revision
  │          │         → REVISION_REQUIRED (trainer notified, can resubmit)
  │          │
  │          ├─ POST /invoices/:id/missing-details
  │          │         → Note sent to trainer (status unchanged)
  │          │
  │          └─ PATCH /invoices/:id/acknowledge
  │                    │
  │                    ▼
  │                 ACKNOWLEDGED ──── Email sent to all Managers + Trainer
  │
MANAGER      │
  │          ├─ PATCH /invoices/:id/reject
  │          │         → REJECTED (trainer notified)
  │          │
  │          └─ PATCH /invoices/:id/approve
  │                    │
  │                    ▼
  │                 APPROVED ──── Email to Trainer + Accountants (process payment)
  │
ACCOUNTANT   │
             └─ PATCH /invoices/:id/process-payment
                       │
                       ▼
                     PAID ──── Email to Trainer with UTR + TDS info
```

---

## 🇮🇳 Indian Tax System

### GST on Training Services
| Supply Type | CGST | SGST | IGST |
|-------------|------|------|------|
| Intra-state | 9% | 9% | — |
| Inter-state | — | — | 18% |

> Training services fall under SAC code **999293** (Technical & Vocational Training)

### TDS (Tax Deducted at Source)
- **Section 194J** — Professional / Technical Services
- **Rate**: 10% on the base amount
- **Threshold**: ₹30,000 per year per payer
- **Form**: Form 16A issued quarterly

### Net Payable Formula
```
Base Amount    = Rate/hr × Total Hours
GST Amount     = Base × 18% (intra: CGST 9% + SGST 9%)
Invoice Total  = Base + GST
TDS Amount     = Base × 10% (u/s 194J)
Net Payable    = Invoice Total − TDS
```

### Trainer Mandatory Fields (Registration)
- **PAN** — Mandatory for all freelancers
- **Aadhaar** — Optional
- **GSTIN** — Required only if annual turnover > ₹20 Lakhs
- **Bank Account** — NEFT/IMPS/RTGS/UPI details
- **IFSC Code** — 11-character bank branch code

---

## 🚀 Setup & Installation

### Prerequisites
- Node.js >= 18
- MySQL 8.0+
- npm or yarn

### Step 1: Clone & Install
```bash
git clone <repo-url>
cd fintech-dashboard
npm install
```

### Step 2: Configure Environment
```bash
cp .env.example .env
# Edit .env with your MySQL credentials and SMTP settings
```

### Step 3: Create MySQL Database
```sql
CREATE DATABASE fintech_dashboard CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### Step 4: Run the App (auto-syncs schema in dev)
```bash
npm run start:dev
```

### Step 5: Seed Predefined Accounts
```bash
npm run seed
```

### Step 6: Open Swagger UI
```
http://localhost:3000/api/docs
```

---

## 📡 API Reference

### Base URL
```
http://localhost:3000/api/v1
```

### Authentication
All protected routes require:
```
Authorization: Bearer <access_token>
```

---

### 🔐 Auth Endpoints

#### POST `/auth/register`
Register a new **Trainer** account.

**Body:**
```json
{
  "fullName": "Ramesh Kumar",
  "email": "ramesh@example.com",
  "phone": "9876543210",
  "password": "Trainer@123",
  "panNumber": "ABCDE1234F",
  "aadhaarNumber": "123456789012",
  "gstin": null,
  "isGstRegistered": false,
  "addressLine1": "123, MG Road",
  "city": "Hyderabad",
  "state": "Telangana",
  "pincode": "500001",
  "bankAccountNumber": "1234567890123",
  "bankName": "State Bank of India",
  "bankBranch": "Hitech City",
  "ifscCode": "SBIN0001234",
  "accountHolderName": "Ramesh Kumar",
  "preferredPaymentMode": "NEFT",
  "tdsApplicable": true
}
```

---

#### POST `/auth/login`
Login for all roles.

**Body:**
```json
{
  "email": "ramesh@example.com",
  "password": "Trainer@123"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIs...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIs...",
    "tokenType": "Bearer",
    "expiresIn": "7d",
    "user": { "id": "...", "role": "trainer", ... }
  }
}
```

---

#### POST `/auth/forgot-password`
```json
{ "email": "ramesh@example.com" }
```

#### POST `/auth/reset-password`
```json
{
  "token": "<token-from-email>",
  "newPassword": "NewTrainer@456"
}
```

#### POST `/auth/refresh-token`
```json
{ "refreshToken": "<refresh_token>" }
```

#### PATCH `/auth/change-password` *(Auth required)*
```json
{
  "currentPassword": "Trainer@123",
  "newPassword": "NewTrainer@456"
}
```

---

### 📄 Invoice Endpoints

#### POST `/invoices` *(TRAINER)*
Create a draft invoice. Tax is auto-calculated.

```json
{
  "clientName": "TechCorp India Pvt Ltd",
  "clientGstin": "27AABCT1332L1ZT",
  "clientAddress": "BKC, Mumbai - 400051",
  "serviceType": "online_training",
  "trainingTopic": "Advanced Python & ML",
  "serviceDescription": "10-session Python & Machine Learning training for 15 developers",
  "trainingStartDate": "2024-01-15",
  "trainingEndDate": "2024-01-30",
  "numberOfSessions": 10,
  "hoursPerSession": 3,
  "ratePerHour": 5000,
  "invoiceDate": "2024-01-31",
  "dueDate": "2024-02-15",
  "taxType": "GST",
  "isInterState": false,
  "applyTds": true
}
```

**Auto-calculated Response:**
```json
{
  "invoiceNumber": "INV-2024-25-0001",
  "baseAmount": 150000,
  "cgstAmount": 13500,
  "sgstAmount": 13500,
  "totalGstAmount": 27000,
  "invoiceTotal": 177000,
  "tdsAmount": 15000,
  "netPayable": 162000,
  "status": "draft"
}
```

#### PATCH `/invoices/:id/submit` *(TRAINER)*
Submit invoice to accountant.

#### PATCH `/invoices/:id/acknowledge` *(ACCOUNTANT)*
```json
{ "accountantNotes": "Invoice received. Bank details verified." }
```

#### PATCH `/invoices/:id/request-revision` *(ACCOUNTANT)*
```json
{ "revisionNotes": "PAN number is missing from invoice." }
```

#### POST `/invoices/:id/missing-details` *(ACCOUNTANT)*
```json
{ "notes": "Please provide training attendance sheet." }
```

#### PATCH `/invoices/:id/approve` *(MANAGER)*
```json
{ "managerNotes": "Approved per training contract dated 2024-01-01." }
```

#### PATCH `/invoices/:id/reject` *(ACCOUNTANT / MANAGER)*
```json
{ "reason": "Amount exceeds approved training budget." }
```

#### PATCH `/invoices/:id/process-payment` *(ACCOUNTANT)*
```json
{
  "paymentReference": "SBIN24011512345678",
  "paymentDate": "2024-01-20",
  "accountantNotes": "Paid via NEFT"
}
```

#### GET `/invoices?status=submitted&page=1&limit=20`
List invoices (auto-filtered by role).

#### GET `/invoices/dashboard`
Stats by status + total paid amount.

---

### 👤 User Endpoints

#### PATCH `/users/profile` *(Any role — update own profile)*
#### GET `/users/trainers` *(ADMIN / ACCOUNTANT / MANAGER)*
#### GET `/users` *(ADMIN only)*
#### PATCH `/users/:id/toggle-status` *(ADMIN only)*
#### POST `/users/create-manager` *(ADMIN only)*

---

### 🔔 Notification Endpoints

#### GET `/notifications?page=1&limit=20`
#### PATCH `/notifications/:id/read`
#### PATCH `/notifications/mark-all-read`

---

## ⚙️ Environment Variables

```env
# App
APP_PORT=3000
APP_ENV=development
APP_URL=http://localhost:3000

# Database
DB_HOST=localhost
DB_PORT=3306
DB_USERNAME=root
DB_PASSWORD=your_password
DB_NAME=fintech_dashboard

# JWT (change in production!)
JWT_SECRET=your_super_secret_256bit_key
JWT_EXPIRES_IN=7d
JWT_REFRESH_SECRET=your_refresh_secret
JWT_REFRESH_EXPIRES_IN=30d

# Email (Gmail example)
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USER=your@gmail.com
MAIL_PASS=your_app_password
MAIL_FROM=noreply@yourcompany.com

# Predefined accounts
ADMIN_EMAIL=admin@fintechdashboard.com
ADMIN_PASSWORD=Admin@123456
ADMIN_NAME=System Admin
ACCOUNTANT_EMAIL=accountant@fintechdashboard.com
ACCOUNTANT_PASSWORD=Account@123456
ACCOUNTANT_NAME=Chief Accountant

# Rate limiting
THROTTLE_TTL=60
THROTTLE_LIMIT=10
```

---

## 🔑 Predefined Accounts

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@fintechdashboard.com | Admin@123456 |
| Accountant | accountant@fintechdashboard.com | Account@123456 |
| Manager | manager@fintechdashboard.com | Manager@123456 |

> ⚠️ Change all passwords before deploying to production!

---

## 🛡️ Security Features

- **JWT** access tokens (7d) + refresh tokens (30d)
- **bcryptjs** password hashing (12 salt rounds)
- **Rate limiting** — 10 req/min per IP (configurable)
- **@Exclude()** — passwords never returned in responses
- **Whitelist validation** — unknown DTO fields are stripped
- **Role guards** — every endpoint locked to specific roles
- **Secure reset tokens** — SHA-256 hashed, 1-hour expiry
- **CORS** configured per environment

---

## 📊 Standard API Response Format

All responses follow this shape:
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Invoice fetched",
  "data": { ... },
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

Errors:
```json
{
  "success": false,
  "statusCode": 400,
  "message": "Validation failed",
  "errors": ["email must be a valid email"],
  "timestamp": "2024-01-15T10:30:00.000Z",
  "path": "/api/v1/auth/register"
}
```

---

## 📝 Key Design Decisions

1. **Auto invoice numbering** — Format: `INV-YYYY-YY-XXXX` per financial year
2. **Bank details snapshot** — Copied to invoice at creation (not affected by profile updates later)
3. **Financial year** — April–March Indian financial year auto-detected
4. **TDS Section 194J** — Applied on base amount (before GST), not on total
5. **Email notifications** — Sent at every workflow stage with full HTML templates
6. **Missing details note** — Accountant can send notes without changing invoice status
7. **Revision flow** — Trainer can resubmit after revision request
8. **Predefined staff** — Admin, Accountant seeded via `npm run seed`; only Trainers self-register
