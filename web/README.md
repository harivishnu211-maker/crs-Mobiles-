# CRS Shopping Centre – Website & Shop Management System

Unified responsive React + TypeScript + Tailwind CSS + Firebase website for **CRS Shopping Centre**, Gudalur, The Nilgiris, Tamil Nadu, India.

## Features
- **Customer-Facing E-Commerce Storefront (`/`)**:
  - Header with CRS logo, search bar, 9-link navigation menu (with mobile drawer), WhatsApp contact button, and cart badge.
  - Main promotional hero banner, Shop by Category, Popular Brands, Featured Products, Latest Arrivals, Special Offers, Electronics/Furniture/Computer Setups collections, Mobile Repair & Service section, About Us, Contact Us, and Footer.
  - Dynamic Category, Subcategory, Brand, Price, Offer, and Stock filtering (`/catalog`) plus multi-image Product Detail pages (`/product/:productId`).
  - Cart & WhatsApp Ordering (`/bag`): Saves orders (`CRS-ORD-XXXX`) to Firestore and opens WhatsApp (`9943293140`) with a pre-filled message for customer review & send (or automated Meta WhatsApp Business Cloud API when backend webhook is configured).
  - Public Mobile Repair Booking & Secure Status Tracking (`/services`): Upload device photo to book service, or check status via `Service ID + Registered Mobile Number` without exposing IMEI or internal notes.
- **Responsive Admin Dashboard (`/admin`)**:
  - Protected by Firebase Authentication (Email/Password, Forgot Password, Google Sign-In) and zero-trust Firestore Security Rules.
  - Full 15-item responsive sidebar: Dashboard, Catalog Management, Product Management, Category Management, Brand Management, Inventory Management, Order Management, WhatsApp Integration, Invoice Management, Mobile Service Management, Customer Management, Website Banner Management, Website Settings, Admin Profile, Logout.
  - Digital PDF Invoices (`CRS-INV-XXXX`) with CRS logo, Gudalur address, optional configurable GST/business registration details, and WhatsApp sharing.

## Setup
1. Copy `.env.example` to `.env` inside `web/` and fill in `VITE_FIREBASE_API_KEY` and `VITE_FIREBASE_APP_ID` from your Firebase Web App.
2. Run `npm install`.
3. Run `npm run dev` for local preview or `npm run build` for production (`dist/`).
4. Automated WhatsApp Business Cloud API delivery (optional): configure your Cloud API Phone Number ID and Business Account ID in **Website Settings**, and store the permanent Cloud API access token strictly inside a server-side secret / Firebase Cloud Function (never in client `.env`).
