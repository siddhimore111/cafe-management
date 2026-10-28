# Ajalkar POS & Billing (Frontend-Only Dev Version)

This repository contains a completely frontend-only development version of the Ajalkar POS & Billing application. All backend dependencies, Java Spring Boot requirements, Maven, and MySQL databases have been removed from this development environment to allow for rapid UI iteration and independent operation.

## Setup & Running

This project uses standard Node.js and Vite.

1. **Clone the repository** (or navigate to this folder)
2. **Install dependencies**:
   ```bash
   npm install
   ```
3. **Run the development server**:
   ```bash
   npm run dev
   ```

## Mock Data Service Layer

To ensure the application runs seamlessly without a backend API (which previously ran on `localhost:8080`), we have abstracted the network layer. 
All files inside `src/services/` (such as `authService.ts`, `onboardingService.ts`, etc.) have been modified to return hardcoded **Mock Data** and simulate network latency. State (like login tokens, business IDs, and industry selections) is persisted using `localStorage`.

### Login Credentials
Because there is no backend, you can log in using the following mock credentials:
- **Username:** `admin`
- **Password:** `admin`

Any other credentials will throw an error to simulate invalid logins. The Signup flow will also accept any input and mock a successful registration.

### Integrating a Real API Later
When you are ready to re-integrate this frontend with a real REST API (e.g., Spring Boot), you do not need to change any React components or UI code. You simply need to:
1. Re-add `axios` interceptor configurations inside `src/services/api.ts`.
2. Update the service files (`authService.ts`, `billingService.ts`, etc.) to replace the `delay()` logic with real `api.get()` / `api.post()` calls, as they were originally structured.

## Isolated Industry Dashboards
The core UI logic remains completely untouched. You can select an industry during Onboarding:
- **Hotel**
- **Mess / Tiffin**
- **Cafe / Restaurant**

The system will dynamically load the corresponding isolated dashboard and module.
