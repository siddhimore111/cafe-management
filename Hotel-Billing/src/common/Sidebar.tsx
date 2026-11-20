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
  const { user, selectedBranchId } = useAuth();
  const isOwner = isOwnerUser(user);
  const effectiveBranchId = selectedBranchId != null ? Number(selectedBranchId) : user?.branchId != null ? Number(user.branchId) : 1;
  const isMainBranchAdmin = isOwner && (effectiveBranchId === 1 || !user?.branchId);
  const { language: cafeLang, t, tr } = useCafeLanguage();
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
                    ? tr('Hotel Admin / Owner')
                    : tr('Hotel Branch POS')
                  : activeIndustryCode === 'MESS'
                  ? tr('Mess & Tiffin')
                  : activeIndustryCode === 'CAFE'
                  ? tr('Boutique Café')
                  : selectedIndustry?.name || tr('Workspace')}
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
            {/* Prominent Owner Admin Panel Button (Image 1 reference) */}
            {isOwner && (
              <div style={{ padding: '4px 10px 12px 10px' }}>
                <button
                  type="button"
                  onClick={() => navigate('/owner/dashboard')}
                  style={{
                    width: '100%',
                    padding: '11px 13px',
                    borderRadius: '10px',
                    background: 'linear-gradient(135deg, #2D1A10 0%, #1A110B 100%)',
                    border: '1.5px solid #D97706',
                    boxShadow: '0 2px 8px rgba(217, 119, 6, 0.25)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    cursor: 'pointer',
                    color: '#FFFFFF',
                    transition: 'all 0.15s ease',
                    textAlign: 'left',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-1px)';
                    e.currentTarget.style.boxShadow = '0 4px 14px rgba(217, 119, 6, 0.38)';
                    e.currentTarget.style.borderColor = '#F59E0B';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'none';
                    e.currentTarget.style.boxShadow = '0 2px 8px rgba(217, 119, 6, 0.25)';
                    e.currentTarget.style.borderColor = '#D97706';
                  }}
                >
                  <div
                    style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: '7px',
                      background: 'rgba(245, 158, 11, 0.25)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#F59E0B',
                      flexShrink: 0,
                    }}
                  >
                    <Crown size={16} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '0.86rem', fontWeight: 700, color: '#FEF3C7', letterSpacing: '-0.01em' }}>
                      {t.nav?.ownerAdminPanel || tr('Owner Admin Panel')}
                    </div>
                    <div style={{ fontSize: '0.65rem', color: '#FBBF24', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      {t.nav?.multiBranchCentral || tr('Multi-Branch Central ➔')}
                    </div>
                  </div>
                </button>
              </div>
            )}

            {/* ================= HOTEL INDUSTRY NAVIGATION ================= */}
            {activeIndustryCode === 'HOTEL' && (
              <>
                {/* Instant Quick Link back to Cafe Web */}
                <div style={{ margin: '6px 10px 12px', padding: '10px', background: 'linear-gradient(135deg, rgba(193, 133, 83, 0.2) 0%, rgba(193, 133, 83, 0.08) 100%)', border: '1.5px solid #C18553', borderRadius: '10px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                    <Coffee size={15} color="#C18553" />
                    <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#C18553' }}>CAFE POS & BILLING</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      localStorage.setItem('ajalkar_industry', 'CAFE');
                      window.location.href = '/cafe/dashboard';
                    }}
                    style={{
                      width: '100%',
                      padding: '7px 10px',
                      background: '#C18553',
                      color: '#FFFFFF',
                      border: 'none',
                      borderRadius: '7px',
                      fontSize: '0.78rem',
                      fontWeight: 750,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                      boxShadow: '0 2px 4px rgba(193, 133, 83, 0.3)'
                    }}
                  >
                    <span>☕ Open Cafe Web</span>
                    <span>→</span>
                  </button>
                </div>

                <div style={{ fontSize: '0.66rem', fontWeight: 700, color: '#94A3B8', letterSpacing: '0.06em', textTransform: 'uppercase', padding: '6px 14px 4px' }}>
                  {t.nav?.branchOperations || tr('Branch Operations')}
                </div>
                {/* 1. Hotel Dashboard */}
                <NavLink to="/hotel/dashboard" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <LayoutDashboard size={18} /> 
                  <span>{t.nav?.hotelOverview || tr('Hotel Overview')}</span> 
                </NavLink> 
                {/* 2. KOT Management */}
                <NavLink to="/hotel/kot" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <Flame size={18} /> 
                  <span>{t.nav?.kot || tr('KOT')}</span> 
                </NavLink> 
                {/* 3. Billing / Invoices */}
                <NavLink to="/billing" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <FileText size={18} /> 
                  <span>{t.nav?.billingInvoices || tr('Billing / Invoices')}</span> 
                </NavLink> 
                {/* 4. Tables Management */}
                <NavLink to="/hotel/Tables" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <BedDouble size={18} /> 
                  <span>{t.nav?.hotelTables || tr('Tables')}</span> 
                </NavLink> 
                {/* 5. Payments */}
                <NavLink to="/payments" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <CreditCard size={18} /> 
                  <span>{t.nav?.payments || tr('Payments')}</span> 
                </NavLink> 
                {/* 6. Purchase Management */}
                <NavLink to="/purchase/purchasedashboard" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <ShoppingCart size={18} /> 
                  <span>{t.nav?.purchase || tr('Purchase')}</span> 
                </NavLink>
                {/* 8. Settings */}
                <NavLink to="/settings" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <SettingsIcon size={18} /> 
                  <span>{t.nav?.settings || tr('Settings')}</span> 
                </NavLink> 
                {/* 9. Hotel Reports */}
                <NavLink to="/reports" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <BarChart3 size={18} /> 
                  <span>{t.nav?.hotelReports || tr('Hotel Reports')}</span> 
                </NavLink> 
                {/* 10. GST Reports */}
                <NavLink to="/hotel/gst-reports" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <ReceiptIndianRupee size={18} /> 
                  <span>{t.nav?.gstReports || tr('GST Reports')}</span> 
                </NavLink> 
              </>
            )} 
 
            {/* ================= MESS INDUSTRY NAVIGATION ================= */}
            {activeIndustryCode === 'MESS' && ( 
              <> 
                <NavLink to="/mess/dashboard" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <LayoutDashboard size={18} /> 
                  <span>{t.nav?.messDashboard || tr('Mess Dashboard')}</span> 
                </NavLink> 
                <NavLink to="/mess/plans" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <ScrollText size={18} /> 
                  <span>{t.nav?.plansSubscription || tr('Plans & Subscription')}</span> 
                </NavLink> 
                <NavLink to="/mess/tiffin" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <Truck size={18} /> 
                  <span>{t.nav?.tiffin || tr('Tiffin')}</span> 
                </NavLink> 
                <NavLink to="/mess/attendance" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <Clock size={18} /> 
                  <span>{t.nav?.attendance || tr('Attendance')}</span> 
                </NavLink> 
                <NavLink to="/mess/menu" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <ClipboardList size={18} /> 
                  <span>{t.nav?.weeklyMenu || tr('Weekly Menu')}</span> 
                </NavLink> 
                <NavLink to="/billing" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <FileText size={18} /> 
                  <span>{t.nav?.billingInvoices || tr('Billing')}</span> 
                </NavLink> 
                <NavLink to="/payments" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <CreditCard size={18} /> 
                  <span>{t.nav?.payments || tr('Payments')}</span> 
                </NavLink> 
                <NavLink to="/purchases" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <ShoppingCart size={18} /> 
                  <span>{t.nav?.purchase || tr('Purchases')}</span> 
                </NavLink> 
                <NavLink to="/inventory" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <Boxes size={18} /> 
                  <span>{t.nav?.inventory || tr('Inventory')}</span> 
                </NavLink> 
                <NavLink to="/suppliers" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <TruckIcon size={18} /> 
                  <span>{t.nav?.suppliers || tr('Suppliers')}</span> 
                </NavLink> 
                <NavLink to="/reports" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <BarChart3 size={18} /> 
                  <span>{t.nav?.reportsAnalytics || tr('Reports')}</span> 
                </NavLink> 
                <NavLink to="/settings" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <SettingsIcon size={18} /> 
                  <span>{t.nav?.settings || tr('Settings')}</span> 
                </NavLink> 
              </> 
            )} 
 
            {/* ================= CAFE INDUSTRY NAVIGATION ================= */}
            {activeIndustryCode === 'CAFE' && ( 
              <> 
                <NavLink to="/cafe/dashboard" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <LayoutDashboard size={18} /> 
                  <span>{t.nav?.cafeOverview || (cafeLang === 'Hindi' ? 'डैशबोर्ड ओवरव्यू' : cafeLang === 'Marathi' ? 'डॅशबोर्ड ओव्हरव्ह्यू' : 'Cafe Overview')}</span> 
                </NavLink> 
                <NavLink to="/cafe/tables" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <Grid size={18} /> 
                  <span>{t.nav?.floorLayout || (cafeLang === 'Hindi' ? 'फ्लोर टेबल लेआउट' : cafeLang === 'Marathi' ? 'फ्लोअर टेबल लेआउट' : 'Floor Table Layout')}</span> 
                </NavLink> 
                <NavLink to="/cafe/pos" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <ShoppingBag size={18} /> 
                  <span>{t.nav?.livePos || (cafeLang === 'Hindi' ? 'लाइव बिलिंग (POS)' : cafeLang === 'Marathi' ? 'लाईव्ह बिलिंग (POS)' : 'Live POS Billing')}</span> 
                </NavLink> 
                <NavLink to="/cafe/menu" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <Coffee size={18} /> 
                  <span>{t.nav?.menuPricing || (cafeLang === 'Hindi' ? 'मेनू और मूल्य' : cafeLang === 'Marathi' ? 'मेनू व किंमती' : 'Menu & Pricing')}</span> 
                </NavLink> 
                <NavLink to="/cafe/kitchen" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <Flame size={18} /> 
                  <span>{t.nav?.kitchenKot || (cafeLang === 'Hindi' ? 'रसोई / KOT' : cafeLang === 'Marathi' ? 'स्वयंपाकघर / KOT' : 'Kitchen / KOT')}</span> 
                </NavLink> 
                <NavLink to="/cafe/payments" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <CreditCard size={18} /> 
                  <span>{t.nav?.payments || (cafeLang === 'Hindi' ? 'भुगतान एवं रसीदें' : cafeLang === 'Marathi' ? 'पेमेंट आणि पावत्या' : 'Payments')}</span> 
                </NavLink> 
                <NavLink to="/cafe/reports" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <BarChart3 size={18} /> 
                  <span>{t.nav?.reportsAnalytics || (cafeLang === 'Hindi' ? 'रिपोर्ट्स और जीएसटी' : cafeLang === 'Marathi' ? 'अहवाल व जीएसटी' : 'Reports & Analytics')}</span> 
                </NavLink> 
                <NavLink to="/cafe/settings" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <SettingsIcon size={18} /> 
                  <span>{t.nav?.settings || (cafeLang === 'Hindi' ? 'सेटिंग्स' : cafeLang === 'Marathi' ? 'सेटिंग्ज' : 'Settings')}</span> 
                </NavLink> 
              </> 
            )} 
          </nav> 
        </div> 
 
        {/* Bottom Subscription Widget (Strictly for Main Branch Admin) */} 
        {isMainBranchAdmin && (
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
                {tr('Upgrade Plan')}
              </button>
          </div>
        )} 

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
            {cafeLang === 'Hindi' ? 'अच्छा खाना, बेहतर मूड' : cafeLang === 'Marathi' ? 'उत्तम खाद्य, आनंदी मन' : 'Good Food, Better Mood'}
          </div>
        )}
      </div>
    </aside> 
    </>
  ); 
};
