import React, { useState } from 'react';
import { useIndustry } from '../context/IndustryContext';
import { useToast } from '../context/ToastContext';
import { Check, Zap, Sparkles, Shield, ArrowRight, Building2, UtensilsCrossed, Coffee } from 'lucide-react';
import { useCafeLanguage } from '../cafe/useCafeLanguage';

interface PricingPlan {
  id: string;
  name: string;
  price: string;
  period: string;
  description: string;
  isPopular?: boolean;
  features: string[];
  ctaText: string;
}

export const PricingPlansModule: React.FC = () => {
  const { activeIndustryCode, selectedIndustry } = useIndustry();
  const { showToast } = useToast();
  const { language, t: dict, tr } = useCafeLanguage();
  const [activeTab, setActiveTab] = useState<'MONTHLY' | 'ANNUAL'>('MONTHLY');
  const [activePlanId, setActivePlanId] = useState<string>('pro');

  const getIndustryPlans = (): { title: string; subtitle: string; icon: React.ReactNode; color: string; plans: PricingPlan[] } => {
    switch (activeIndustryCode) {
      case 'HOTEL':
        return {
          title: 'Hotel & Restaurant POS Subscriptions',
          subtitle: 'Designed specifically for hoteliers, boutique resorts, and multi-floor restaurants.',
          icon: <Building2 size={24} color="#3366CC" />,
          color: 'var(--primary, #3366CC)',
          plans: [
            {
              id: 'starter',
              name: 'Hotel Starter',
              price: activeTab === 'MONTHLY' ? '₹1,499' : '₹1,199',
              period: '/month',
              description: 'Ideal for small lodges, guesthouses, and homestays with up to 15 rooms.',
              features: [
                'Up to 15 Rooms Management',
                'Front Desk & Guest Directory',
                'Check-in / Check-out Workflow',
                'Universal GST Billing & Invoicing',
                'Daily Occupancy Statistics',
                'Email & Phone Support',
              ],
              ctaText: 'Select Starter Plan',
            },
            {
              id: 'pro',
              name: 'Hotel Professional',
              price: activeTab === 'MONTHLY' ? '₹2,999' : '₹2,399',
              period: '/month',
              description: 'Best for standard hotels & multi-floor dining restaurants.',
              isPopular: true,
              features: [
                'Up to 50 Rooms & Floor Grids',
                'Integrated Room Service Billing',
                'Housekeeping & Maintenance Tracker',
                'Inventory & Linen Stock Deductions',
                'Comprehensive Revenue Reports & KPIs',
                'Multiple Staff User Accounts',
                'Priority 24/7 Support',
              ],
              ctaText: 'Active Plan (Current)',
            },
            {
              id: 'enterprise',
              name: 'Hotel Enterprise',
              price: activeTab === 'MONTHLY' ? '₹5,999' : '₹4,799',
              period: '/month',
              description: 'Full capabilities for luxury resorts, hotel chains, and multi-property groups.',
              features: [
                'Unlimited Rooms & Banquet Halls',
                'Multi-Building Floor Layouts',
                'Multi-Tender Advanced Invoicing',
                'Supplier Purchase Ledger & Auto-Reorder',
                'Dedicated Account Manager',
                'Custom Integrations & API Access',
              ],
              ctaText: 'Upgrade to Enterprise',
            },
          ],
        };

      case 'MESS':
        return {
          title: 'Mess & Tiffin Subscription Plans',
          subtitle: 'Engineered specifically for student messes, dining halls, and daily tiffin delivery services.',
          icon: <UtensilsCrossed size={24} color="#3366CC" />,
          color: 'var(--primary, #3366CC)',
          plans: [
            {
              id: 'starter',
              name: 'Mess Basic',
              price: activeTab === 'MONTHLY' ? '₹999' : '₹799',
              period: '/month',
              description: 'Perfect for local dining messes with up to 50 active subscribers.',
              features: [
                'Up to 50 Active Members',
                'Daily Meal Attendance Counter',
                'Monthly & Weekly Pass Billing',
                'Basic Weekly Menu Display',
                'Payment Status Ledger',
                'Email & Chat Support',
              ],
              ctaText: 'Select Basic Plan',
            },
            {
              id: 'pro',
              name: 'Mess Pro & Tiffin',
              price: activeTab === 'MONTHLY' ? '₹1,999' : '₹1,599',
              period: '/month',
              description: 'Ideal for growing messes with delivery tiffin operations.',
              isPopular: true,
              features: [
                'Up to 250 Active Subscribers',
                'Tiffin Delivery Route Dispatcher',
                'Automated QR/Card Attendance',
                'Weekly Breakfast/Lunch/Dinner Planner',
                'Automated Monthly Invoicing & GST',
                'Ingredient Inventory Tracker',
                'Priority Phone Support',
              ],
              ctaText: 'Active Plan (Current)',
            },
            {
              id: 'enterprise',
              name: 'Catering Commercial',
              price: activeTab === 'MONTHLY' ? '₹3,499' : '₹2,799',
              period: '/month',
              description: 'Full-scale solution for commercial cloud kitchens & university catering.',
              features: [
                'Unlimited Subscribers & Routes',
                'Multi-Kitchen Fleet Management',
                'Bulk Order & Event Catering Ledger',
                'Real-time WhatsApp Delivery Alerts',
                'Automated Supplier Stock Replenishment',
                'Custom Reports & Analytics',
              ],
              ctaText: 'Upgrade to Catering Plan',
            },
          ],
        };

      case 'CAFE':
      default:
        return {
          title: dict.pricing.title,
          subtitle: dict.pricing.subtitle,
          icon: <Coffee size={24} color="#A56F63" />,
          color: '#A56F63',
          plans: [
            {
              id: 'starter',
              name: dict.pricing.starterName,
              price: activeTab === 'MONTHLY' ? '₹799' : '₹649',
              period: dict.pricing.monthPeriod,
              description: dict.pricing.starterDesc,
              features: dict.pricing.cafeStarterFeatures,
              ctaText: dict.pricing.starterCta,
            },
            {
              id: 'pro',
              name: dict.pricing.proName,
              price: activeTab === 'MONTHLY' ? '₹1,499' : '₹1,199',
              period: dict.pricing.monthPeriod,
              description: dict.pricing.proDesc,
              isPopular: true,
              features: dict.pricing.cafeProFeatures,
              ctaText: dict.pricing.proCta,
            },
            {
              id: 'enterprise',
              name: dict.pricing.enterpriseName,
              price: activeTab === 'MONTHLY' ? '₹2,799' : '₹2,249',
              period: dict.pricing.monthPeriod,
              description: dict.pricing.enterpriseDesc,
              features: dict.pricing.cafeEnterpriseFeatures,
              ctaText: dict.pricing.enterpriseCta,
            },
          ],
        };
    }
  };

  const currentTheme = getIndustryPlans();

  const handleSelectPlan = (planId: string, planName: string) => {
    setActivePlanId(planId);
    showToast('success', `${planName} selected for your ${selectedIndustry?.name || 'Business'} workspace.`);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      <div
        className="card"
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid var(--border-default, #E9E9E7)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '20px',
          padding: '32px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '10px',
                backgroundColor: 'var(--primary-subtle, #EBF1FA)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '1px solid var(--primary-border, #CCE0F5)',
              }}
            >
              {currentTheme.icon}
            </div>
            <span
              style={{
                fontSize: '0.78rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                color: 'var(--text-primary, #37352F)',
              }}
            >
              {selectedIndustry?.name || 'Industry'} Dedicated Pricing
            </span>
          </div>

          <h1 style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--text-primary, #37352F)', marginBottom: '6px' }}>
            {currentTheme.title}
          </h1>
          <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary, #787774)', maxWidth: '640px' }}>
            {currentTheme.subtitle} Pricing automatically tailored to your selected industry workspace.
          </p>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            backgroundColor: 'var(--bg-muted, #F1F1EF)',
            padding: '4px',
            borderRadius: '9999px',
            border: '1px solid var(--border-default, #E9E9E7)',
          }}
        >
          <button
            onClick={() => setActiveTab('MONTHLY')}
            style={{
              padding: '8px 18px',
              borderRadius: '9999px',
              border: 'none',
              fontSize: '0.85rem',
              fontWeight: 600,
              cursor: 'pointer',
              backgroundColor: activeTab === 'MONTHLY' ? 'var(--primary, #3366CC)' : 'transparent',
              color: activeTab === 'MONTHLY' ? '#FFFFFF' : '#475569',
              transition: 'all 0.15s ease',
            }}
          >
            {dict.pricing.monthlyBilling}
          </button>
          <button
            onClick={() => setActiveTab('ANNUAL')}
            style={{
              padding: '8px 18px',
              borderRadius: '9999px',
              border: 'none',
              fontSize: '0.85rem',
              fontWeight: 600,
              cursor: 'pointer',
              backgroundColor: activeTab === 'ANNUAL' ? 'var(--primary, #3366CC)' : 'transparent',
              color: activeTab === 'ANNUAL' ? '#FFFFFF' : '#475569',
              transition: 'all 0.15s ease',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <span>{dict.pricing.annualBilling}</span>
            <span
              style={{
                fontSize: '0.7rem',
                padding: '2px 6px',
                borderRadius: '6px',
                backgroundColor: '#F59E0B',
                color: '#FFFFFF',
                fontWeight: 700,
              }}
            >
              {dict.pricing.annualDiscountBadge}
            </span>
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '24px' }}>
        {currentTheme.plans.map((plan) => {
          const isSelected = activePlanId === plan.id;

          return (
            <div
              key={plan.id}
              className="card"
              style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                padding: '32px 28px',
                border: plan.isPopular ? '2px solid var(--primary, #3366CC)' : '1px solid var(--border-default, #E9E9E7)',
                position: 'relative',
                boxShadow: plan.isPopular
                  ? '0 12px 28px -6px rgba(9, 0, 64, 0.25)'
                  : '0 1px 3px 0 rgba(9, 0, 64, 0.05)',
                backgroundColor: '#FFFFFF',
                transform: plan.isPopular ? 'scale(1.02)' : 'scale(1)',
              }}
            >
              {plan.isPopular && (
                <div
                  style={{
                    position: 'absolute',
                    top: '-12px',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    backgroundColor: '#F59E0B',
                    color: '#FFFFFF',
                    fontSize: '0.72rem',
                    fontWeight: 800,
                    padding: '3px 12px',
                    borderRadius: '9999px',
                    letterSpacing: '0.04em',
                    boxShadow: '0 2px 6px rgba(245, 158, 11, 0.3)',
                  }}
                >
                  {dict.pricing.proPopularBadge}
                </div>
              )}

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <h3 style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-primary, #37352F)' }}>{tr(plan.name)}</h3>
                  <div
                    style={{
                      width: '24px',
                      height: '24px',
                      borderRadius: '50%',
                      border: isSelected ? '2px solid var(--primary, #3366CC)' : '2px solid var(--border-default, #E9E9E7)',
                      backgroundColor: isSelected ? 'var(--primary, #3366CC)' : '#FFFFFF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#FFFFFF',
                    }}
                  >
                    {isSelected && <Check size={14} strokeWidth={3} />}
                  </div>
                </div>

                <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary, #787774)', marginBottom: '18px', minHeight: '40px' }}>
                  {tr(plan.description)}
                </p>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'baseline',
                    gap: '4px',
                    marginBottom: '22px',
                    paddingBottom: '18px',
                    borderBottom: '1px solid #E2E8F0',
                  }}
                >
                  <span style={{ fontSize: '2.4rem', fontWeight: 900, color: 'var(--text-primary, #37352F)' }}>{plan.price}</span>
                  <span style={{ fontSize: '0.88rem', color: 'var(--text-secondary, #787774)' }}>{plan.period}</span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '11px', marginBottom: '28px' }}>
                  {plan.features.map((feat, fidx) => (
                    <div key={fidx} style={{ display: 'flex', alignItems: 'center', gap: '9px', fontSize: '0.86rem', color: 'var(--text-primary, #37352F)' }}>
                      <div
                        style={{
                          width: '18px',
                          height: '18px',
                          borderRadius: '50%',
                          backgroundColor: 'var(--primary-subtle, #EBF1FA)',
                          color: 'var(--text-primary, #37352F)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        <Check size={11} strokeWidth={3} />
                      </div>
                      <span>{tr(feat)}</span>
                    </div>
                  ))}
                </div>
              </div>

              <button
                onClick={() => handleSelectPlan(plan.id, plan.name)}
                className={`btn ${isSelected ? 'btn-primary' : 'btn-outline'}`}
                style={{ width: '100%', justifyContent: 'center' }}
              >
                <span>{tr(plan.ctaText)}</span>
                <ArrowRight size={15} />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
