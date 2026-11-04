import React, { useState, useEffect } from 'react'; 
import { NavLink, useNavigate } from 'react-router-dom'; 
import { useIndustry } from '../context/IndustryContext'; 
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
} from 'lucide-react'; 
import { useCafeLanguage } from '../cafe/useCafeLanguage';
 
export const Sidebar: React.FC = () => { 
  const { activeIndustryCode, selectedIndustry } = useIndustry(); 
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
          icon: <Building2 size={20} color="#F59E0B" />, 
          accentColor: '#F59E0B', 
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
          icon: <Building2 size={20} color="#F59E0B" />, 
          accentColor: '#F59E0B', 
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
        {/* Notion Workspace Header */} 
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
                borderRadius: '6px',
                background: activeIndustryCode === 'CAFE' ? '#C18553' : 'var(--primary, #3366CC)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                color: '#FFFFFF',
                boxShadow: activeIndustryCode === 'CAFE' ? '0 1px 3px rgba(193, 133, 83, 0.35)' : '0 1px 3px rgba(51, 102, 204, 0.25)',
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
                  color: 'var(--text-secondary, #787774)',
                  fontWeight: 600,
                  letterSpacing: '0.04em',
                  textTransform: 'uppercase',
                }}
              >
                {activeIndustryCode === 'MESS'
                  ? 'Mess & Tiffin'
                  : activeIndustryCode === 'CAFE'
                  ? 'Boutique Café'
                  : activeIndustryCode === 'HOTEL'
                  ? 'Hotel PMS'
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
            {activeIndustryCode === 'HOTEL' && ( 
              <> 
                <NavLink to="/hotel/dashboard" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <LayoutDashboard size={18} /> 
                  <span>Hotel Overview</span> 
                </NavLink> 
                <NavLink to="/hotel/Tables" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <BedDouble size={18} /> 
                  <span>Tables</span> 
                </NavLink> 
                <NavLink to="/hotel/bookings" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <CalendarCheck size={18} /> 
                  <span>Bookings & Check-in</span> 
                </NavLink> 
                <NavLink to="/hotel/guests" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <Users size={18} /> 
                  <span>Guest Directory</span> 
                </NavLink> 
                <NavLink to="/billing" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <FileText size={18} /> 
                  <span>Billing / Invoices</span> 
                </NavLink> 
                <NavLink to="/payments" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <CreditCard size={18} /> 
                  <span>Payments</span> 
                </NavLink> 
                <NavLink to="/purchase/purchasedashboard" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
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
                <NavLink to="/expenses" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <ReceiptIndianRupee size={18} /> 
                  <span>Expenses</span> 
                </NavLink> 
                <NavLink to="/reports" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <BarChart3 size={18} /> 
                  <span>Reports & KPIs</span> 
                </NavLink> 
                <NavLink to="/branches" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <GitBranch size={18} /> 
                  <span>Branches</span> 
                </NavLink> 
                <NavLink to="/settings" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <SettingsIcon size={18} /> 
                  <span>Settings</span> 
                </NavLink> 
              </> 
            )} 
 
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
                  <ReceiptIndianRupee size={18} /> 
                  <span>Expenses</span> 
                </NavLink> 
                <NavLink to="/reports" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <BarChart3 size={18} /> 
                  <span>Reports</span> 
                </NavLink> 
                <NavLink to="/branches" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <GitBranch size={18} /> 
                  <span>Branches</span> 
                </NavLink> 
                <NavLink to="/settings" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <SettingsIcon size={18} /> 
                  <span>Settings</span> 
                </NavLink> 
              </> 
            )} 
 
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
                <NavLink to="/cafe/branches" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                  <GitBranch size={18} />
                  <span>{cafeLang === 'Hindi' ? 'शाखा प्रबंधन' : cafeLang === 'Marathi' ? 'शाखा व्यवस्थापन' : 'Branches & Outlets'}</span>
                </NavLink>
                <NavLink to="/cafe/branch-sales" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                  <TrendingUp size={18} />
                  <span>{cafeLang === 'Hindi' ? 'आउटलेट बिक्री' : cafeLang === 'Marathi' ? 'शाखा विक्री' : 'Outlet Sales'}</span>
                </NavLink>
                <NavLink to="/cafe/profit-analysis" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                  <ReceiptIndianRupee size={18} />
                  <span>{cafeLang === 'Hindi' ? 'लाभ विश्लेषण' : cafeLang === 'Marathi' ? 'नफा विश्लेषण' : 'Profit Analysis'}</span>
                </NavLink>
                <NavLink to="/cafe/staff" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                  <Users size={18} />
                  <span>{cafeLang === 'Hindi' ? 'शाखा कर्मचारी' : cafeLang === 'Marathi' ? 'शाखा कर्मचारी' : 'Branch Staff'}</span>
                </NavLink>
                <NavLink to="/cafe/settings" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}> 
                  <SettingsIcon size={18} /> 
                  <span>{cafeLang === 'Hindi' ? 'सेटिंग्स' : cafeLang === 'Marathi' ? 'सेटिंग्ज' : 'Settings'}</span> 
                </NavLink> 
              </> 
            )} 
          </nav> 
        </div> 
 
        {/* Bottom Plan Widget (Notion Clean SaaS Card) */} 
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
            <Crown size={15} color={activeIndustryCode === 'CAFE' ? '#C18553' : '#3366CC'} /> 
            <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-primary, #37352F)' }}>
              {activeIndustryCode === 'HOTEL'
                ? 'Hospitality Elite Plan'
                : activeIndustryCode === 'MESS'
                ? 'Ajalkar Premium Plan'
                : 'Bistro POS Pro Plan'}
            </span> 
          </div> 
          <p style={{ fontSize: '0.72rem', color: 'var(--text-secondary, #787774)', marginBottom: '10px', marginTop: '2px' }}> 
            Valid Till : 31 Dec 2026 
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
            Upgrade Plan 
          </button> 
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
