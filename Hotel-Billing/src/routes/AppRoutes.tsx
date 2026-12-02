import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { MainLayout } from '../layouts/MainLayout';
import { AuthLayout } from '../layouts/AuthLayout';
import { LoginPage } from '../auth/LoginPage';
import { SignupPage } from '../auth/SignupPage';
import { GetStartedPage } from '../onboarding/GetStartedPage';
import { IndustryGuard, SharedModuleGuard } from './IndustryGuard';
import { OwnerGuard, isOwnerUser } from './OwnerGuard';
import { SuperAdminGuard } from './SuperAdminGuard';
import { SuperAdminLayout } from '../layouts/SuperAdminLayout';
import { SuperAdminLoginPage } from '../pages/superadmin/auth/SuperAdminLoginPage';
import { BusinessesPage } from '../pages/superadmin/businesses/BusinessesPage';
import { BusinessDetailPage } from '../pages/superadmin/businesses/BusinessDetailPage';
import { BranchesPage } from '../pages/superadmin/branches/BranchesPage';
import { SubscriptionPlansPage } from '../pages/superadmin/subscriptions/SubscriptionPlansPage';
import { SubscriptionsPage } from '../pages/superadmin/subscriptions/SubscriptionsPage';
import { PaymentsPage } from '../pages/superadmin/payments/PaymentsPage';
import { UsersRolesPage } from '../pages/superadmin/users/UsersRolesPage';
import { DashboardPage } from '../pages/superadmin/dashboard/DashboardPage';
import { BranchSalesPage } from '../pages/superadmin/analytics/BranchSalesPage';
import { ReportsAnalyticsPage } from '../pages/superadmin/analytics/ReportsAnalyticsPage';
import { SupportPage } from '../pages/superadmin/operations/SupportPage';
import { PlatformSettingsPage } from '../pages/superadmin/operations/PlatformSettingsPage';

// Owner Suite (Cafe Multi-Branch Admin)
import { OwnerDashboard } from '../owner/OwnerDashboard';
import { BranchManagementModule } from '../owner/BranchManagementModule';
import { BranchSalesModule } from '../owner/BranchSalesModule';
import { ProfitAnalysisModule } from '../owner/ProfitAnalysisModule';
import { BillingPerformanceModule } from '../owner/BillingPerformanceModule';
import { OwnerReportsModule } from '../owner/OwnerReportsModule';
import { OwnerSettingsModule } from '../owner/OwnerSettingsModule';
import { OwnerLayout } from '../owner/OwnerLayout';

// Cafe Module (Primary Product)
import { CafeDashboard } from '../cafe/CafeDashboard';
import { TableLayout } from '../cafe/TableLayout';
import { LivePOS } from '../cafe/LivePOS';
import { CafeMenuManagement } from '../cafe/CafeMenuManagement';
import KitchenKOT from '../cafe/KitchenKOT';
import { Payments as CafePayments } from '../cafe/Payments';
import CafeSettings from '../cafe/CafeSettings';
import CafeReports from '../cafe/CafeReports';
import { CafeGstReportsSection } from '../cafe/CafeGstReportsSection';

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
  const savedIndustry = (localStorage.getItem('ajalkar_industry') || 'CAFE').toUpperCase();
  const rawUser = localStorage.getItem('ajalkar_user');
  let user: any = null;
  try {
    user = rawUser ? JSON.parse(rawUser) : null;
  } catch {}

  const rawBusiness = localStorage.getItem('ajalkar_business');
  let business: any = null;
  try {
    business = rawBusiness ? JSON.parse(rawBusiness) : null;
  } catch {}

  const storedUserRole = localStorage.getItem('ajalkar_user_role');
  const storedBizType = localStorage.getItem('ajalkar_business_type');
  const isOwner = isOwnerUser(user);
  const isMultiAdmin =
    isOwner &&
    (user?.userRole === 'ADMIN_OWNER' || storedUserRole === 'ADMIN_OWNER' || business?.businessType === 'MULTIPLE' || storedBizType === 'MULTIPLE');

  if (token) {
    if (isMultiAdmin) {
      return <Navigate to="/owner/dashboard" replace />;
    }
    return <Navigate to="/cafe/dashboard" replace />;
  }

  return <Navigate to="/login?industry=cafe" replace />;
};

export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      {/* Super Admin Routes */}
      <Route path="/superadmin/login" element={<SuperAdminLoginPage />} />
      <Route
        path="/superadmin"
        element={
          <SuperAdminGuard>
            <SuperAdminLayout />
          </SuperAdminGuard>
        }
      >
        <Route index element={<Navigate to="/superadmin/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="businesses" element={<BusinessesPage />} />
        <Route path="businesses/:id" element={<BusinessDetailPage />} />
        <Route path="branches" element={<BranchesPage />} />
        <Route path="subscriptions" element={<SubscriptionsPage />} />
        <Route path="plans" element={<SubscriptionPlansPage />} />
        <Route path="payments" element={<PaymentsPage />} />
        <Route path="users" element={<UsersRolesPage />} />
        <Route path="branch-sales" element={<BranchSalesPage />} />
        <Route path="reports" element={<ReportsAnalyticsPage />} />
        <Route path="support" element={<SupportPage />} />
        <Route path="settings" element={<PlatformSettingsPage />} />
      </Route>

      {/* Cafe Login Aliases (Hotel/Mess redirect cleanly to Cafe) */}
      <Route path="/cafe/login" element={<Navigate to="/login?industry=cafe" replace />} />
      <Route path="/hotel/login" element={<Navigate to="/login?industry=cafe" replace />} />
      <Route path="/mess/login" element={<Navigate to="/login?industry=cafe" replace />} />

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

      {/* ================= HOTEL OWNER / ADMIN SUITE (Image 2 Dark Executive Layout) ================= */}
      <Route
        element={
          <OwnerGuard>
            <OwnerLayout />
          </OwnerGuard>
        }
      >
        <Route path="/owner" element={<OwnerDashboard />} />
        <Route path="/owner/dashboard" element={<OwnerDashboard />} />
        <Route path="/owner/overview" element={<OwnerDashboard />} />
        <Route path="/owner/branches" element={<BranchManagementModule />} />
        <Route path="/owner/profit-analysis" element={<Navigate to="/owner/reports" replace />} />
        <Route path="/owner/reports" element={<OwnerReportsModule />} />
        <Route path="/owner/billing-performance" element={<Navigate to="/owner/reports" replace />} />
        <Route path="/owner/settings" element={<OwnerSettingsModule />} />
      </Route>

      {/* Application Operational Protected Layout */}
      <Route element={<MainLayout />}>

<<<<<<< Updated upstream
=======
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
        {/* 10. GST Reports */}
        <Route
          path="/hotel/gst-reports"
          element={
            <IndustryGuard requiredIndustry="HOTEL">
              <CafeGstReportsSection />
            </IndustryGuard>
          }
        />
        {/* Hotel Settings */}
        <Route
          path="/hotel/settings"
          element={
            <SharedModuleGuard>
              <CafeSettings />
            </SharedModuleGuard>
          }
        />
        <Route path="/hotel/Settings" element={<Navigate to="/hotel/settings" replace />} />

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

>>>>>>> Stashed changes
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
        <Route path="/admin" element={<Navigate to="/owner/dashboard" replace />} />
        <Route path="/admin/dashboard" element={<Navigate to="/owner/dashboard" replace />} />
        <Route path="/admin/cafe" element={<Navigate to="/cafe/dashboard" replace />} />
        <Route path="/admin-panel" element={<Navigate to="/owner/dashboard" replace />} />
        <Route path="/hotel" element={<Navigate to="/cafe/dashboard" replace />} />
        <Route path="/hotel/*" element={<Navigate to="/cafe/dashboard" replace />} />
        <Route path="/mess" element={<Navigate to="/cafe/dashboard" replace />} />
        <Route path="/mess/*" element={<Navigate to="/cafe/dashboard" replace />} />
        <Route path="/cafe" element={<Navigate to="/cafe/dashboard" replace />} />
      </Route>

<<<<<<< Updated upstream
      {/* Default landing page: Business Registration Setup (Get Started Step 1) */}
=======
      {/* Default landing page: Choose Your Business (Get Started Step 1) */}
>>>>>>> Stashed changes
      <Route index element={<Navigate to="/get-started?step=1" replace />} />
      <Route path="/" element={<Navigate to="/get-started?step=1" replace />} />
      <Route path="*" element={<Navigate to="/get-started?step=1" replace />} />
    </Routes>
  );
};
