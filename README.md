<div align="center">

# VaultPay

### Smart banking, made simple.

A full-stack digital banking application built with **Next.js, TypeScript, MongoDB, and JWT authentication**.

[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-149ECA?logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript)](https://www.typescriptlang.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb)](https://www.mongodb.com/)
[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-black?logo=vercel)](https://vault-pay-steel.vercel.app/)
[![License](https://img.shields.io/badge/Status-Project%20Demo-blue)](#disclaimer)

[Live Demo](https://vault-pay-steel.vercel.app/) • [Overview](#overview) • [Features](#features) • [Tech Stack](#tech-stack) • [Architecture](#architecture) • [Getting Started](#getting-started)

</div>

---

## Overview

**VaultPay** is a full-stack digital banking application that brings customer banking operations and administrative workflows into one interface. Customers can manage accounts, view transactions, manage cards and beneficiaries, apply for loans, and raise support tickets. Administrative users have dedicated tools for reviewing requests, managing banking operations, and monitoring audit activity.

The application is built with the Next.js App Router and uses MongoDB through Mongoose for persistent data storage. Its API routes handle authentication, account operations, transactions, cards, loans, KYC workflows, and support functionality.

> **Project status:** VaultPay is a software project/demo. It is not a licensed bank or a production financial service. Do not use real financial, identity, or payment information.

## Features

### Customer experience

- **Authentication** — account registration, login, logout, password reset, and token refresh endpoints.
- **Two-factor authentication** — TOTP-based 2FA setup, verification, and disable flows.
- **Account management** — customer account overview, account details, and transaction history.
- **Transactions** — transfer workflow with balance checks, transaction records, and ledger entries.
- **Cards** — debit, credit, and virtual card management, card transactions, expenses, and repayments.
- **Beneficiaries** — save and manage beneficiary details.
- **Loans** — loan applications, loan information, EMI calculations, and repayment workflows.
- **KYC** — submit and track identity-verification information.
- **Support** — create support tickets and exchange messages.
- **Profile and security settings** — manage profile preferences and account security.
- **Notifications** — notification API support.

### Administration

- Review account requests.
- Review and process KYC submissions.
- Manage branches.
- Review loan applications.
- Handle customer support tickets and view support metrics.
- Perform deposit and withdrawal workflows.
- Review transaction and audit information.
- Manage users and administrative roles.

*Feature descriptions reflect routes, pages, and models present in the supplied project source. Availability and behaviour should be verified in a running environment before treating every workflow as production-ready.*

## Tech Stack

| Area | Technologies |
|---|---|
| Framework | Next.js 16 (App Router) |
| UI | React 19, Tailwind CSS 4 |
| Language | TypeScript |
| Database | MongoDB, Mongoose |
| Authentication | JSON Web Tokens (`jsonwebtoken`), `bcryptjs` |
| Validation | Zod |
| Two-factor authentication | Speakeasy, QRCode |
| UI utilities | `next-themes`, `react-hot-toast` |
| 3D / visualization | Three.js |

## Architecture

VaultPay uses a Next.js full-stack architecture: the browser renders the React interface, Next.js route handlers expose the application API, and Mongoose connects server-side operations to MongoDB.

```mermaid
flowchart TD
    A[Customer / Admin Browser] --> B[Next.js App Router]
    B --> C[React UI and Client Hooks]
    B --> D[Next.js API Route Handlers]
    D --> E[Authentication and Validation]
    E --> F[Application Models and Services]
    F --> G[(MongoDB)]
    D --> H[Audit Logging and Rate Limiting]
```

### Main application areas

```text
app/
├── admin/          # Administrative dashboard pages
├── auth/           # Signup, login, and password reset pages
├── my/             # Customer dashboard and account pages
└── api/            # Next.js API route handlers

components/         # Shared UI, navigation, cards, and providers
hooks/              # Client-side data and feature hooks
models/             # Mongoose data models
lib/                # Database, auth, audit, validation utilities
services/           # Domain services
```

## Getting Started

### Prerequisites

- Node.js (use a current LTS release)
- npm
- A MongoDB database (local MongoDB or MongoDB Atlas)

### 1. Clone the repository

```bash
git clone https://github.com/Sushreeth33/VaultPay.git
cd VaultPay
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env.local` file in the project root:

```env
MONGODB_URI=your_mongodb_connection_string
JWT_ACCESS_SECRET=your_long_random_access_token_secret
JWT_REFRESH_SECRET=your_long_random_refresh_token_secret
OTP_SECRET=your_long_random_otp_secret
```

Use unique, randomly generated secrets. Never commit `.env.local` or share secret values. The repository's `.gitignore` is configured to ignore `.env*` files.

### 4. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 5. Create a production build

```bash
npm run build
npm run start
```

## Environment Variables

| Variable | Required | Purpose |
|---|---:|---|
| `MONGODB_URI` | Yes | MongoDB connection string |
| `JWT_ACCESS_SECRET` | Yes | Signs/verifies access tokens |
| `JWT_REFRESH_SECRET` | Yes | Signs/verifies refresh tokens |
| `OTP_SECRET` | Recommended | Secret used by the login OTP generation flow |

Keep all secrets in your deployment platform's environment-variable settings. Do not put secret values in source code, screenshots, issues, or README examples.

## Deployment

VaultPay is built on Next.js and is intended to be deployed as a Next.js application.

### Vercel

1. Push the project to GitHub.
2. Import the repository into Vercel.
3. Add the environment variables listed above in the Vercel project settings.
4. Ensure the MongoDB deployment allows connections from the deployed application.
5. Deploy and test the customer and admin workflows.

The project can also be adapted for AWS hosting. Deployment instructions will be added after the AWS deployment has been completed and verified.

## Security Notes

- Passwords are handled using `bcryptjs`.
- API inputs are validated with Zod in key workflows.
- Authentication uses JWTs.
- Rate limiting is implemented for selected sensitive API operations.
- Audit logging is implemented for selected security and banking events.
- Two-factor authentication uses TOTP through Speakeasy.

This list describes mechanisms present in the codebase; it is not a security certification or a claim that the application meets banking or regulatory requirements. Review and harden the implementation before any real-world use.

## Current Limitations and Next Steps

Potential next steps for the project:

- Complete production deployment and document the live demo.
- Add automated unit and integration tests for critical flows.
- Add end-to-end tests for signup, login, transfers, cards, loans, and admin workflows.
- Review production security, secrets handling, rate limiting, and error responses.
- Add screenshots and a short product walkthrough.
- Document the verified AWS deployment architecture.

## Disclaimer

VaultPay is an educational/software engineering project intended for demonstration and learning. It does not connect to real banking rails, provide regulated financial services, or guarantee the security or correctness required for handling real money or personal financial data. Use synthetic test data only.

---

<div align="center">

**Built with Next.js, TypeScript, and MongoDB.**

</div>
