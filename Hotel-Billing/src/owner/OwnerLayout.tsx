import React from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useIndustry } from '../context/IndustryContext';
import {
  Crown,
  LayoutDashboard,
  GitBranch,
  TrendingUp,
  PieChart,
  Users,
  BarChart3,
  Layers,
  ShieldCheck,
  Settings as SettingsIcon,
  LogOut,
  Plus,
  ExternalLink,
  Building2,
  User as UserIcon,
} from 'lucide-react';
import './ownerStyles.css';

export const OwnerLayout: React.FC = () => {
  const { user, business, logout } = useAuth();
  const { activeIndustryCode } = useIndustry();
  const navigate = useNavigate();
  const location = useLocation();

  const businessName = business?.name || 'Royal Palace Hotel';
  const displayName = user?.fullName || user?.username || 'Rahul Patil';
  const returnIndustry = (activeIndustryCode || business?.industryType || 'CAFE').toLowerCase();

  const handleSignOut = () => {
    logout();
    navigate(`/login?industry=${returnIndustry}`, { replace: true });
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#F8FAFC' }}>
      {/* 1. DARK EXECUTIVE SIDEBAR (Image 2 Reference) */}
      <aside
        style={{
          width: '260px',
          backgroundColor: '#18181B',
          color: '#FFFFFF',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          flexShrink: 0,
          borderRight: '1px solid #27272A',
          zIndex: 40,
        }}
      >
        <div>
          {/* Header Brand */}
          <div
            style={{
              padding: '20px 18px',
              borderBottom: '1px solid #27272A',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '8px',
                background: '#D97706',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#FFFFFF',
                boxShadow: '0 2px 6px rgba(217, 119, 6, 0.4)',
              }}
            >
              <Crown size={20} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontSize: '0.94rem',
                  fontWeight: 700,
                  color: '#FFFFFF',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {businessName}
              </div>
              <span
                style={{
                  fontSize: '0.66rem',
                  color: '#F59E0B',
                  fontWeight: 700,
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                }}
              >
                Owner Admin
              </span>
            </div>
          </div>

          {/* Central Management Navigation */}
          <div style={{ padding: '16px 12px' }}>
            <div
              style={{
                fontSize: '0.66rem',
                fontWeight: 700,
                color: '#71717A',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                padding: '0 12px 10px',
              }}
            >
              Central Management
            </div>

            <nav style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <NavLink
                to="/owner/dashboard"
                end
                className={({ isActive }) => `owner-nav-item ${isActive ? 'active' : ''}`}
              >
                <LayoutDashboard size={17} />
                <span>Dashboard</span>
              </NavLink>

              <NavLink
                to="/owner/branches"
                className={({ isActive }) => `owner-nav-item ${isActive ? 'active' : ''}`}
              >
                <GitBranch size={17} />
                <span>Branch Management</span>
              </NavLink>

              <NavLink
                to="/owner/sales"
                className={({ isActive }) => `owner-nav-item ${isActive ? 'active' : ''}`}
              >
                <TrendingUp size={17} />
                <span>Branch-wise Sales</span>
              </NavLink>

              <NavLink
                to="/owner/profit-analysis"
                className={({ isActive }) => `owner-nav-item ${isActive ? 'active' : ''}`}
              >
                <PieChart size={17} />
                <span>Profit Analysis</span>
              </NavLink>

              <NavLink
                to="/owner/staff"
                className={({ isActive }) => `owner-nav-item ${isActive ? 'active' : ''}`}
              >
                <Users size={17} />
                <span>Staff Management</span>
              </NavLink>

              <NavLink
                to="/owner/reports"
                className={({ isActive }) => `owner-nav-item ${isActive ? 'active' : ''}`}
              >
                <BarChart3 size={17} />
                <span>Reports</span>
              </NavLink>

              <NavLink
                to="/owner/billing-performance"
                className={({ isActive }) => `owner-nav-item ${isActive ? 'active' : ''}`}
              >
                <Layers size={17} />
                <span>Billing Performance</span>
              </NavLink>

              <NavLink
                to="/hotel/subscription"
                className={({ isActive }) => `owner-nav-item ${isActive ? 'active' : ''}`}
              >
                <ShieldCheck size={17} />
                <span>Subscriptions</span>
              </NavLink>

              <div
                style={{
                  fontSize: '0.66rem',
                  fontWeight: 700,
                  color: '#71717A',
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  padding: '16px 12px 8px',
                }}
              >
                Preferences
              </div>

              <NavLink
                to="/owner/settings"
                className={({ isActive }) => `owner-nav-item ${isActive ? 'active' : ''}`}
              >
                <SettingsIcon size={17} />
                <span>Settings & Themes</span>
              </NavLink>
            </nav>
          </div>
        </div>

        {/* Bottom Return Button to Branch POS */}
        <div style={{ padding: '16px 14px', borderTop: '1px solid #27272A' }}>
          <button
            type="button"
            onClick={() => navigate(`/${returnIndustry}/dashboard`)}
            style={{
              width: '100%',
              padding: '10px 14px',
              borderRadius: '8px',
              background: '#27272A',
              color: '#FEF3C7',
              border: '1px solid #3F3F46',
              fontSize: '0.82rem',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = '#D97706';
              e.currentTarget.style.color = '#FFFFFF';
              e.currentTarget.style.borderColor = '#D97706';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = '#27272A';
              e.currentTarget.style.color = '#FEF3C7';
              e.currentTarget.style.borderColor = '#3F3F46';
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Building2 size={16} />
              <span>Open {returnIndustry.toUpperCase()} Billing</span>
            </span>
            <ExternalLink size={14} />
          </button>
        </div>
      </aside>

      {/* 2. MAIN CONTENT AREA WITH OWNER TOPBAR */}
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        {/* Top Navbar */}
        <header
          style={{
            height: '60px',
            backgroundColor: '#FFFFFF',
            borderBottom: '1px solid #E2E8F0',
            padding: '0 32px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            position: 'sticky',
            top: 0,
            zIndex: 30,
          }}
        >
          {/* Left Title */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0F172A' }}>
              Owner Administration Panel
            </span>
            <span
              style={{
                fontSize: '0.72rem',
                fontWeight: 700,
                color: '#92400E',
                background: '#FEF3C7',
                border: '1px solid #FCD34D',
                padding: '3px 9px',
                borderRadius: '6px',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
              }}
            >
              Multi-Branch Central
            </span>
          </div>

          {/* Right Controls */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <button
              type="button"
              onClick={() => navigate('/owner/branches')}
              style={{
                background: '#FFFBEB',
                color: '#92400E',
                border: '1px solid #FDE68A',
                padding: '6px 12px',
                borderRadius: '8px',
                fontSize: '0.80rem',
                fontWeight: 650,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#FEF3C7';
                e.currentTarget.style.borderColor = '#FCD34D';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#FFFBEB';
                e.currentTarget.style.borderColor = '#FDE68A';
              }}
            >
              <GitBranch size={13} color="#D97706" />
              <span>Branch Hub</span>
            </button>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '5px 12px',
                borderRadius: '8px',
                background: '#F8FAFC',
                border: '1px solid #E2E8F0',
              }}
            >
              <div
                style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '50%',
                  background: '#FEF3C7',
                  color: '#B45309',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                }}
              >
                <UserIcon size={14} />
              </div>
              <div>
                <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#1E293B', lineHeight: 1.1 }}>
                  {displayName} (Owner)
                </div>
                <div style={{ fontSize: '0.68rem', color: '#64748B' }}>Business Owner</div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSignOut}
              title="Logout"
              style={{
                background: 'none',
                border: '1px solid #E2E8F0',
                padding: '6px 10px',
                borderRadius: '8px',
                color: '#64748B',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '0.80rem',
                fontWeight: 600,
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#FEF2F2';
                e.currentTarget.style.color = '#DC2626';
                e.currentTarget.style.borderColor = '#FCA5A5';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'transparent';
                e.currentTarget.style.color = '#64748B';
                e.currentTarget.style.borderColor = '#E2E8F0';
              }}
            >
              <LogOut size={14} />
              <span>Logout</span>
            </button>
          </div>
        </header>

        {/* Content Outlet */}
        <main style={{ flex: 1 }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
};
