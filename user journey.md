# Evopay Universal Architecture & User Journey Guide

* **Live Production URL:** `https://checkout.evopay.africa`
* **Core Purpose:** Multi-merchant payment gateway and logistics dispatch system for Kenya, supporting M-Pesa STK Push and Mastercard/Visa (MPGS), paired with a fully functioning Transition Demo Shop (`/shop`) and Independent Transporter Fleet Network.

---

## 1. System URL Directory Reference

| Component / Portal | Production URL Path | Target User Role |
| :--- | :--- | :--- |
| **Public Landing & Pricing** | `https://checkout.evopay.africa/` | Prospective Merchants & Visitors |
| **API & Integration Docs** | `https://checkout.evopay.africa/developers` | Backend Developers |
| **Unified Sign In** | `https://checkout.evopay.africa/login` | Admin, Merchants, & Drivers |
| **Hosted Checkout Session** | `https://checkout.evopay.africa/c/{token}` | End Consumers (Payers) |
| **Demo Storefront** | `https://checkout.evopay.africa/shop` | Shoppers / API Integration Test |
| **Demo Shop Checkout** | `https://checkout.evopay.africa/checkout` | Shoppers checking out |
| **Driver Fleet Registration** | `https://checkout.evopay.africa/shop/transporters/register` | Independent Logistics Drivers |
| **Merchant Portal Dashboard** | `https://checkout.evopay.africa/merchant` | Business Owners (`role:merchant`) |
| **Merchant Payment Links** | `https://checkout.evopay.africa/merchant/links` | Business Owners |
| **Merchant Payouts & Wallet** | `https://checkout.evopay.africa/merchant/payouts` | Business Owners |
| **Merchant API & Webhooks** | `https://checkout.evopay.africa/merchant/developers` | Developers |
| **Driver Fleet Portal** | `https://checkout.evopay.africa/transporter` | Approved Drivers (`role:transporter`) |
| **Platform Admin Dashboard** | `https://checkout.evopay.africa/admin` | Super-Admins (`role:admin`) |
| **Admin Transactions Monitor** | `https://checkout.evopay.africa/admin/transactions` | Super-Admins |
| **Admin Inventory & Shop Orders** | `https://checkout.evopay.africa/admin/demo-shop` | Super-Admins |

---

## 2. Complete User Journeys

### Journey A: Creating a Merchant Shop (Without a Website)
*Designed for merchants, social media vendors, or hardware shops who want to accept instant M-Pesa or card payments without setting up a custom e-commerce website.*

1. **Requesting Access:** 
   The merchant visits `https://checkout.evopay.africa/`, clicks **Request API Access**, and submits their business name, email, phone, and expected volume. Alternatively, a platform super-admin creates them instantly via the Platform Admin Panel (`/admin`) or CLI (`php artisan merchant:create`).
2. **Onboarding & Credential Generation:** 
   The platform creates a merchant record with a unique slug and generates a Public Key (`pk_live_...`) and Secret Key Hash (`sk_live_...`), alongside an active portal login in the `users` table.
3. **Managing Payment Links (`/merchant/links`):** 
   The merchant logs into `https://checkout.evopay.africa/login`. They navigate to the **Pay Links** tab and click **New Link**. They specify a payment title (e.g., *"20 Bags Cement Deposit"*), amount in KES, and optional customer details. Evopay generates a hosted checkout link (`https://checkout.evopay.africa/c/{token}`) and an instant QR Code.
4. **Customer Payment & QR Code Sharing:** 
   The merchant shares the link or QR code via WhatsApp or SMS. The customer opens `https://checkout.evopay.africa/c/{token}`, selects M-Pesa or Card, enters their phone/card details, and completes authorization. Funds reflect in the merchant’s Evopay Wallet Ledger instantly, minus the flat/percentage gateway fee (e.g., `2.5%`).

---

### Journey B: Merchants With Existing Websites (API Integration)
*Designed for established online stores, apps, or digital services that want to embed Evopay as their checkout engine.*

1. **Getting API Keys (`/merchant/developers`):** 
   The merchant signs into the Merchant Portal, opens **API Keys & Webhooks**, and generates a Live or Test API key pair.
2. **Backend Session Initialization (`POST /api/v1/checkout/sessions`):** 
   When a user checks out on the merchant’s external website, the merchant’s backend sends a server-to-server HTTP request to Evopay:

```http
POST https://checkout.evopay.africa/api/v1/checkout/sessions
Authorization: Bearer sk_live_...
Content-Type: application/json

{
  "amount": 3500.00,
  "currency": "KES",
  "merchant_reference": "ORD-99281",
  "customer": {
    "name": "Jane Doe",
    "phone": "0712345678"
  },
  "return_url": "https://yourwebsite.com/success",
  "webhook_url": "https://yourwebsite.com/api/webhook"
}
```

3. **Handling the Checkout Session:** 
   Evopay responds with a secure `checkout_url` (`https://checkout.evopay.africa/c/{token}`). The merchant redirects their customer to this URL.
4. **Async Webhook Confirmation:** 
   Once paid via M-Pesa STK push or Mastercard MPGS, Evopay signs the transaction payload using **HMAC-SHA256** and posts a `payment.succeeded` event to the merchant's `webhook_url` with header `X-Evopay-Signature: sha256=...`. The merchant's server verifies the signature, marks the order paid, and fulfills it.

---

### Journey C: Transporter (Fleet Driver) Journey
*Designed for independent logistics operators, pickup trucks, and canter drivers handling heavy or bulk deliveries.*

1. **Registration (`/shop/transporters/register`):** 
   The driver visits `https://checkout.evopay.africa/shop/transporters/register`. They provide their name, phone number, vehicle type (e.g., Canter, Tipper, Pickup), operating town, plate number, National ID number, and upload a photo/PDF of their National ID. They set their rate card (Base Fare, Rate per KG, Rate per KM) and maximum weight capacity (e.g., `3000 kg`).
2. **Admin Approval (`/admin/transporters`):** 
   Platform admins review the application and inspect the National ID document. Upon approval, the driver's account is activated, and a driver portal login is bound.
3. **Going Online & Hauling Orders (`/transporter`):** 
   The driver logs into `https://checkout.evopay.africa/login`. On their mobile-optimized dashboard (`/transporter`), they toggle their availability switch to **Online**. When a customer orders heavy goods (e.g., cement bags) on the demo shop and selects this driver, the order is locked in. Once the customer pays online for the materials, the driver's contact details are unlocked on the customer receipt, and vice versa. The driver navigates to the warehouse, hauls the cargo, drops it at the customer's site, collects the transport fee directly in cash/mobile money on site, and taps **Mark Delivered** in their portal to automatically set their status back to **Online** for the next job.

---

### Journey D: The Transition Demo Shop (`/shop`)
*A fully immersive reference storefront built into the system to demonstrate real-world consumption of Evopay Checkout APIs and Transporter Fleet Logistics.*

1. **Catalog Exploration (`/shop`):** 
   Shoppers visit `https://checkout.evopay.africa/shop` to browse hardware items (cement, roofing sheets, steel bars) and electronics with tiered volume pricing.
2. **Smart Cart & Distance Calculation (`/checkout`):** 
   Users add items to their cart and enter their delivery destination using Google Places Autocomplete. The system queries the Google Routes API (`computeRoutes`) from warehouse HQ (settings) to calculate precise driving distance in kilometers and total cargo weight.
3. **Live Fleet Allocation:** 
   Eligible approved transporters matching the total cargo weight are listed with real-time delivery fee quotes computed dynamically from their rate cards.
4. **Checkout & Evopay Handoff:** 
   The customer submits their order, which generates a local pending order and initiates an Evopay Checkout Session (`/api/v1/checkout/sessions`). After successful payment verification via Evopay, the order status transitions to `paid`, the assigned transporter's capacity is claimed, and the customer receives an itemized digital receipt.
