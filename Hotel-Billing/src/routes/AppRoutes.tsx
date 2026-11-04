import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { MainLayout } from '../layouts/MainLayout';
import { AuthLayout } from '../layouts/AuthLayout';
import { LoginPage } from '../auth/LoginPage';
import { SignupPage } from '../auth/SignupPage';
import { GetStartedPage } from '../onboarding/GetStartedPage';
import { IndustryGuard, SharedModuleGuard } from './IndustryGuard';
import { OwnerGuard, isOwnerUser } from './OwnerGuard';

// Hotel Operational Modules
import { HotelDashboard } from '../hotel/HotelDashboard';
import { Tables } from '../hotel/Tables';
import { BookingManagement } from '../hotel/BookingManagement';
import { GuestDirectory } from '../hotel/GuestDirectory';

// Hotel Admin / Owner Suite
import { OwnerDashboard } from '../owner/OwnerDashboard';
import { BranchManagementModule } from '../owner/BranchManagementModule';
import { BranchSalesModule } from '../owner/BranchSalesModule';
import { ProfitAnalysisModule } from '../owner/ProfitAnalysisModule';
import { BranchStaffModule } from '../owner/BranchStaffModule';
import { BillingPerformanceModule } from '../owner/BillingPerformanceModule';
import { OwnerReportsModule } from '../owner/OwnerReportsModule';
import { OwnerSettingsModule } from '../owner/OwnerSettingsModule';
import { SubscriptionOverview } from '../owner/SubscriptionOverview';

// Mess Module
import { MessDashboard } from '../mess/MessDashboard';
import { MealPlans } from '../mess/MealPlans';
import { DailyAttendance } from '../mess/DailyAttendance';
import { TiffinDispatch } from '../mess/TiffinDispatch';
import { WeeklyMenu } from '../mess/WeeklyMenu';

// Cafe Module
import { CafeDashboard } from '../cafe/CafeDashboard';
import { TableLayout } from '../cafe/TableLayout';
import { LivePOS } from '../cafe/LivePOS';
import { CafeMenuManagement } from '../cafe/CafeMenuManagement';
import KitchenKOT from '../cafe/KitchenKOT';
import { Payments as CafePayments } from '../cafe/Payments';
import CafeSettings from '../cafe/CafeSettings';
import CafeReports from '../cafe/CafeReports';
import { CafeGstReportsSection } from '../cafe/CafeGstReportsSection';
import { PurchaseDashboard as CafePurchaseDashboard } from '../cafe/PurchaseDashboard';

// Shared Business Hub Modules
import { BillingModule } from '../billing/BillingModule';
import { InventoryModule } from '../inventory/InventoryModule';
import { SupplierModule } from '../suppliers/SupplierModule';
import Expense from '../hotel/Expense';
import { PaymentModule } from '../payments/PaymentModule';
import { ReportsModule } from '../reports/ReportsModule';
import { PricingPlansModule } from '../plans/PricingPlansModule';
import { PurchaseDashboard } from '../purchase/PurchaseDashboard';

// Dynamic Root Redirector
const DynamicRootRedirect: React.FC = () => {
  const token = localStorage.getItem('ajalkar_token');
  const savedIndustry = (localStorage.getItem('ajalkar_industry') || '').toUpperCase();
  const rawUser = localStorage.getItem('ajalkar_user');
  let user = null;
  try {
    user = rawUser ? JSON.parse(rawUser) : null;
  } catch {}

  if (token) {
    if (isOwnerUser(user)) {
      return <Navigate to="/owner/dashboard" replace />;
    }
    if (['HOTEL', 'MESS', 'CAFE'].includes(savedIndustry)) {
      return <Navigate to={`/${savedIndustry.toLowerCase()}/dashboard`} replace />;
    }
  }

  if (['HOTEL', 'MESS', 'CAFE'].includes(savedIndustry)) {
    return <Navigate to={`/login?industry=${savedIndustry.toLowerCase()}`} replace />;
  }

  return <Navigate to="/choose-industry" replace />;
};

export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      {/* Explicit Industry Login Aliases */}
      <Route path="/cafe/login" element={<Navigate to="/login?industry=cafe" replace />} />
      <Route path="/hotel/login" element={<Navigate to="/login?industry=hotel" replace />} />
      <Route path="/mess/login" element={<Navigate to="/login?industry=mess" replace />} />

      {/* Auth Routes */}
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
      </Route>

      {/* Authenticated Onboarding & Industry Selection Routes */}
      <Route path="/get-started" element={<GetStartedPage />} />
      <Route path="/welcome" element={<GetStartedPage />} />
      <Route path="/choose-industry" element={<GetStartedPage />} />
      <Route path="/select-industry" element={<GetStartedPage />} />
      <Route path="/business-setup" element={<GetStartedPage />} />
      <Route path="/plan-selection" element={<GetStartedPage />} />
      <Route path="/confirmation" element={<GetStartedPage />} />

      {/* Application Protected Layout */}
      <Route element={<MainLayout />}>
        {/* ================= HOTEL OWNER / ADMIN SUITE ================= */}
        <Route
          path="/owner/dashboard"
          element={
            <OwnerGuard>
              <OwnerDashboard />
            </OwnerGuard>
          }
        />
        <Route
          path="/owner/branches"
          element={
            <OwnerGuard>
              <BranchManagementModule />
            </OwnerGuard>
          }
        />
        <Route
          path="/owner/sales"
          element={
            <OwnerGuard>
              <BranchSalesModule />
            </OwnerGuard>
          }
        />
        <Route
          path="/owner/profit-analysis"
          element={
            <OwnerGuard>
              <ProfitAnalysisModule />
            </OwnerGuard>
          }
        />
        <Route
          path="/owner/staff"
          element={
            <OwnerGuard>
              <BranchStaffModule />
            </OwnerGuard>
          }
        />
        <Route
          path="/owner/reports"
          element={
            <OwnerGuard>
              <OwnerReportsModule />
            </OwnerGuard>
          }
        />
        <Route
          path="/owner/billing-performance"
          element={
            <OwnerGuard>
              <BillingPerformanceModule />
            </OwnerGuard>
          }
        />
        <Route
          path="/owner/settings"
          element={
            <OwnerGuard>
              <OwnerSettingsModule />
            </OwnerGuard>
          }
        />

        {/* Hotel Admin Subscription Routes */}
        <Route
          path="/hotel/subscription"
          element={
            <OwnerGuard>
              <SubscriptionOverview />
            </OwnerGuard>
          }
        />
        <Route
          path="/hotel/subscription/plans"
          element={
            <OwnerGuard>
              <SubscriptionOverview />
            </OwnerGuard>
          }
        />
        <Route
          path="/hotel/subscription/payments"
          element={
            <OwnerGuard>
              <SubscriptionOverview />
            </OwnerGuard>
          }
        />
        <Route
          path="/hotel/subscription/invoices"
          element={
            <OwnerGuard>
              <SubscriptionOverview />
            </OwnerGuard>
          }
        />

        {/* ================= HOTEL STRICT 10 OPERATIONAL MODULES ================= */}
        {/* 1. Hotel Dashboard */}
        <Route
          path="/hotel/dashboard"
          element={
            <IndustryGuard requiredIndustry="HOTEL">
              <HotelDashboard />
            </IndustryGuard>
          }
        />
        {/* 2. KOT Management */}
        <Route
          path="/hotel/kot"
          element={
            <IndustryGuard requiredIndustry="HOTEL">
              <KitchenKOT />
            </IndustryGuard>
          }
        />
        {/* 4. Tables Management */}
        <Route
          path="/hotel/Tables"
          element={
            <IndustryGuard requiredIndustry="HOTEL">
              <Tables />
            </IndustryGuard>
          }
        />
        {/* 7. Staff Management */}
        <Route
          path="/hotel/staff"
          element={
            <IndustryGuard requiredIndustry="HOTEL">
              <BranchStaffModule />
            </IndustryGuard>
          }
        />
        {/* 10. GST Reports */}
        <Route
          path="/hotel/gst-reports"
          element={
            <IndustryGuard requiredIndustry="HOTEL">
              <CafeGstReportsSection />
            </IndustryGuard>
          }
        />

        {/* Existing hotel operational subroutes preserved for compatibility */}
        <Route
          path="/hotel/bookings"
          element={
            <IndustryGuard requiredIndustry="HOTEL">
              <BookingManagement />
            </IndustryGuard>
          }
        />
        <Route
          path="/hotel/guests"
          element={
            <IndustryGuard requiredIndustry="HOTEL">
              <GuestDirectory />
            </IndustryGuard>
          }
        />
        <Route
          path="/hotel/plans"
          element={
            <IndustryGuard requiredIndustry="HOTEL">
              <PricingPlansModule />
            </IndustryGuard>
          }
        />
        <Route
          path="/purchase/purchasedashboard"
          element={
            <IndustryGuard requiredIndustry="HOTEL">
              <PurchaseDashboard />
            </IndustryGuard>
          }
        />

        {/* ================= MESS MODULE (Strictly Isolated) ================= */}
        <Route
          path="/mess/dashboard"
          element={
            <IndustryGuard requiredIndustry="MESS">
              <MessDashboard />
            </IndustryGuard>
          }
        />
        <Route
          path="/mess/plans"
          element={
            <IndustryGuard requiredIndustry="MESS">
              <MealPlans />
            </IndustryGuard>
          }
        />
        <Route
          path="/mess/attendance"
          element={
            <IndustryGuard requiredIndustry="MESS">
              <DailyAttendance />
            </IndustryGuard>
          }
        />
        <Route
          path="/mess/tiffin"
          element={
            <IndustryGuard requiredIndustry="MESS">
              <TiffinDispatch />
            </IndustryGuard>
          }
        />
        <Route
          path="/mess/menu"
          element={
            <IndustryGuard requiredIndustry="MESS">
              <WeeklyMenu />
            </IndustryGuard>
          }
        />
        <Route
          path="/mess/plans-pricing"
          element={
            <IndustryGuard requiredIndustry="MESS">
              <PricingPlansModule />
            </IndustryGuard>
          }
        />

        {/* ================= CAFE MODULE ================= */}
        <Route
          path="/cafe/dashboard"
          element={
            <IndustryGuard requiredIndustry="CAFE">
              <CafeDashboard />
            </IndustryGuard>
          }
        />
        <Route
          path="/cafe/tables"
          element={
            <IndustryGuard requiredIndustry="CAFE">
              <TableLayout />
            </IndustryGuard>
          }
        />
        <Route
          path="/cafe/pos"
          element={
            <IndustryGuard requiredIndustry="CAFE">
              <LivePOS />
            </IndustryGuard>
          }
        />
        <Route
          path="/cafe/menu"
          element={
            <IndustryGuard requiredIndustry="CAFE">
              <CafeMenuManagement />
            </IndustryGuard>
          }
        />
        <Route
          path="/cafe/kitchen"
          element={
            <IndustryGuard requiredIndustry="CAFE">
              <KitchenKOT />
            </IndustryGuard>
          }
        />
        <Route
          path="/cafe/payments"
          element={
            <IndustryGuard requiredIndustry="CAFE">
              <CafePayments />
            </IndustryGuard>
          }
        />
        <Route
          path="/cafe/reports"
          element={
            <IndustryGuard requiredIndustry="CAFE">
              <CafeReports />
            </IndustryGuard>
          }
        />
        <Route
          path="/cafe/settings"
          element={
            <IndustryGuard requiredIndustry="CAFE">
              <CafeSettings />
            </IndustryGuard>
          }
        />
        <Route
          path="/cafe/purchase"
          element={
            <IndustryGuard requiredIndustry="CAFE">
              <CafePurchaseDashboard />
            </IndustryGuard>
          }
        />
        <Route
          path="/cafe/plans"
          element={
            <IndustryGuard requiredIndustry="CAFE">
              <PricingPlansModule />
            </IndustryGuard>
          }
        />

        {/* ================= SHARED CORE MODULES (Used in Strict 10 Scope) ================= */}
        {/* 3. Billing / Invoices */}
        <Route
          path="/billing"
          element={
            <SharedModuleGuard>
              <BillingModule />
            </SharedModuleGuard>
          }
        />
        {/* 5. Payments */}
        <Route
          path="/payments"
          element={
            <SharedModuleGuard>
              <PaymentModule />
            </SharedModuleGuard>
          }
        />
        {/* 6. Purchase Management */}
        <Route
          path="/purchase"
          element={
            <SharedModuleGuard>
              <PurchaseDashboard />
            </SharedModuleGuard>
          }
        />
        {/* 8. Settings */}
        <Route
          path="/settings"
          element={
            <SharedModuleGuard>
              <CafeSettings />
            </SharedModuleGuard>
          }
        />
        {/* 9. Hotel Reports */}
        <Route
          path="/reports"
          element={
            <SharedModuleGuard>
              <ReportsModule />
            </SharedModuleGuard>
          }
        />

        {/* Legacy Shared Modules preserved without deletion */}
        <Route
          path="/inventory"
          element={
            <SharedModuleGuard>
              <InventoryModule />
            </SharedModuleGuard>
          }
        />
        <Route
          path="/suppliers"
          element={
            <SharedModuleGuard>
              <SupplierModule />
            </SharedModuleGuard>
          }
        />
        <Route
          path="/expenses"
          element={
            <SharedModuleGuard>
              <Expense />
            </SharedModuleGuard>
          }
        />
        <Route
          path="/plans"
          element={
            <SharedModuleGuard>
              <PricingPlansModule />
            </SharedModuleGuard>
          }
        />

        {/* Fallbacks */}
        <Route path="/hotel" element={<Navigate to="/hotel/dashboard" replace />} />
        <Route path="/mess" element={<Navigate to="/mess/dashboard" replace />} />
        <Route path="/cafe" element={<Navigate to="/cafe/dashboard" replace />} />
      </Route>

      {/* Root & Catch-all: Route dynamically based on permanent selection */}
      <Route path="/" element={<DynamicRootRedirect />} />
      <Route path="*" element={<DynamicRootRedirect />} />
    </Routes>
  );
};
