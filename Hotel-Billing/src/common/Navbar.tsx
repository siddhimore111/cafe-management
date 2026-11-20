import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { isOwnerUser } from '../routes/OwnerGuard';
import { branchService } from '../services/branchService';
import { CafeBranch } from '../types';
import { useIndustry } from '../context/IndustryContext';
import { cafeService } from '../services/cafeService';
import { CafeTable, CafeMenuItem, CafeOrder, CafeBill } from '../types';
import { useCafeLanguage } from '../cafe/useCafeLanguage';
import { CafeLanguageSelector } from '../cafe/components/CafeLanguageSelector';
import {
  LogOut,
  Search,
  Bell,
  ChevronDown,
  Settings,
  Grid,
  Coffee,
  Flame,
  CreditCard,
  X,
  AlertCircle,
  Building2,
  UtensilsCrossed,
  Menu,
} from 'lucide-react';

interface NotificationItem {
  id: string;
  title: string;
  description: string;
  time: string;
  type: 'urgent' | 'info' | 'warning';
  route: string;
}

export const Navbar: React.FC = () => {
  const { user, business, logout } = useAuth();
  const { activeIndustryCode } = useIndustry();
  const { language, t, tr } = useCafeLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const isOwner = isOwnerUser(user);
  const isAdminPage = location.pathname.startsWith('/owner') || location.pathname.startsWith('/admin') || location.pathname.includes('/plans');

  // Active Dropdown States
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const { selectedBranchId, setSelectedBranchId } = useAuth();
  const [branches, setBranches] = useState<CafeBranch[]>([]);
  const [isBranchDropdownOpen, setIsBranchDropdownOpen] = useState(false);
  const [branchNameFallback, setBranchNameFallback] = useState<string>('');

  // Real data for search & notifications
  const [tables, setTables] = useState<CafeTable[]>([]);
  const [menuItems, setMenuItems] = useState<CafeMenuItem[]>([]);
  const [orders, setOrders] = useState<CafeOrder[]>([]);
  const [bills, setBills] = useState<CafeBill[]>([]);

  // Refs for click outside
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const notificationRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (searchContainerRef.current && !searchContainerRef.current.contains(target)) {
        setIsSearchOpen(false);
      }
      if (notificationRef.current && !notificationRef.current.contains(target)) {
        setIsNotificationsOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(target)) {
        setIsProfileOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Load real cafe data when in CAFE mode
  const loadData = async () => {
    try {
      const bRes = await branchService.getBranches(business?.id || 1);
      if (bRes?.data && bRes.data.length > 0) {
        let branchList = bRes.data;
        const rawDel = typeof localStorage !== 'undefined' ? localStorage.getItem('ajalkar_cafe_deleted_branch_ids') : null;
        if (rawDel) {
          try {
            const delIds = JSON.parse(rawDel);
            if (Array.isArray(delIds)) {
              branchList = branchList.filter((b: any) => !delIds.includes(b.id));
            }
          } catch {}
        }
        setBranches(branchList);
        if (selectedBranchId && !branchList.some((b: any) => b.id === selectedBranchId)) {
          const fallbackId = user?.branchId || 1;
          setSelectedBranchId(fallbackId);
          if (typeof localStorage !== 'undefined') {
            localStorage.setItem('ajalkar_selected_branch_id', String(fallbackId));
          }
        }
      } else {
        const rawLocal = typeof localStorage !== 'undefined' ? localStorage.getItem('ajalkar_cafe_branches') : null;
        if (rawLocal) {
          try {
            const parsed = JSON.parse(rawLocal);
            if (Array.isArray(parsed) && parsed.length > 0) {
              setBranches(parsed);
            }
          } catch {}
        }
      }
    } catch (e) {
      const rawLocal = typeof localStorage !== 'undefined' ? localStorage.getItem('ajalkar_cafe_branches') : null;
      if (rawLocal) {
        try {
          const parsed = JSON.parse(rawLocal);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setBranches(parsed);
          }
        } catch {}
      }
    }

    const effBranchId = user?.branchId || selectedBranchId;
    if (effBranchId) {
      try {
        const statusRes = await branchService.getBranchStatus(Number(effBranchId), business?.id || 1);
        if (statusRes?.data?.branchName) {
          setBranchNameFallback(statusRes.data.branchName);
        }
      } catch {}
    }
    if (activeIndustryCode === 'CAFE') {
      try {
        const [t, m, o, b] = await Promise.all([
          cafeService.getTables(1),
          cafeService.getMenuItems(1),
          cafeService.getOrders(1),
          cafeService.getBills(),
        ]);
        setTables(t);
        setMenuItems(m);
        setOrders(o);
        setBills(b);
      } catch {
        // Fallback gracefully without throwing
      }
    }
  };

  useEffect(() => {
    loadData();
    const refresh = () => loadData();
    window.addEventListener('cafe_data_updated', refresh);
    return () => window.removeEventListener('cafe_data_updated', refresh);
  }, [activeIndustryCode]);

  // Format roles gracefully (e.g. 'ROLE_OWNER' -> 'Owner', 'ROLE_ADMIN' -> 'Administrator')
  const formatRole = (role?: string) => {
    if (!role) return 'Owner';
    const clean = role.replace('ROLE_', '');
    if (clean.toLowerCase() === 'owner') return 'Owner';
    if (clean.toLowerCase() === 'admin') return 'Administrator';
    if (clean.toLowerCase() === 'manager') return 'Manager';
    if (clean.toLowerCase() === 'staff') return 'Staff';
    return clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase();
  };

  const isMess = activeIndustryCode === 'MESS';
  const isCafe = activeIndustryCode === 'CAFE';
  const isHotel = activeIndustryCode === 'HOTEL';

  const defaultName = isMess ? 'MK Mess' : isCafe ? 'MG Cafe' : 'Grand Hotel & Restaurant';

  const getDisplayName = () => {
    if (business?.name) {
      if (isHotel && business.name.toLowerCase().includes('mess')) {
        return business.name.replace(/mess/gi, 'Hotel & Restaurant');
      }
      if (isMess && business.name.toLowerCase().includes('hotel')) {
        return business.name.replace(/hotel/gi, 'Mess');
      }
      return business.name;
    }
    if (user?.fullName) return user.fullName;
    return defaultName;
  };

  const displayName = getDisplayName();
  const roleTitle = formatRole(user?.roles?.[0]);
  const avatarLetter = (displayName || (isCafe ? 'M' : isMess ? 'M' : 'H')).trim().charAt(0).toUpperCase();



  // Generate real notifications based on active application state
  const notifications: NotificationItem[] = useMemo(() => {
    if (activeIndustryCode === 'CAFE') {
      const items: NotificationItem[] = [];

      // 1. Tables awaiting bill settlement
      tables
        .filter((t) => t.status === 'BILLING')
        .forEach((t) => {
          items.push({
            id: `bill-${t.id}`,
            title: `Table ${t.tableNumber} Requested Bill`,
            description: `Guests are ready to pay. Order ${t.currentOrderNumber || ''}`,
            time: 'Just now',
            type: 'urgent',
            route: '/cafe/payments',
          });
        });

      // 2. Kitchen orders in preparation
      orders
        .filter((o) => o.status === 'PREPARING')
        .slice(0, 3)
        .forEach((o) => {
          items.push({
            id: `prep-${o.id}`,
            title: `Order ${o.orderNumber} in Kitchen`,
            description: `${o.tableNumber ? `Table ${o.tableNumber}` : o.orderType} · ${o.items?.length || 0} items preparing`,
            time: 'In Progress',
            type: 'info',
            route: '/cafe/kitchen',
          });
        });

      // 3. Sold out items alert
      menuItems
        .filter((m) => !m.available)
        .slice(0, 2)
        .forEach((m) => {
          items.push({
            id: `stock-${m.id}`,
            title: `${m.itemName} is Sold Out`,
            description: 'Item is marked out of stock in POS menu',
            time: 'Stock alert',
            type: 'warning',
            route: '/cafe/menu',
          });
        });

      // 4. Pending payment bills (BILL_REQUESTED)
      bills
        .filter((b) => b.status === 'BILL_REQUESTED')
        .slice(0, 2)
        .forEach((b) => {
          items.push({
            id: `pending-bill-${b.id}`,
            title: `Pending Bill ₹${b.grandTotal.toFixed(2)}`,
            description: `Bill ${b.billNumber} (${b.tableNumber ? `Table ${b.tableNumber}` : 'Takeaway'})`,
            time: 'Unpaid',
            type: 'urgent',
            route: '/cafe/payments',
          });
        });

      return items;
    }

    // Default notifications for other industries
    return [
      {
        id: 'sys-1',
        title: 'System Operational',
        description: `Logged in as ${roleTitle} (${displayName})`,
        time: 'Active',
        type: 'info',
        route: activeIndustryCode === 'HOTEL' ? '/hotel/dashboard' : '/mess/dashboard',
      },
    ];
  }, [activeIndustryCode, tables, orders, menuItems, bills, roleTitle, displayName]);

  // Real search results across modules & records
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return null;

    const results: { category: string; icon: React.ReactNode; label: string; sublabel: string; route: string }[] = [];

    // System Navigation modules
    const navModules = [
      { label: 'Cafe Overview', sublabel: 'Dashboard & live floor metrics', route: '/cafe/dashboard', industry: 'CAFE', icon: <Coffee size={14} /> },
      { label: 'Floor Table Layout', sublabel: 'Seating, sections & table management', route: '/cafe/tables', industry: 'CAFE', icon: <Grid size={14} /> },
      { label: 'Live POS Billing', sublabel: 'New order, cart & table ordering', route: '/cafe/pos', industry: 'CAFE', icon: <Coffee size={14} /> },
      { label: 'Menu & Pricing', sublabel: 'Dishes, drinks, pricing & availability', route: '/cafe/menu', industry: 'CAFE', icon: <Coffee size={14} /> },
      { label: 'Kitchen / KOT', sublabel: 'Live kitchen tickets & slip printing', route: '/cafe/kitchen', industry: 'CAFE', icon: <Flame size={14} /> },
      { label: 'Cafe Payments', sublabel: 'Settlement, invoices & payment logs', route: '/cafe/payments', industry: 'CAFE', icon: <CreditCard size={14} /> },
      { label: 'Cafe Reports', sublabel: 'Sales, GST, Z-Report & analytics', route: '/cafe/reports', industry: 'CAFE', icon: <Building2 size={14} /> },
      { label: 'Cafe Settings', sublabel: 'Taxes, receipt printer & floor setup', route: '/cafe/settings', industry: 'CAFE', icon: <Settings size={14} /> },
      { label: 'Hotel Overview', sublabel: 'Hotel rooms & occupancy', route: '/hotel/dashboard', industry: 'HOTEL', icon: <Building2 size={14} /> },
      { label: 'Bookings & Check-in', sublabel: 'Guest bookings & calendar', route: '/hotel/bookings', industry: 'HOTEL', icon: <Building2 size={14} /> },
      { label: 'Mess Dashboard', sublabel: 'Mess subscriptions & meals', route: '/mess/dashboard', industry: 'MESS', icon: <UtensilsCrossed size={14} /> },
    ];

    navModules
      .filter((m) => (!activeIndustryCode || m.industry === activeIndustryCode) && (m.label.toLowerCase().includes(q) || m.sublabel.toLowerCase().includes(q)))
      .forEach((m) => {
        results.push({
          category: 'Modules',
          icon: m.icon,
          label: m.label,
          sublabel: m.sublabel,
          route: m.route,
        });
      });

    // Real Cafe Tables
    if (activeIndustryCode === 'CAFE') {
      tables
        .filter((t) => t.tableNumber.toLowerCase().includes(q) || t.section?.toLowerCase().includes(q) || t.status.toLowerCase().includes(q))
        .slice(0, 4)
        .forEach((t) => {
          results.push({
            category: 'Tables',
            icon: <Grid size={14} />,
            label: `Table ${t.tableNumber}`,
            sublabel: `${t.section} · ${t.seatingCapacity} Seats · Status: ${t.status}`,
            route: '/cafe/tables',
          });
        });

      // Real Menu Items
      menuItems
        .filter((m) => m.itemName.toLowerCase().includes(q) || m.categoryName.toLowerCase().includes(q))
        .slice(0, 5)
        .forEach((m) => {
          results.push({
            category: 'Menu Items',
            icon: <Coffee size={14} />,
            label: m.itemName,
            sublabel: `${m.categoryName} · ₹${m.price.toFixed(2)} · ${m.available ? 'Available' : 'Sold Out'}`,
            route: '/cafe/pos',
          });
        });

      // Real Orders
      orders
        .filter((o) => o.orderNumber.toLowerCase().includes(q) || (o.tableNumber && o.tableNumber.toLowerCase().includes(q)))
        .slice(0, 3)
        .forEach((o) => {
          results.push({
            category: 'Orders',
            icon: <Flame size={14} />,
            label: `Order ${o.orderNumber}`,
            sublabel: `${o.tableNumber ? `Table ${o.tableNumber}` : o.orderType} · Status: ${o.status} · ₹${o.totalAmount || o.subtotal}`,
            route: '/cafe/kitchen',
          });
        });
    }

    return results;
  }, [searchQuery, activeIndustryCode, tables, menuItems, orders]);

  const handleSelectSearchResult = (route: string) => {
    setIsSearchOpen(false);
    setSearchQuery('');
    navigate(route);
  };

  const getNavbarTheme = () => {
    const placeholder =
      activeIndustryCode === 'MESS'
        ? tr('Search members, meals, invoices, pages...')
        : activeIndustryCode === 'CAFE'
        ? tr('Search tables, menu items, orders, modules...')
        : tr('Search rooms, bookings, guests, invoices...');

    return {
      bg: '#FFFFFF',
      border: 'var(--border-default, #E9E9E7)',
      searchBg: 'var(--bg-secondary, #F7F7F5)',
      searchBorder: 'var(--border-default, #E9E9E7)',
      searchPlaceholder: placeholder,
      searchColor: 'var(--text-primary, #37352F)',
      chipBg: '#FFFFFF',
      chipBorder: 'var(--border-default, #E9E9E7)',
      chipText: 'var(--text-primary, #37352F)',
      bellBg: '#FFFFFF',
      bellBorder: 'var(--border-default, #E9E9E7)',
      bellColor: 'var(--text-secondary, #787774)',
      badgeBg: 'var(--primary, #3366CC)',
      badgeText: '#FFFFFF',
      avatarBg: 'var(--primary, #3366CC)',
      avatarText: '#FFFFFF',
      avatarBorder: '1.5px solid rgba(51, 102, 204, 0.3)',
      profileBg: '#FFFFFF',
      profileBorder: 'var(--border-default, #E9E9E7)',
      businessColor: 'var(--text-primary, #37352F)',
      roleColor: 'var(--text-secondary, #787774)',
    };
  };

  const navTheme = getNavbarTheme();

  const handleSignOut = () => {
    setIsProfileOpen(false);
    const ind = (
      activeIndustryCode ||
      business?.industryType ||
      (window.location.pathname.startsWith('/cafe') ? 'CAFE' : window.location.pathname.startsWith('/mess') ? 'MESS' : 'HOTEL')
    ).toLowerCase();
    logout();
    navigate(`/login?industry=${ind}`, { replace: true });
  };

  // Resolve current active branch name
  const effectiveBranchId = selectedBranchId || user?.branchId;
  const activeBranch =
    branches.find((b) => b.id === effectiveBranchId) ||
    branches.find((b) => b.id === user?.branchId) ||
    (typeof window !== 'undefined'
      ? (() => {
          try {
            const raw = localStorage.getItem('ajalkar_cafe_branches');
            if (raw) {
              const parsed = JSON.parse(raw);
              if (Array.isArray(parsed)) {
                return parsed.find((b: any) => b.id === effectiveBranchId || b.id === user?.branchId);
              }
            }
          } catch {}
          return null;
        })()
      : null);

  const displayBranchName =
    activeBranch?.branchName ||
    user?.branchName ||
    branchNameFallback ||
    (typeof window !== 'undefined' ? localStorage.getItem('ajalkar_branch_name') : null) ||
    (user?.branchId ? `Branch #${user.branchId}` : 'Main Branch');

  return (
    <header
      className="top-navbar no-print"
      style={{
        backgroundColor: navTheme.bg,
        borderBottom: `1px solid ${navTheme.border}`,
        boxShadow: 'var(--shadow-xs, 0 1px 2px rgba(15, 15, 15, 0.04))',
        height: '56px',
        padding: '0 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky',
        top: 0,
        zIndex: 30,
      }}
    >
      {/* 1. LEFT SIDE: Functional Search Input with live dropdown */}
      <div className="navbar-left" style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
        <button
          type="button"
          className="mobile-nav-toggle btn-icon"
          onClick={() => window.dispatchEvent(new CustomEvent('toggle_mobile_sidebar'))}
          style={{
            background: navTheme.chipBg,
            border: `1px solid ${navTheme.chipBorder}`,
            color: navTheme.chipText,
            cursor: 'pointer',
            padding: '7px',
            borderRadius: '8px',
            display: 'none',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
          aria-label="Toggle navigation menu"
        >
          <Menu size={20} />
        </button>
        <div ref={searchContainerRef} style={{ position: 'relative', width: '100%', maxWidth: '360px', minWidth: '0' }}>
          <Search
            size={17}
            color={navTheme.chipText}
            style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setIsSearchOpen(true);
            }}
            onFocus={() => {
              if (searchQuery.trim()) setIsSearchOpen(true);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setIsSearchOpen(false);
            }}
            placeholder={navTheme.searchPlaceholder}
            style={{
              width: '100%',
              padding: '9px 34px 9px 38px',
              borderRadius: '10px',
              border: `1.5px solid ${navTheme.searchBorder}`,
              background: navTheme.searchBg,
              fontSize: '0.84rem',
              fontWeight: 500,
              color: navTheme.searchColor,
              outline: 'none',
              transition: 'all 0.15s ease',
              boxSizing: 'border-box',
            }}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setIsSearchOpen(false);
              }}
              style={{
                position: 'absolute',
                right: '10px',
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: navTheme.chipText,
                padding: 0,
                display: 'flex',
              }}
              title="Clear search"
            >
              <X size={15} />
            </button>
          )}

          {/* Search Dropdown Results */}
          {isSearchOpen && searchResults !== null && (
            <div
              style={{
                position: 'absolute',
                top: 'calc(100% + 6px)',
                left: 0,
                right: 0,
                backgroundColor: '#FFFFFF',
                borderRadius: '12px',
                border: '1px solid #E2E8F0',
                boxShadow: '0 10px 25px rgba(0, 0, 0, 0.12)',
                zIndex: 100,
                maxHeight: '380px',
                overflowY: 'auto',
                padding: '8px 0',
              }}
            >
              {searchResults.length === 0 ? (
                <div style={{ padding: '18px 16px', textAlign: 'center', color: '#64748B', fontSize: '0.85rem' }}>
                  No records or pages match "{searchQuery}"
                </div>
              ) : (
                searchResults.map((item, index) => (
                  <div
                    key={`${item.category}-${index}`}
                    onClick={() => handleSelectSearchResult(item.route)}
                    style={{
                      padding: '10px 16px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      cursor: 'pointer',
                      borderBottom: index < searchResults.length - 1 ? '1px solid #F1F5F9' : 'none',
                      transition: 'background-color 0.15s ease',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#F8FAFC')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#FFFFFF')}
                  >
                    <div
                      style={{
                        width: '28px',
                        height: '28px',
                        borderRadius: '6px',
                        backgroundColor: navTheme.chipBg,
                        color: navTheme.chipText,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {item.icon}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ fontWeight: 700, fontSize: '0.86rem', color: '#0F172A' }}>
                          {item.label}
                        </div>
                        <span
                          style={{
                            fontSize: '0.68rem',
                            padding: '2px 6px',
                            borderRadius: '4px',
                            background: '#F1F5F9',
                            color: '#64748B',
                            fontWeight: 600,
                          }}
                        >
                          {item.category}
                        </span>
                      </div>
                      <div
                        style={{
                          fontSize: '0.74rem',
                          color: '#64748B',
                          marginTop: '1px',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {item.sublabel}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* 2. RIGHT SIDE: Top Badges, Dropdowns, Bell, Profile box, Logout (Image 1 reference) */}
      <div className="navbar-right" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        {/* Trial Pill (Visible strictly on Admin / Plans pages for Main Branch Admin) */}
        {isAdminPage && isOwner && (effectiveBranchId === 1 || !user?.branchId) && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              background: '#FEF3C7',
              border: '1px solid #FDE68A',
              padding: '5px 10px',
              borderRadius: '8px',
              fontSize: '0.78rem',
              fontWeight: 600,
              color: '#92400E',
            }}
          >
            <span style={{ color: '#D97706' }}>⚡</span>
            <span>28 Days Free Trial • 21 Days Left</span>
            <button
              type="button"
              onClick={() => navigate(activeIndustryCode === 'CAFE' ? '/cafe/plans' : activeIndustryCode === 'MESS' ? '/mess/plans-pricing' : '/hotel/plans')}
              style={{
                background: '#D97706',
                color: '#FFFFFF',
                border: 'none',
                padding: '2px 7px',
                borderRadius: '5px',
                fontSize: '0.70rem',
                fontWeight: 700,
                cursor: 'pointer',
                marginLeft: '2px',
              }}
            >
              Renew
            </button>
          </div>
        )}

        {/* Branch Switcher (Owner can switch, Branch account locked to outlet) */}
        <div style={{ position: 'relative' }}>
          {isOwner ? (
            <button
              type="button"
              onClick={() => setIsBranchDropdownOpen(!isBranchDropdownOpen)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                background: '#FEF3C7',
                border: '1px solid #FCD34D',
                padding: '6px 11px',
                borderRadius: '8px',
                fontSize: '0.78rem',
                fontWeight: 700,
                color: '#92400E',
                cursor: 'pointer',
              }}
            >
              <Building2 size={13} color="#D97706" />
              <span>{displayBranchName}</span>
              <ChevronDown size={12} color="#92400E" />
            </button>
          ) : (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                background: '#F1F5F9',
                border: '1px solid #CBD5E1',
                padding: '6px 11px',
                borderRadius: '8px',
                fontSize: '0.78rem',
                fontWeight: 700,
                color: '#334155',
                cursor: 'default',
              }}
            >
              <Building2 size={13} color="#64748B" />
              <span>{displayBranchName}</span>
            </div>
          )}
          {isOwner && isBranchDropdownOpen && (
            <div
              style={{
                position: 'absolute',
                top: 'calc(100% + 6px)',
                right: 0,
                background: '#FFFFFF',
                borderRadius: '10px',
                border: '1px solid #E2E8F0',
                boxShadow: '0 10px 25px rgba(0,0,0,0.12)',
                width: '220px',
                zIndex: 100,
                overflow: 'hidden',
              }}
            >
              <div style={{ padding: '8px 12px', background: '#F8FAFC', borderBottom: '1px solid #E2E8F0', fontSize: '0.72rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>
                Select Active Outlet
              </div>
              <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
                {branches.length === 0 ? (
                  <div style={{ padding: '10px 12px', fontSize: '0.80rem', color: '#64748B' }}>
                    Main Branch (Default)
                  </div>
                ) : (
                  branches.map((b) => {
                    const isInactive = b.status === 'INACTIVE';
                    return (
                      <div
                        key={b.id}
                        onClick={() => {
                          if (isInactive) return;
                          localStorage.setItem('ajalkar_selected_branch_id', String(b.id));
                          setSelectedBranchId(b.id);
                          setIsBranchDropdownOpen(false);
                          window.dispatchEvent(new CustomEvent('cafe_branch_changed', { detail: { branchId: b.id } }));
                          window.dispatchEvent(new Event('cafe_data_updated'));
                          if (window.location.pathname.startsWith('/owner')) {
                            navigate('/cafe/dashboard');
                          } else {
                            window.location.reload();
                          }
                        }}
                        style={{
                          padding: '9px 12px',
                          cursor: isInactive ? 'not-allowed' : 'pointer',
                          fontSize: '0.82rem',
                          fontWeight: selectedBranchId === b.id ? 700 : 500,
                          color: isInactive ? '#94A3B8' : selectedBranchId === b.id ? '#2563EB' : '#1E293B',
                          background: selectedBranchId === b.id ? '#EFF6FF' : 'transparent',
                          opacity: isInactive ? 0.6 : 1,
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                        }}
                        onMouseEnter={(e) => { if (!isInactive) e.currentTarget.style.backgroundColor = '#F8FAFC'; }}
                        onMouseLeave={(e) => { if (!isInactive) e.currentTarget.style.backgroundColor = selectedBranchId === b.id ? '#EFF6FF' : 'transparent'; }}
                      >
                        <span style={{ textDecoration: isInactive ? 'line-through' : 'none' }}>
                          {b.branchName} {isInactive && <span style={{ fontSize: '0.68rem', color: '#DC2626', fontWeight: 700, marginLeft: '4px' }}>(Deactivated)</span>}
                        </span>
                        <span style={{ fontSize: '0.70rem', color: '#64748B' }}>{b.city || 'Pune'}</span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {/* Quick Switch to Cafe POS if on Hotel or other mode */}
        {activeIndustryCode !== 'CAFE' && (
          <button
            type="button"
            onClick={() => {
              localStorage.setItem('ajalkar_industry', 'CAFE');
              window.location.href = '/cafe/dashboard';
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              borderRadius: '8px',
              background: '#C18553',
              color: '#FFFFFF',
              border: 'none',
              fontSize: '0.78rem',
              fontWeight: 750,
              cursor: 'pointer',
              boxShadow: '0 1px 3px rgba(193, 133, 83, 0.35)',
              whiteSpace: 'nowrap',
            }}
            title="Open Cafe POS & Operations"
          >
            <Coffee size={14} />
            <span>Open Cafe Web</span>
          </button>
        )}

        {/* Global Interface Language Selector */}
        <CafeLanguageSelector variant="compact" />

        {/* Current Date Display */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            background: '#FFFFFF',
            border: '1px solid #E2E8F0',
            padding: '6px 10px',
            borderRadius: '8px',
            fontSize: '0.78rem',
            fontWeight: 600,
            color: '#475569',
          }}
        >
          <span>{new Date().toLocaleDateString(language === 'Hindi' ? 'hi-IN' : language === 'Marathi' ? 'mr-IN' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</span>
        </div>

        {/* Notifications Icon with count & panel */}
        <div ref={notificationRef} style={{ position: 'relative' }}>
          <div
            onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
            style={{
              position: 'relative',
              width: '38px',
              height: '38px',
              borderRadius: '10px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              background: navTheme.bellBg,
              border: `1.5px solid ${navTheme.bellBorder}`,
              boxShadow: '0 1px 3px rgba(0, 0, 0, 0.03)',
              transition: 'all 0.15s ease',
            }}
            title="Notifications"
          >
            <Bell size={18} color={navTheme.bellColor} />
            {notifications.length > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: '-4px',
                  right: '-4px',
                  width: '18px',
                  height: '18px',
                  borderRadius: '50%',
                  background: navTheme.badgeBg,
                  color: navTheme.badgeText,
                  fontSize: '0.72rem',
                  fontWeight: 900,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
                }}
              >
                {notifications.length}
              </span>
            )}
          </div>

          {/* Notifications Panel */}
          {isNotificationsOpen && (
            <div
              style={{
                position: 'absolute',
                top: 'calc(100% + 8px)',
                right: 0,
                backgroundColor: '#FFFFFF',
                borderRadius: '14px',
                border: '1px solid #E2E8F0',
                boxShadow: '0 12px 30px rgba(0, 0, 0, 0.15)',
                width: '340px',
                zIndex: 100,
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  padding: '14px 18px',
                  borderBottom: '1px solid #E2E8F0',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  backgroundColor: '#FAFAF9',
                }}
              >
                <div style={{ fontWeight: 800, fontSize: '0.92rem', color: '#1E293B' }}>
                  {tr('Notifications')} ({notifications.length})
                </div>
                <span style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>
                  {t.nav?.liveSystemEvents || tr('Live System Events')}
                </span>
              </div>

              <div style={{ maxHeight: '340px', overflowY: 'auto' }}>
                {notifications.length === 0 ? (
                  <div style={{ padding: '28px 16px', textAlign: 'center', color: '#64748B', fontSize: '0.85rem' }}>
                    <div style={{ fontSize: '1.4rem', marginBottom: '6px' }}>✓</div>
                    {t.nav?.noAlerts || tr('All caught up! No pending alerts.')}
                  </div>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      onClick={() => {
                        setIsNotificationsOpen(false);
                        navigate(n.route);
                      }}
                      style={{
                        padding: '12px 16px',
                        borderBottom: '1px solid #F1F5F9',
                        cursor: 'pointer',
                        display: 'flex',
                        gap: '12px',
                        alignItems: 'flex-start',
                        transition: 'background-color 0.15s ease',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#F8FAFC')}
                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#FFFFFF')}
                    >
                      <div
                        style={{
                          width: '8px',
                          height: '8px',
                          borderRadius: '50%',
                          backgroundColor:
                            n.type === 'urgent' ? '#EF4444' : n.type === 'warning' ? '#F59E0B' : '#3B82F6',
                          marginTop: '6px',
                          flexShrink: 0,
                        }}
                      />
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontWeight: 750, fontSize: '0.84rem', color: '#0F172A' }}>
                            {n.title}
                          </span>
                          <span style={{ fontSize: '0.7rem', color: '#94A3B8' }}>{n.time}</span>
                        </div>
                        <p style={{ margin: '2px 0 0', fontSize: '0.76rem', color: '#64748B' }}>
                          {n.description}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User / Profile Box & Dropdown */}
        <div ref={profileRef} style={{ position: 'relative' }}>
          <button
            type="button"
            onClick={() => setIsProfileOpen(!isProfileOpen)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '3px 10px 3px 4px',
              borderRadius: '10px',
              cursor: 'pointer',
              background: isProfileOpen ? '#F8FAFC' : navTheme.profileBg,
              border: `1.5px solid ${isProfileOpen ? 'var(--primary, #3366CC)' : navTheme.profileBorder}`,
              boxShadow: isProfileOpen ? '0 0 0 2px rgba(51, 102, 204, 0.12)' : '0 1px 3px rgba(0, 0, 0, 0.03)',
              transition: 'all 0.15s cubic-bezier(0.4, 0, 0.2, 1)',
              outline: 'none',
            }}
            onMouseEnter={(e) => {
              if (!isProfileOpen) {
                e.currentTarget.style.backgroundColor = '#F8FAFC';
                e.currentTarget.style.borderColor = '#CBD5E1';
              }
            }}
            onMouseLeave={(e) => {
              if (!isProfileOpen) {
                e.currentTarget.style.backgroundColor = navTheme.profileBg;
                e.currentTarget.style.borderColor = navTheme.profileBorder;
              }
            }}
            title={`${displayName} (${roleTitle})`}
            aria-expanded={isProfileOpen}
            aria-haspopup="menu"
          >
            {/* Avatar Initial */}
            <div
              style={{
                width: '30px',
                height: '30px',
                borderRadius: '50%',
                backgroundColor: navTheme.avatarBg,
                color: navTheme.avatarText,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800,
                fontSize: '0.86rem',
                border: navTheme.avatarBorder,
                boxShadow: '0 1px 2px rgba(0, 0, 0, 0.08)',
                flexShrink: 0,
              }}
            >
              {avatarLetter}
            </div>

            {/* Single Line Label: Name + Role Badge + Animated Chevron */}
            <div
              className="navbar-user-meta"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                whiteSpace: 'nowrap',
                lineHeight: 1,
              }}
            >
              <span
                style={{
                  fontSize: '0.84rem',
                  fontWeight: 700,
                  color: navTheme.businessColor,
                  letterSpacing: '-0.01em',
                  maxWidth: '170px',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {displayName}
              </span>
              <span
                style={{
                  fontSize: '0.68rem',
                  fontWeight: 600,
                  color: '#64748B',
                  background: '#F1F5F9',
                  border: '1px solid #E2E8F0',
                  padding: '2px 7px',
                  borderRadius: '6px',
                  letterSpacing: '0.01em',
                  lineHeight: '1.2',
                }}
              >
                {roleTitle}
              </span>
              <ChevronDown
                size={13}
                color="#64748B"
                style={{
                  transition: 'transform 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                  transform: isProfileOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                  flexShrink: 0,
                }}
              />
            </div>
          </button>

          {/* Profile Menu Dropdown */}
          {isProfileOpen && (
            <div
              style={{
                position: 'absolute',
                top: 'calc(100% + 8px)',
                right: 0,
                backgroundColor: '#FFFFFF',
                borderRadius: '14px',
                border: '1px solid #E2E8F0',
                boxShadow: '0 12px 30px rgba(0, 0, 0, 0.15)',
                width: '280px',
                zIndex: 100,
                padding: '8px 0',
              }}
            >
              <div style={{ padding: '12px 18px', borderBottom: '1px solid #F1F5F9' }}>
                <div style={{ fontWeight: 800, fontSize: '0.94rem', color: '#0F172A' }}>
                  {user?.fullName || displayName}
                </div>
                <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: '2px' }}>
                  {user?.email || (user?.username ? `${user.username}@ajalkar.com` : 'admin@ajalkar.com')}
                </div>
                <div style={{ display: 'inline-block', marginTop: '6px' }}>
                  <span
                    style={{
                      fontSize: '0.7rem',
                      fontWeight: 800,
                      padding: '2px 8px',
                      borderRadius: '999px',
                      background: navTheme.chipBg,
                      color: navTheme.chipText,
                      border: `1px solid ${navTheme.chipBorder}`,
                    }}
                  >
                    {activeIndustryCode} · {roleTitle}
                  </span>
                </div>
              </div>

              <div style={{ padding: '6px 0' }}>
                <button
                  type="button"
                  onClick={() => {
                    setIsProfileOpen(false);
                    localStorage.setItem('ajalkar_industry', 'CAFE');
                    window.location.href = '/cafe/dashboard';
                  }}
                  style={{
                    width: '100%',
                    padding: '10px 18px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    background: 'none',
                    border: 'none',
                    textAlign: 'left',
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    color: '#C18553',
                    cursor: 'pointer',
                    transition: 'background-color 0.15s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#FFFBEB')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                >
                  <Coffee size={16} />
                  <span>{tr('Open Cafe POS & Web')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsProfileOpen(false);
                    navigate(isCafe ? '/cafe/settings' : '/settings');
                  }}
                  style={{
                    width: '100%',
                    padding: '10px 18px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    background: 'none',
                    border: 'none',
                    textAlign: 'left',
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    color: '#334155',
                    cursor: 'pointer',
                    transition: 'background-color 0.15s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#F8FAFC')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                >
                  <Settings size={16} />
                  <span>{t.nav?.settings || tr('Settings')}</span>
                </button>
              </div>

              <div style={{ borderTop: '1px solid #F1F5F9', padding: '6px 0 0' }}>
                <button
                  type="button"
                  onClick={handleSignOut}
                  style={{
                    width: '100%',
                    padding: '10px 18px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    background: 'none',
                    border: 'none',
                    textAlign: 'left',
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    color: '#DC2626',
                    cursor: 'pointer',
                    transition: 'background-color 0.15s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#FEF2F2')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                >
                  <LogOut size={16} />
                  <span>{t.nav?.signOut || tr('Sign Out')}</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Logout Action Button */}
        <button
          onClick={handleSignOut}
          title={t.nav?.signOut || tr('Sign Out')}
          style={{
            background: navTheme.chipBg,
            border: `1.5px solid ${navTheme.chipBorder}`,
            color: navTheme.chipText,
            cursor: 'pointer',
            width: '38px',
            height: '38px',
            borderRadius: '10px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'all 0.15s ease',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.03)',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = '#DC2626';
            e.currentTarget.style.borderColor = '#DC2626';
            e.currentTarget.style.color = '#FFFFFF';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = navTheme.chipBg;
            e.currentTarget.style.borderColor = navTheme.chipBorder;
            e.currentTarget.style.color = navTheme.chipText;
          }}
        >
          <LogOut size={17} />
        </button>
      </div>
    </header>
  );
};


