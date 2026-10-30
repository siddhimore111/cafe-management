# ⚙️ Part 2 — Setup Guide

---

## 📋 Prerequisites

### Backend Requirements
| Tool | Version | Notes |
|---|---|---|
| Java JDK | 21+ | Required (LTS) |
| Maven | 3.8+ | Project build tool |
| Microsoft SQL Server | 2022 | Primary database |
| SQL Server JDBC Driver | Auto-managed by Maven | `mssql-jdbc` |

### Frontend (Web) Requirements
| Tool | Version |
|---|---|
| Node.js | 18+ |
| npm / yarn | Latest |

### React Native Requirements (for migration)
| Tool | Version |
|---|---|
| Node.js | 18+ |
| React Native CLI / Expo | Latest |
| Android Studio / Xcode | Latest |
| JDK | 17+ (for Android) |

---

## 🗃️ Database Setup (Microsoft SQL Server)

### Step 1 — Create database and user

```sql
-- Run in SQL Server Management Studio (SSMS) or sqlcmd

CREATE DATABASE cafe_management;
GO

CREATE LOGIN cafe_user WITH PASSWORD = 'CafeApp@2026!';
GO

USE cafe_management;
CREATE USER cafe_user FOR LOGIN cafe_user;
ALTER ROLE db_owner ADD MEMBER cafe_user;
GO
```

### Step 2 — Verify connection string

The default connection string in `application.yml`:
```
jdbc:sqlserver://localhost:1433;databaseName=cafe_management;encrypt=true;trustServerCertificate=true
```

> [!NOTE]
> Flyway will auto-run all 20 migration scripts (V1 to V20) on first application startup, creating all tables and seeding default data.

---

## 🌿 Environment Variables

Set these as system environment variables or in a `.env`-style config:

| Variable | Default Value | Description |
|---|---|---|
| `DB_URL` | `jdbc:sqlserver://localhost:1433;databaseName=cafe_management;...` | Database JDBC URL |
| `DB_USERNAME` | `cafe_user` | DB username |
| `DB_PASSWORD` | `CafeApp@2026!` | DB password |
| `JWT_SECRET` | `ajalkar_cafe_super_secret_jwt_token_key_for_hmac_sha256_32bytes_min` | JWT signing key |
| `JWT_EXPIRATION` | `86400000` (24h in ms) | Token expiry |
| `REFRESH_EXPIRATION` | `2592000000` (30d in ms) | Refresh token expiry |
| `FRONTEND_URL` | `http://localhost:5173` | CORS allowed origin |
| `INTEGRATION_SECRET` | `cafe_integration_secret_12345` | Internal integration key |
| `SPRING_PROFILES_ACTIVE` | `dev` | Active Spring profile |
| `SEED_DEMO_DATA` | `false` | Seed demo data flag |

> [!CAUTION]
> **Never commit real credentials to version control.** Use `.env` files (gitignored) or a secrets manager in production.

---

## 🚀 Running the Backend

```bash
# Navigate to backend directory
cd hotel-billing-cafe-management/backend

# Build the project
mvn clean install -DskipTests

# Run the application
mvn spring-boot:run

# Or run the JAR
java -jar target/cafe-backend-0.0.1-SNAPSHOT.jar
```

Backend starts on: **`http://localhost:8080`**

### Health Check
```
GET http://localhost:8080/actuator/health
```

### Swagger UI (API Documentation)
```
http://localhost:8080/swagger-ui.html
```

---

## 💻 Running the Frontend (Web)

```bash
# Navigate to frontend directory
cd hotel-billing-cafe-management/Hotel-Billing

# Install dependencies
npm install

# Start development server
npm run dev
```

Frontend runs on: **`http://localhost:5173`**

---

## 📱 React Native Setup Guide

### Option A — React Native CLI (Bare)

```bash
# Initialize new RN project
npx @react-native-community/cli init CafeApp --template react-native-template-typescript

# Navigate into project
cd CafeApp

# Install key dependencies (see Part 3 for full list)
npm install @react-navigation/native @react-navigation/stack
npm install axios @react-native-async-storage/async-storage
npm install react-native-vector-icons
```

### Option B — Expo (Managed Workflow)

```bash
# Initialize Expo project with TypeScript template
npx create-expo-app CafeApp -t expo-template-blank-typescript

cd CafeApp

# Install navigation
npx expo install @react-navigation/native @react-navigation/stack
npx expo install expo-secure-store expo-font
```

### Configure API Base URL

Create `src/config/api.ts`:
```typescript
export const API_BASE_URL = 'http://YOUR_SERVER_IP:8080/api';
// For Android Emulator: use 10.0.2.2 instead of localhost
// export const API_BASE_URL = 'http://10.0.2.2:8080/api';
```

> [!IMPORTANT]
> On Android emulators, `localhost` refers to the emulator itself, not your host machine. Use `10.0.2.2` to reach your development machine's `localhost`.

---

## 🔧 Flyway Migration Versions Summary

| Migration | Script | Purpose |
|---|---|---|
| V1 | `V1__init.sql` | Base schema: menu items, modifiers |
| V2 | `V2__add_cafe_dashboard_modules.sql` | Tables, orders, KOTs, bills |
| V3 | `V3__add_payment_and_version_columns.sql` | Payment & versioning |
| V4 | `V4__create_cafe_settings_table.sql` | Settings table |
| V5 | `V5__add_merged_into_table.sql` | Table merge support |
| V6 | `V6__add_users_table.sql` | Staff user accounts |
| V7 | `V7__create_cafe_payments_table.sql` | Payments table |
| V8 | `V8__add_cafe_setting_payment_methods_table.sql` | Payment methods config |
| V9 | `V9__enhance_cafe_schema.sql` | Schema enhancements |
| V10 | `V10__widen_logo_column.sql` | Logo field widening |
| V11 | `V11__create_cafe_purchase_tables.sql` | Purchase/supplier tables |
| V12 | `V12__seed_cafe_purchase_dummy_data.sql` | Sample purchase data |
| V13 | `V13__add_gst_and_hsn_support.sql` | GST/HSN tables |
| V14 | `V14__add_customizations_to_menu_items.sql` | Item customizations |
| V15 | `V15__seed_cafe_dummy_reports_data.sql` | Sample report data |
| V16 | `V16__add_user_profile_columns.sql` | User profile fields |
| V17 | `V17__seed_default_users.sql` | Default admin/staff users |
| V18 | `V18__add_business_id_to_kots_bills_payments.sql` | Multi-business isolation |
| V19 | `V19__add_idempotency_and_settlement_hardening.sql` | Payment idempotency |
| V20 | `V20__add_printer_hardware_settings.sql` | Printer config columns |
