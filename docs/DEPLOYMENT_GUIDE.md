# Ajalkar Cafe SaaS Platform & Centralized Super Admin Deployment Guide

## 1. Architecture Summary

- **Backend (`backend/`)**: Java 21, Spring Boot 3.5.6, Spring Security (JWT + Revocable JTI Sessions), Hibernate/JPA (`ddl-auto: validate`), Flyway (`V1`–`V38`), Microsoft SQL Server 2022, Apache POI (`.xlsx`), OpenPDF (`.pdf`).
- **Frontend (`Hotel-Billing/`)**: React 19, TypeScript, Vite 6, React Router 7, Recharts, Axios.
  - **Super Admin Panel**: `/superadmin/login` and `/superadmin/*` (isolated auth context & token storage).
  - **Tenant / Cafe App**: `/login`, `/owner/*`, `/cafe/*` with server-verified branch entitlements (`402` enforcement when expired/pending).
- **Mobile (`cafe-mobile-app/`)**: Expo / React Native synced via `GET /api/owner/entitlements`.

---

## 2. Database & Migrations (Microsoft SQL Server)

1. Provision database `cafe_management` and SQL login `cafe_user` with `db_owner` privileges.
2. Start backend with `spring.flyway.enabled=true` and `spring.jpa.hibernate.ddl-auto=validate`.
3. Flyway migrations `V1` through `V38` apply automatically:
   - `V37__create_centralized_superadmin_platform_schema.sql`: Extends tenant tables cleanly and adds 27 centralized platform tables (`roles`, `permissions`, `role_permissions`, `user_roles`, `business_users`, `branch_users`, `products`, `product_modules`, `business_products`, `branch_products`, `user_module_permissions`, `subscription_plans`, `plan_features`, `subscriptions`, `subscription_history`, `platform_payments`, `payment_webhook_events`, `platform_invoices`, `refunds`, `platform_expenses`, `notification_templates`, `platform_notifications`, `support_tickets`, `support_replies`, `audit_logs`, `platform_settings`, `login_sessions`).
   - `V38__seed_platform_catalog_roles_plans_settings.sql`: Seeds roles, permissions, `CAFE` product & 12 modules, 4 per-branch plans (`TRIAL`, `YEARLY`, `THREE_YEAR`, `LIFETIME`), notification templates, 9-section settings, and backfills existing businesses/branches.

---

## 3. Production Environment Configuration

Configure all variables listed in `.env.example`:

- Set strong random values for `JWT_SECRET` and `PLATFORM_ENCRYPTION_KEY`.
- Set `SUPERADMIN_BOOTSTRAP_*` before first boot; immediately rotate password and optionally enable TOTP 2FA on `/superadmin/login` profile/settings after initial sign-in.
- Configure Razorpay live/test credentials either via `RAZORPAY_*` environment variables or inside **Super Admin -> Platform Settings -> Section D (Payment Gateway)** (stored AES-256-GCM encrypted in `dbo.platform_settings`).
- Point Razorpay webhook dashboard to `POST https://<api-host>/api/payments/webhook` for `payment.captured`, `payment.failed`, and `refund.processed`.

---

## 4. Build & Run Commands

### Backend JAR
```bash
cd backend
mvn clean package -DskipTests
java -jar target/cafe-backend-0.0.1-SNAPSHOT.jar
```

### Frontend Production Bundle
```bash
cd Hotel-Billing
npm ci
npx tsc --noEmit
npx vite build
```
Serve `Hotel-Billing/dist/` behind Nginx/Caddy with SPA fallback (`try_files $uri /index.html;`) and reverse-proxy `/api` and `/actuator` to the Spring Boot service on port `8080`.
