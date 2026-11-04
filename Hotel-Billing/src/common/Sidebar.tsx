import React, { useState, useEffect } from 'react'; 
import { NavLink, useNavigate } from 'react-router-dom'; 
import { useIndustry } from '../context/IndustryContext'; 
import { useAuth } from '../context/AuthContext';
import { isOwnerUser } from '../routes/OwnerGuard';
import { 
  Building2, 
  UtensilsCrossed, 
  Coffee, 
  LayoutDashboard, 
  BedDouble, 
  CalendarCheck, 
  Users, 
  ScrollText, 
  Clock, 
  Truck, 
  ClipboardList, 
  Grid, 
  ShoppingBag, 
  FileText, 
  Boxes, 
  UserCheck, 
  TruckIcon, 
  CreditCard, 
  BarChart3, 
  BadgeIndianRupee, 
  Crown, 
  ReceiptIndianRupee, 
  ShoppingCart, 
  Settings as SettingsIcon, 
  GitBranch,
  TrendingUp, 
  Flame, 
  X,
  PieChart,
  ShieldCheck,
  Layers,
} from 'lucide-react'; 
import { useCafeLanguage } from '../cafe/useCafeLanguage';
 
export const Sidebar: React.FC = () => { 
  const { activeIndustryCode, selectedIndustry } = useIndustry(); 
  const { user } = useAuth();
  const isOwner = isOwnerUser(user);
  const { language: cafeLang } = useCafeLanguage();
  const [cafeLogo, setCafeLogo] = useState<string | null>(null);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const handleToggle = () => setIsMobileOpen((prev) => !prev);
    const handleClose = () => setIsMobileOpen(false);
    window.addEventListener('toggle_mobile_sidebar', handleToggle);
    window.addEventListener('close_mobile_sidebar', handleClose);
    return () => {
      window.removeEventListener('toggle_mobile_sidebar', handleToggle);
      window.removeEventListener('close_mobile_sidebar', handleClose);
    };
  }, []);

  useEffect(() => {
    const updateLogo = () => {
      try {
        const raw = localStorage.getItem('ajalkar_cafe_settings');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed.settings?.logo) {
            setCafeLogo(parsed.settings.logo);
            return;
          }
        }
      } catch {}
      setCafeLogo(null);
    };

    updateLogo();
    window.addEventListener('cafe_data_updated', updateLogo);
    return () => window.removeEventListener('cafe_data_updated', updateLogo);
  }, []); 
 
  const getIndustryTheme = () => { 
    switch (activeIndustryCode) { 
      case 'HOTEL': 
        return { 
          title: 'Hotel & Restaurant', 
          icon: <Building2 size={20} color="#2563EB" />, 
          accentColor: '#2563EB', 
          badgeClass: 'badge-hotel', 
        }; 
      case 'MESS': 
        return { 
          title: 'Mess Management', 
          icon: <UtensilsCrossed size={20} color="var(--primary, #3366CC)" />, 
          accentColor: 'var(--primary, #3366CC)', 
          badgeClass: 'badge-mess', 
        }; 
      case 'CAFE': 
        return { 
          title: 'Cafe & Bistro', 
          icon: <Coffee size={20} color="#C18553" />, 
          accentColor: '#C18553', 
          badgeClass: 'badge-cafe', 
        }; 
      default: 
        return { 
          title: 'Hospitality App', 
          icon: <Building2 size={20} color="#2563EB" />, 
          accentColor: '#2563EB', 
          badgeClass: 'badge-info', 
        }; 
    } 
  }; 
 
  const theme = getIndustryTheme(); 
 
  return ( 
    <>
      {isMobileOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setIsMobileOpen(false)}
        />
      )}
      <aside className={`sidebar ${isMobileOpen ? 'open' : ''}`}> 
        {/* Workspace Brand Header */} 
        <div
          className="sidebar-header"
          style={{
            padding: '14px 14px 12px',
            borderBottom: '1px solid var(--border-default, #E9E9E7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        > 
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}> 
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                background: activeIndustryCode === 'CAFE' ? '#C18553' : '#2563EB',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                color: '#FFFFFF',
                boxShadow: activeIndustryCode === 'CAFE' ? '0 1px 3px rgba(193, 133, 83, 0.35)' : '0 1px 3px rgba(37, 99, 235, 0.25)',
                overflow: 'hidden',
              }}
            >
              {activeIndustryCode === 'CAFE' && cafeLogo ? (
                <img
                  src={cafeLogo}
                  alt="Ajalkar"
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : activeIndustryCode === 'CAFE' ? (
                <Coffee size={17} color="#FFFFFF" />
              ) : activeIndustryCode === 'MESS' ? (
                <UtensilsCrossed size={17} color="#FFFFFF" />
              ) : (
                <Building2 size={17} color="#FFFFFF" />
              )}
            </div>
            <div style={{ minWidth: 0 }}>
              <h2
                style={{
                  fontSize: '0.98rem',
                  fontWeight: 700,
                  color: 'var(--text-primary, #37352F)',
                  margin: 0,
                  lineHeight: 1.2,
                  letterSpacing: '-0.01em',
                }}
              >
                AJALKAR
              </h2>
              <span
                style={{
                  fontSize: '0.67rem',
                  color: isOwner ? '#2563EB' : 'var(--text-secondary, #787774)',
                  fontWeight: 700,
                  letterSpacing: '0.04em',
                  textTransform: 'uppercase',
                }}
              >
                {activeIndustryCode === 'HOTEL'
                  ? isOwner
                    ? 'Hotel Admin / Owner'
                    : 'Hotel Branch POS'
                  : activeIndustryCode === 'MESS'
                  ? 'Mess & Tiffin'
                  : activeIndustryCode === 'CAFE'
                  ? 'Boutique Café'
                  : selectedIndustry?.name || 'Workspace'}
              </span>
            </div>
          </div>
          <button
            type="button"
            className="mobile-sidebar-close"
            onClick={() => setIsMobileOpen(false)}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--text-secondary, #787774)',
              cursor: 'pointer',
              padding: '4px',
              borderRadius: '4px',
              display: 'none',
              alignItems: 'center',
              justifyContent: 'center',
            }}
            aria-label="Close navigation"
          >
            <X size={16} />
          </button>
        </div> 

        <div className="sidebar-content" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: 'calc(100% - 64px)', overflowY: 'auto' }}> 
        <div> 
          {/* Dynamic Isolated Industry Navigation */} 
          <nav
            className="sidebar-nav"
            onClick={(e) => {
              if ((e.target as HTMLElement).closest('a')) {
                setIsMobileOpen(false);
              }
            }}
            style={{ paddingTop: '8px' }}
          > 
            {/* ================= HOTEL INDUSTRY NAVIGATION ================= */}
            {activeIndustryCode === 'HOTEL' && (
              isOwner ? (
                /* HOTEL OWNER / ADMIN SUITE (Owner Persona) */
                <>
                  <div style={{ fontSize: '0.66rem', fontWeight: 700, color: '#94A3B8', letterSpacing: '0.06em', textTransform: 'uppercase', padding: '10px 14px 4px' }}>
                    Owner Oversight
                  </div>
                  <NavLink to="/owner/dashboard" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                    <LayoutDashboard size={18} /> 
                    <span>Owner Dashboard</span> 
                  </NavLink> 
                  <NavLink to="/owner/branches" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                    <GitBranch size={18} /> 
                    <span>Branch Management</span> 
                  </NavLink> 
                  <NavLink to="/owner/sales" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                    <TrendingUp size={18} /> 
                    <span>Branch-wise Sales</span> 
                  </NavLink> 
                  <NavLink to="/owner/profit-analysis" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                    <PieChart size={18} /> 
                    <span>Profit Analysis</span> 
                  </NavLink> 
                  <NavLink to="/owner/staff" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                    <Users size={18} /> 
                    <span>Staff Directory</span> 
                  </NavLink> 
                  <NavLink to="/owner/reports" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                    <BarChart3 size={18} /> 
                    <span>Consolidated Reports</span> 
                  </NavLink> 
                  <NavLink to="/owner/billing-performance" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                    <Layers size={18} /> 
                    <span>Billing Performance</span> 
                  </NavLink> 

                  <div style={{ fontSize: '0.66rem', fontWeight: 700, color: '#94A3B8', letterSpacing: '0.06em', textTransform: 'uppercase', padding: '16px 14px 4px' }}>
                    License & Config
                  </div>
                  <NavLink to="/hotel/subscription" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                    <ShieldCheck size={18} /> 
                    <span>Subscription & Trial</span> 
                  </NavLink> 
                  <NavLink to="/owner/settings" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                    <SettingsIcon size={18} /> 
                    <span>Owner Settings</span> 
                  </NavLink> 
                </>
              ) : (
                /* STRICT 10 OPERATIONAL MODULES (Branch Persona) */
                <>
                  <div style={{ fontSize: '0.66rem', fontWeight: 700, color: '#94A3B8', letterSpacing: '0.06em', textTransform: 'uppercase', padding: '10px 14px 4px' }}>
                    Branch Operations
                  </div>
                  {/* 1. Hotel Dashboard */}
                  <NavLink to="/hotel/dashboard" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                    <LayoutDashboard size={18} /> 
                    <span>Hotel Dashboard</span> 
                  </NavLink> 
                  {/* 2. KOT Management */}
                  <NavLink to="/hotel/kot" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                    <Flame size={18} /> 
                    <span>KOT Management</span> 
                  </NavLink> 
                  {/* 3. Billing / Invoices */}
                  <NavLink to="/billing" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                    <FileText size={18} /> 
                    <span>Billing / Invoices</span> 
                  </NavLink> 
                  {/* 4. Tables Management */}
                  <NavLink to="/hotel/Tables" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                    <BedDouble size={18} /> 
                    <span>Tables Management</span> 
                  </NavLink> 
                  {/* 5. Payments */}
                  <NavLink to="/payments" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                    <CreditCard size={18} /> 
                    <span>Payments</span> 
                  </NavLink> 
                  {/* 6. Purchase Management */}
                  <NavLink to="/purchase/purchasedashboard" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                    <ShoppingCart size={18} /> 
                    <span>Purchase Management</span> 
                  </NavLink> 
                  {/* 7. Staff Management */}
                  <NavLink to="/hotel/staff" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                    <Users size={18} /> 
                    <span>Staff Management</span> 
                  </NavLink> 
                  {/* 8. Settings */}
                  <NavLink to="/settings" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                    <SettingsIcon size={18} /> 
                    <span>Settings</span> 
                  </NavLink> 
                  {/* 9. Hotel Reports */}
                  <NavLink to="/reports" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                    <BarChart3 size={18} /> 
                    <span>Hotel Reports</span> 
                  </NavLink> 
                  {/* 10. GST Reports */}
                  <NavLink to="/hotel/gst-reports" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                    <ReceiptIndianRupee size={18} /> 
                    <span>GST Reports</span> 
                  </NavLink> 
                </>
              )
            )} 
 
            {/* ================= MESS INDUSTRY NAVIGATION ================= */}
            {activeIndustryCode === 'MESS' && ( 
              <> 
                <NavLink to="/mess/dashboard" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <LayoutDashboard size={18} /> 
                  <span>Dashboard</span> 
                </NavLink> 
                <NavLink to="/mess/plans" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <ScrollText size={18} /> 
                  <span>Plans & Subscription</span> 
                </NavLink> 
                <NavLink to="/mess/tiffin" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <Truck size={18} /> 
                  <span>Tiffin</span> 
                </NavLink> 
                <NavLink to="/mess/attendance" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <Clock size={18} /> 
                  <span>Attendance</span> 
                </NavLink> 
                <NavLink to="/mess/menu" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <ClipboardList size={18} /> 
                  <span>Weekly Menu</span> 
                </NavLink> 
                <NavLink to="/billing" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <FileText size={18} /> 
                  <span>Billing</span> 
                </NavLink> 
                <NavLink to="/payments" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <CreditCard size={18} /> 
                  <span>Payments</span> 
                </NavLink> 
                <NavLink to="/purchases" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <ShoppingCart size={18} /> 
                  <span>Purchases</span> 
                </NavLink> 
                <NavLink to="/inventory" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <Boxes size={18} /> 
                  <span>Inventory</span> 
                </NavLink> 
                <NavLink to="/suppliers" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <TruckIcon size={18} /> 
                  <span>Suppliers</span> 
                </NavLink> 
                <NavLink to="/reports" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <BarChart3 size={18} /> 
                  <span>Reports</span> 
                </NavLink> 
                <NavLink to="/settings" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <SettingsIcon size={18} /> 
                  <span>Settings</span> 
                </NavLink> 
              </> 
            )} 
 
            {/* ================= CAFE INDUSTRY NAVIGATION ================= */}
            {activeIndustryCode === 'CAFE' && ( 
              <> 
                <NavLink to="/cafe/dashboard" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <LayoutDashboard size={18} /> 
                  <span>{cafeLang === 'Hindi' ? 'डैशबोर्ड ओवरव्यू' : cafeLang === 'Marathi' ? 'डॅशबोर्ड ओव्हरव्ह्यू' : 'Cafe Overview'}</span> 
                </NavLink> 
                <NavLink to="/cafe/tables" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <Grid size={18} /> 
                  <span>{cafeLang === 'Hindi' ? 'फ्लोर टेबल लेआउट' : cafeLang === 'Marathi' ? 'फ्लोअर टेबल लेआउट' : 'Floor Table Layout'}</span> 
                </NavLink> 
                <NavLink to="/cafe/pos" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <ShoppingBag size={18} /> 
                  <span>{cafeLang === 'Hindi' ? 'लाइव बिलिंग (POS)' : cafeLang === 'Marathi' ? 'लाईव्ह बिलिंग (POS)' : 'Live POS Billing'}</span> 
                </NavLink> 
                <NavLink to="/cafe/menu" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <Coffee size={18} /> 
                  <span>{cafeLang === 'Hindi' ? 'मेनू और मूल्य' : cafeLang === 'Marathi' ? 'मेनू व किंमती' : 'Menu & Pricing'}</span> 
                </NavLink> 
                <NavLink to="/cafe/kitchen" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <Flame size={18} /> 
                  <span>{cafeLang === 'Hindi' ? 'रसोई / KOT' : cafeLang === 'Marathi' ? 'स्वयंपाकघर / KOT' : 'Kitchen / KOT'}</span> 
                </NavLink> 
                <NavLink to="/cafe/payments" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <CreditCard size={18} /> 
                  <span>{cafeLang === 'Hindi' ? 'भुगतान एवं रसीदें' : cafeLang === 'Marathi' ? 'पेमेंट आणि पावत्या' : 'Payments'}</span> 
                </NavLink> 
                <NavLink to="/cafe/purchase" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <ShoppingCart size={18} /> 
                  <span>{cafeLang === 'Hindi' ? 'खरीद और स्टॉक' : cafeLang === 'Marathi' ? 'खरेदी आणि स्टॉक' : 'Purchases & Orders'}</span> 
                </NavLink> 
                <NavLink to="/cafe/reports" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <BarChart3 size={18} /> 
                  <span>{cafeLang === 'Hindi' ? 'रिपोर्ट्स और जीएसटी' : cafeLang === 'Marathi' ? 'अहवाल व जीएसटी' : 'Reports & Analytics'}</span> 
                </NavLink> 
                <NavLink to="/cafe/settings" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <SettingsIcon size={18} /> 
                  <span>{cafeLang === 'Hindi' ? 'सेटिंग्स' : cafeLang === 'Marathi' ? 'सेटिंग्ज' : 'Settings'}</span> 
                </NavLink> 
              </> 
            )} 
          </nav> 
        </div> 
 
        {/* Bottom Subscription Widget */} 
        <div 
          style={{ 
            margin: '12px 10px', 
            padding: '12px 12px', 
            borderRadius: '8px', 
            background: '#FFFFFF', 
            border: '1px solid var(--border-default, #E9E9E7)', 
            boxShadow: 'var(--shadow-xs, 0 1px 2px rgba(15, 15, 15, 0.04))', 
          }} 
        > 
          <div style={{ display: 'flex', alignItems: 'center', gap: '7px', marginBottom: '4px' }}> 
            <Crown size={15} color={activeIndustryCode === 'CAFE' ? '#C18553' : '#2563EB'} /> 
            <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-primary, #37352F)' }}>
              {activeIndustryCode === 'HOTEL'
                ? isOwner
                  ? 'Hospitality Multi-Branch Pro'
                  : 'Branch Terminal Active'
                : activeIndustryCode === 'MESS'
                ? 'Ajalkar Premium Plan'
                : 'Bistro POS Pro Plan'}
            </span> 
          </div> 
          <p style={{ fontSize: '0.72rem', color: 'var(--text-secondary, #787774)', marginBottom: '10px', marginTop: '2px' }}> 
            {activeIndustryCode === 'HOTEL' && isOwner
              ? '28-Day Trial: Full Access'
              : 'Valid Till : 31 Dec 2026'} 
          </p> 
          {activeIndustryCode === 'HOTEL' && isOwner ? (
            <button 
              onClick={() => navigate('/hotel/subscription')}
              className="btn btn-primary"
              style={{ 
                width: '100%', 
                height: '30px', 
                borderRadius: '6px', 
                fontSize: '0.78rem', 
                fontWeight: 600, 
                background: '#2563EB',
                borderColor: '#2563EB',
              }} 
            > 
              Manage Subscription 
            </button> 
          ) : (
            <button 
              onClick={() => navigate(activeIndustryCode === 'HOTEL' ? '/hotel/plans' : activeIndustryCode === 'MESS' ? '/mess/plans-pricing' : '/cafe/plans')}
              className="btn btn-primary"
              style={{ 
                width: '100%', 
                height: '30px', 
                borderRadius: '6px', 
                fontSize: '0.78rem', 
                fontWeight: 600, 
              }} 
            > 
              Upgrade Plan 
            </button> 
          )}
        </div> 

        {activeIndustryCode === 'CAFE' && (
          <div
            style={{
              padding: '10px 16px 14px',
              textAlign: 'center',
              fontStyle: 'italic',
              fontFamily: "'Playfair Display', Georgia, serif",
              fontSize: '0.88rem',
              color: '#DEC3AA',
              letterSpacing: '0.03em',
              opacity: 0.95,
              userSelect: 'none',
              borderTop: '1px solid rgba(255, 255, 255, 0.08)',
            }}
          >
            Good Food, Better Mood
          </div>
        )}
      </div>
    </aside> 
    </>
  ); 
};
