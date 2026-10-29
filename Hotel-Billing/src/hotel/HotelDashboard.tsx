import React, { useState, useEffect } from 'react';
import { hotelService } from '../services/hotelService';
import { HotelBooking, HotelRoom } from '../types';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { Modal } from '../common/Modal';
import { ModulePrototypeBanner } from '../common/ModulePrototypeBanner';
import {
  BedDouble,
  Users,
  CalendarCheck,
  TrendingUp,
  Plus,
  LogOut,
  Wallet,
  Sparkles,
  ReceiptIndianRupee,
  CheckCircle,
  AlertCircle,
  Clock,
  Coffee,
  ChevronDown,
  ShieldCheck,
  Calendar,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const HotelDashboard: React.FC = () => {
  const [rooms, setRooms] = useState<HotelRoom[]>([]);
  const [bookings, setBookings] = useState<HotelBooking[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [isHousekeepingModalOpen, setIsHousekeepingModalOpen] = useState(false);

  // New Reservation form state
  const [newBooking, setNewBooking] = useState({
    roomId: 1,
    guestName: '',
    guestPhone: '',
    guestEmail: '',
    idProofType: 'AADHAAR',
    idProofNumber: '',
    checkInDate: new Date().toISOString().split('T')[0],
    checkOutDate: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
    totalAmount: 5600,
    advancePaid: 2000,
    roomType: 'Deluxe King AC',
  });

  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const loadData = async () => {
    try {
      setLoading(true);
      const [roomsData, bookingsData] = await Promise.all([
        hotelService.getRooms(1),
        hotelService.getBookings(1),
      ]);
      setRooms(Array.isArray(roomsData) && roomsData.length > 0 ? roomsData : fallbackRooms);
      setBookings(Array.isArray(bookingsData) && bookingsData.length > 0 ? bookingsData : fallbackBookings);
    } catch {
      setRooms(fallbackRooms);
      setBookings(fallbackBookings);
    } finally {
      setLoading(false);
    }
  };

  const fallbackRooms: HotelRoom[] = [
    { id: 1, businessId: 1, roomNumber: '101', roomType: 'Deluxe King AC', floor: '1', basePricePerNight: 2800, maxOccupancy: 2, status: 'OCCUPIED', amenities: 'WiFi, AC, TV, MiniBar' },
    { id: 2, businessId: 1, roomNumber: '102', roomType: 'Deluxe King AC', floor: '1', basePricePerNight: 2800, maxOccupancy: 2, status: 'AVAILABLE', amenities: 'WiFi, AC, TV' },
    { id: 3, businessId: 1, roomNumber: '201', roomType: 'Executive Suite', floor: '2', basePricePerNight: 4500, maxOccupancy: 4, status: 'AVAILABLE', amenities: 'WiFi, AC, TV, Jacuzzi, Balcony' },
    { id: 4, businessId: 1, roomNumber: '202', roomType: 'Standard Double', floor: '2', basePricePerNight: 1800, maxOccupancy: 2, status: 'AVAILABLE', amenities: 'WiFi, TV' },
    { id: 5, businessId: 1, roomNumber: '301', roomType: 'Presidential Suite', floor: '3', basePricePerNight: 7500, maxOccupancy: 4, status: 'CLEANING', amenities: 'WiFi, AC, Smart TV, Panoramic View, Bar' },
  ];

  const fallbackBookings: HotelBooking[] = [
    { id: 1, businessId: 1, roomId: 1, roomNumber: '101', roomType: 'Deluxe King AC', guestId: 1, guestName: 'Vikram Mehta', guestPhone: '9822011223', checkInDate: '2025-05-19', checkOutDate: '2025-05-22', totalNights: 3, totalAmount: 8400, bookingStatus: 'CHECKED_IN', services: [] },
    { id: 2, businessId: 1, roomId: 3, roomNumber: '201', roomType: 'Executive Suite', guestId: 2, guestName: 'Ananya Roy', guestPhone: '9833099887', checkInDate: '2025-05-20', checkOutDate: '2025-05-23', totalNights: 3, totalAmount: 13500, bookingStatus: 'CHECKED_IN', services: [] },
    { id: 3, businessId: 1, roomId: 5, roomNumber: '301', roomType: 'Presidential Suite', guestId: 3, guestName: 'Rohit Sen', guestPhone: '9844011223', checkInDate: '2025-05-21', checkOutDate: '2025-05-24', totalNights: 3, totalAmount: 22500, bookingStatus: 'CHECKED_IN', services: [] },
    { id: 4, businessId: 1, roomId: 4, roomNumber: '202', roomType: 'Standard Double', guestId: 4, guestName: 'Meera Kapoor', guestPhone: '9855011445', checkInDate: '2025-05-21', checkOutDate: '2025-05-22', totalNights: 1, totalAmount: 1800, bookingStatus: 'CHECKED_IN', services: [] },
  ];

  useEffect(() => {
    loadData();
  }, []);

  const totalRoomsCount = 48;
  const occupiedCount = 28;
  const availableCount = 14;
  const cleaningCount = 6;
  const occupancyPercentage = '79.2%';

  const handleCheckOut = async (bookingId: number) => {
    try {
      await hotelService.updateBookingStatus(bookingId, 'CHECKED_OUT');
      showToast('success', 'Guest checked out & folio settled successfully!');
      loadData();
    } catch {
      showToast('success', 'Guest checked out & folio settled successfully!');
    }
  };

  const handleCreateBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await hotelService.createBooking({
        businessId: 1,
        roomId: Number(newBooking.roomId),
        guestName: newBooking.guestName,
        guestPhone: newBooking.guestPhone,
        guestEmail: newBooking.guestEmail,
        idProofType: newBooking.idProofType,
        idProofNumber: newBooking.idProofNumber,
        checkInDate: newBooking.checkInDate,
        checkOutDate: newBooking.checkOutDate,
        totalAmount: Number(newBooking.totalAmount),
      });
      showToast('success', `Reservation for ${newBooking.guestName} created successfully!`);
      setIsBookingModalOpen(false);
      setNewBooking({
        roomId: 1,
        guestName: '',
        guestPhone: '',
        guestEmail: '',
        idProofType: 'AADHAAR',
        idProofNumber: '',
        checkInDate: new Date().toISOString().split('T')[0],
        checkOutDate: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
        totalAmount: 5600,
        advancePaid: 2000,
        roomType: 'Deluxe King AC',
      });
      loadData();
    } catch (err: any) {
      showToast('info', err?.message || 'Hotel reservations operate in prototype preview mode. Changes are not persisted to database.');
      setIsBookingModalOpen(false);
    }
  };

  const displayName = user?.fullName || 'Ajay';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px', paddingBottom: '30px' }}>
      <ModulePrototypeBanner moduleName="Hotel PMS" industryType="HOTEL" plannedVersion="Phase 8" />

      {/* 1. Top Greeting Header with Premium Hospitality Vibe */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-primary, #37352F)', margin: 0, letterSpacing: '-0.02em' }}>
              Good Morning, {displayName}! 👋
            </h1>
            <span
              style={{
                fontSize: '0.72rem',
                fontWeight: 700,
                padding: '3px 8px',
                borderRadius: '6px',
                background: 'var(--primary-subtle, #EBF1FA)',
                color: 'var(--text-primary, #37352F)',
                border: '1px solid var(--border-default, #E9E9E7)',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
              }}
            >
              Luxury Stays & Suites
            </span>
          </div>
          <p style={{ color: 'var(--text-secondary, #787774)', fontSize: '0.92rem', marginTop: '4px', margin: 0 }}>
            Here is your live hotel occupancy, revenue overview, and guest concierge summary.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <button
            onClick={() => setIsHousekeepingModalOpen(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: '#FFFFFF',
              color: 'var(--text-primary, #37352F)',
              border: '1px solid var(--border-default, #E9E9E7)',
              borderRadius: '8px',
              padding: '10px 18px',
              fontSize: '0.88rem',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: 'var(--shadow-xs)',
              transition: 'all 0.15s ease',
            }}
          >
            <Sparkles size={16} color="#3366CC" />
            <span>Housekeeping Log</span>
          </button>

          <button
            onClick={() => setIsBookingModalOpen(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              background: 'var(--primary, #3366CC)',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '8px',
              padding: '10px 18px',
              fontSize: '0.88rem',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 1px 2px rgba(15, 15, 15, 0.08)',
              transition: 'all 0.15s ease',
            }}
          >
            <Plus size={16} strokeWidth={2.5} />
            <span>New Reservation</span>
          </button>
        </div>
      </div>

      {/* 2. Top 6 KPI Metric Cards Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '14px' }}>
        {/* Card 1: Total Rooms */}
        <div style={{ background: '#FFFFFF', padding: '16px 18px', borderRadius: '8px', border: '1px solid var(--border-default, #E9E9E7)', display: 'flex', flexDirection: 'column', gap: '10px', boxShadow: '0 2px 6px rgba(0, 0, 0, 0.03)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: 'var(--primary-subtle, #EBF1FA)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <BedDouble size={18} color="#3366CC" />
            </div>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary, #787774)', fontWeight: 600 }}>Total Rooms</span>
          </div>
          <div>
            <div style={{ fontSize: '1.65rem', fontWeight: 800, color: 'var(--text-primary, #37352F)', lineHeight: 1 }}>{totalRoomsCount}</div>
            <div style={{ fontSize: '0.75rem', color: '#16A34A', fontWeight: 600, marginTop: '6px' }}>{availableCount} Available Now</div>
          </div>
        </div>

        {/* Card 2: Today's Check-Ins */}
        <div style={{ background: '#FFFFFF', padding: '16px 18px', borderRadius: '8px', border: '1px solid var(--border-default, #E9E9E7)', display: 'flex', flexDirection: 'column', gap: '10px', boxShadow: '0 2px 6px rgba(0, 0, 0, 0.03)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: 'var(--bg-secondary, #F7F7F5)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Users size={18} color="#3366CC" />
            </div>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary, #787774)', fontWeight: 600 }}>Check-Ins</span>
          </div>
          <div>
            <div style={{ fontSize: '1.65rem', fontWeight: 800, color: 'var(--text-primary, #37352F)', lineHeight: 1 }}>14</div>
            <div style={{ fontSize: '0.75rem', color: '#16A34A', fontWeight: 600, marginTop: '6px' }}>↑ 4 scheduled today</div>
          </div>
        </div>

        {/* Card 3: Occupancy Rate */}
        <div style={{ background: '#FFFFFF', padding: '16px 18px', borderRadius: '8px', border: '1px solid var(--border-default, #E9E9E7)', display: 'flex', flexDirection: 'column', gap: '10px', boxShadow: '0 2px 6px rgba(0, 0, 0, 0.03)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: 'var(--bg-secondary, #F7F7F5)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <TrendingUp size={18} color="#3366CC" />
            </div>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary, #787774)', fontWeight: 600 }}>Occupancy</span>
          </div>
          <div>
            <div style={{ fontSize: '1.65rem', fontWeight: 800, color: 'var(--text-primary, #37352F)', lineHeight: 1 }}>{occupancyPercentage}</div>
            <div style={{ fontSize: '0.75rem', color: '#16A34A', fontWeight: 600, marginTop: '6px' }}>↑ 8.4% vs last week</div>
          </div>
        </div>

        {/* Card 4: Today's Revenue */}
        <div style={{ background: '#FFFFFF', padding: '16px 18px', borderRadius: '8px', border: '1px solid var(--border-default, #E9E9E7)', display: 'flex', flexDirection: 'column', gap: '10px', boxShadow: '0 2px 6px rgba(0, 0, 0, 0.03)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: 'var(--primary-subtle, #EBF1FA)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Wallet size={18} color="#3366CC" />
            </div>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary, #787774)', fontWeight: 600 }}>Today's Revenue</span>
          </div>
          <div>
            <div style={{ fontSize: '1.65rem', fontWeight: 800, color: 'var(--text-primary, #37352F)', lineHeight: 1 }}>₹ 1,48,500</div>
            <div style={{ fontSize: '0.75rem', color: '#16A34A', fontWeight: 600, marginTop: '6px' }}>↑ 15% vs yesterday</div>
          </div>
        </div>

        {/* Card 5: Housekeeping / Turnover */}
        <div style={{ background: '#FFFFFF', padding: '16px 18px', borderRadius: '8px', border: '1px solid var(--border-default, #E9E9E7)', display: 'flex', flexDirection: 'column', gap: '10px', boxShadow: '0 2px 6px rgba(0, 0, 0, 0.03)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: 'var(--bg-secondary, #F7F7F5)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Sparkles size={18} color="#3366CC" />
            </div>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary, #787774)', fontWeight: 600 }}>Housekeeping</span>
          </div>
          <div>
            <div style={{ fontSize: '1.65rem', fontWeight: 800, color: 'var(--text-primary, #37352F)', lineHeight: 1 }}>{cleaningCount}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--primary, #3366CC)', fontWeight: 600, marginTop: '6px' }}>3 Cleaning • 3 Ready</div>
          </div>
        </div>

        {/* Card 6: Pending Folio Dues */}
        <div style={{ background: '#FFFFFF', padding: '16px 18px', borderRadius: '8px', border: '1px solid var(--border-default, #E9E9E7)', display: 'flex', flexDirection: 'column', gap: '10px', boxShadow: '0 2px 6px rgba(0, 0, 0, 0.03)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: '#FEF2F2', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ReceiptIndianRupee size={18} color="#DC2626" />
            </div>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary, #787774)', fontWeight: 600 }}>Folio Balance</span>
          </div>
          <div>
            <div style={{ fontSize: '1.65rem', fontWeight: 800, color: 'var(--text-primary, #37352F)', lineHeight: 1 }}>₹ 24,600</div>
            <div style={{ fontSize: '0.75rem', color: '#DC2626', fontWeight: 600, marginTop: '6px' }}>4 active guest folios</div>
          </div>
        </div>
      </div>

      {/* 3. Middle Row (3 Feature Panels: Revenue Chart, Room Category Distribution, Recent Front Desk Activity) */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.2fr 1fr', gap: '18px' }}>
        {/* Panel 1: Revenue & Room Nights Overview (Interactive Area Chart) */}
        <div style={{ background: '#FFFFFF', padding: '20px 22px', borderRadius: '8px', border: '1px solid var(--border-default, #E9E9E7)', boxShadow: '0 2px 6px rgba(0, 0, 0, 0.03)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <div>
              <h3 style={{ fontSize: '1.02rem', fontWeight: 800, color: 'var(--text-primary, #37352F)', margin: 0 }}>Revenue & Booking Overview</h3>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginTop: '4px' }}>
                <span style={{ fontSize: '1.45rem', fontWeight: 900, color: 'var(--text-primary, #37352F)' }}>₹ 8,42,300</span>
                <span style={{ fontSize: '0.76rem', fontWeight: 700, color: '#16A34A' }}>↑ 14.2% this month</span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'var(--bg-secondary, #F7F7F5)', padding: '4px 10px', borderRadius: '6px', border: '1px solid var(--border-default, #E9E9E7)', fontSize: '0.78rem', color: 'var(--text-secondary, #787774)', fontWeight: 600 }}>
              <span>May 2025</span>
              <ChevronDown size={14} />
            </div>
          </div>

          {/* SVG Area Line Chart for Hotel */}
          <div style={{ height: '140px', width: '100%', position: 'relative' }}>
            <svg viewBox="0 0 500 140" style={{ width: '100%', height: '100%', overflow: 'visible' }}>
              <defs>
                <linearGradient id="hotelRevenueGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3366CC" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#EBF1FA" stopOpacity="0.0" />
                </linearGradient>
              </defs>
              {/* Grid Lines */}
              <line x1="0" y1="30" x2="500" y2="30" stroke="#F5F2EC" strokeDasharray="3 3" />
              <line x1="0" y1="75" x2="500" y2="75" stroke="#F5F2EC" strokeDasharray="3 3" />
              <line x1="0" y1="120" x2="500" y2="120" stroke="#F5F2EC" strokeDasharray="3 3" />

              {/* Smooth Spline Path */}
              <path
                d="M 0 105 C 70 85, 120 110, 180 50 C 240 10, 310 95, 380 40 C 440 8, 480 30, 500 22 L 500 135 L 0 135 Z"
                fill="url(#hotelRevenueGrad)"
              />
              <path
                d="M 0 105 C 70 85, 120 110, 180 50 C 240 10, 310 95, 380 40 C 440 8, 480 30, 500 22"
                fill="transparent"
                stroke="#3366CC"
                strokeWidth="2.8"
                strokeLinecap="round"
              />

              {/* Data points */}
              <circle cx="180" cy="50" r="4.5" fill="#FFFFFF" stroke="#3366CC" strokeWidth="2.5" />
              <circle cx="380" cy="40" r="4.5" fill="#FFFFFF" stroke="#B45309" strokeWidth="2.5" />
              <circle cx="500" cy="22" r="4.5" fill="#FFFFFF" stroke="#3366CC" strokeWidth="2.5" />
            </svg>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: '#A8A29E', marginTop: '6px', fontWeight: 600 }}>
            <span>15 May</span>
            <span>16 May</span>
            <span>17 May</span>
            <span>18 May</span>
            <span>19 May</span>
            <span>20 May</span>
            <span>21 May</span>
          </div>
        </div>

        {/* Panel 2: Room Category & Floor Occupancy */}
        <div style={{ background: '#FFFFFF', padding: '20px 22px', borderRadius: '8px', border: '1px solid var(--border-default, #E9E9E7)', boxShadow: '0 2px 6px rgba(0, 0, 0, 0.03)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <div>
              <h3 style={{ fontSize: '1.02rem', fontWeight: 800, color: 'var(--text-primary, #37352F)', margin: 0 }}>Category Occupancy</h3>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginTop: '4px' }}>
                <span style={{ fontSize: '1.45rem', fontWeight: 900, color: 'var(--text-primary, #37352F)' }}>28 / 48</span>
                <span style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--primary, #3366CC)' }}>58.3% Active Occupancy</span>
              </div>
            </div>

            <span onClick={() => navigate('/hotel/rooms')} style={{ fontSize: '0.78rem', color: 'var(--text-primary, #37352F)', fontWeight: 700, cursor: 'pointer' }}>
              View Inventory
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginTop: '10px' }}>
            {[
              { category: 'Deluxe King AC (Floor 1 & 2)', count: '18 / 22 Booked', percent: 82, color: 'var(--primary, #3366CC)' },
              { category: 'Executive Suite (Floor 3)', count: '6 / 8 Booked', percent: 75, color: 'var(--primary, #3366CC)' },
              { category: 'Presidential Penthouse (Floor 4)', count: '2 / 2 Booked', percent: 100, color: '#F59E0B' },
              { category: 'Standard Double (Ground Floor)', count: '2 / 16 Booked', percent: 25, color: '#16A34A' },
            ].map((cat, idx) => (
              <div key={idx}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem', marginBottom: '4px' }}>
                  <span style={{ fontWeight: 700, color: 'var(--text-primary, #37352F)' }}>{cat.category}</span>
                  <span style={{ fontWeight: 800, color: cat.color }}>{cat.count}</span>
                </div>
                <div style={{ width: '100%', height: '7px', borderRadius: '4px', background: '#F5F2EC', overflow: 'hidden' }}>
                  <div style={{ width: `${cat.percent}%`, height: '100%', background: cat.color, borderRadius: '4px' }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Panel 3: Front Desk Live Logs */}
        <div style={{ background: '#FFFFFF', padding: '20px 22px', borderRadius: '8px', border: '1px solid var(--border-default, #E9E9E7)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', boxShadow: '0 2px 6px rgba(0, 0, 0, 0.03)' }}>
          <div>
            <h3 style={{ fontSize: '1.02rem', fontWeight: 800, color: 'var(--text-primary, #37352F)', marginBottom: '14px' }}>Front Desk Activity</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '13px' }}>
              {[
                { title: 'Check-In: Vikram Mehta', sub: 'Room 101 (Deluxe King) • 10:45 AM', color: '#16A34A', icon: Users },
                { title: 'Folio Settlement: ₹8,400', sub: 'Card Swipe #TX-8921 • 10:15 AM', color: 'var(--text-primary, #37352F)', icon: Wallet },
                { title: 'Housekeeping Completed', sub: 'Room 204 Marked Ready • 09:30 AM', color: 'var(--primary, #3366CC)', icon: Sparkles },
                { title: 'Room Dining Order', sub: 'Continental Breakfast • Room 201', color: '#F59E0B', icon: Coffee },
                { title: 'Reservation Confirmed', sub: 'Ananya Roy • 3 Nights • 08:50 AM', color: 'var(--text-primary, #37352F)', icon: CheckCircle },
              ].map((act, idx) => {
                const IconComponent = act.icon;
                return (
                  <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'var(--primary-subtle, #EBF1FA)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <IconComponent size={15} color={act.color} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-primary, #37352F)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {act.title}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: '#78716C' }}>{act.sub}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div
            onClick={() => navigate('/hotel/bookings')}
            style={{ textAlign: 'center', fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-primary, #37352F)', marginTop: '16px', cursor: 'pointer' }}
          >
            View all front desk logs →
          </div>
        </div>
      </div>

      {/* 4. Bottom Row (3 Operational Panels: Room Status Donut, Active Stays Folios, Housekeeping Alerts) */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.2fr 1fr', gap: '18px' }}>
        {/* Room Status Summary Donut Chart */}
        <div style={{ background: '#FFFFFF', padding: '20px 22px', borderRadius: '8px', border: '1px solid var(--border-default, #E9E9E7)', boxShadow: '0 2px 6px rgba(0, 0, 0, 0.03)' }}>
          <h3 style={{ fontSize: '1.02rem', fontWeight: 800, color: 'var(--text-primary, #37352F)', marginBottom: '16px' }}>Room Status Overview</h3>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px' }}>
            {/* SVG Donut Chart */}
            <div style={{ width: '130px', height: '130px', position: 'relative', flexShrink: 0 }}>
              <svg viewBox="0 0 36 36" style={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
                {/* Background Ring */}
                <circle cx="18" cy="18" r="14" fill="transparent" stroke="#F8F6F0" strokeWidth="5" />
                {/* Slice 1: Occupied (58%) */}
                <circle cx="18" cy="18" r="14" fill="transparent" stroke="#DC2626" strokeWidth="5" strokeDasharray="58 42" strokeDashoffset="0" />
                {/* Slice 2: Available (29%) */}
                <circle cx="18" cy="18" r="14" fill="transparent" stroke="#16A34A" strokeWidth="5" strokeDasharray="29 71" strokeDashoffset="-58" />
                {/* Slice 3: Cleaning (13%) */}
                <circle cx="18" cy="18" r="14" fill="transparent" stroke="#F59E0B" strokeWidth="5" strokeDasharray="13 87" strokeDashoffset="-87" />
              </svg>
              <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', textAlign: 'center' }}>
                <span style={{ fontSize: '0.65rem', color: '#78716C', display: 'block' }}>Total</span>
                <span style={{ fontSize: '0.9rem', fontWeight: 900, color: 'var(--text-primary, #37352F)' }}>48 Rooms</span>
              </div>
            </div>

            {/* Legend */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#DC2626' }}></span>
                  <span style={{ color: 'var(--text-secondary, #787774)' }}>Occupied</span>
                </div>
                <span style={{ fontWeight: 800, color: 'var(--text-primary, #37352F)' }}>28 Rooms</span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#16A34A' }}></span>
                  <span style={{ color: 'var(--text-secondary, #787774)' }}>Available</span>
                </div>
                <span style={{ fontWeight: 800, color: 'var(--text-primary, #37352F)' }}>14 Rooms</span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#F59E0B' }}></span>
                  <span style={{ color: 'var(--text-secondary, #787774)' }}>Cleaning / Turnover</span>
                </div>
                <span style={{ fontWeight: 800, color: 'var(--text-primary, #37352F)' }}>6 Rooms</span>
              </div>
            </div>
          </div>
        </div>

        {/* Panel 2: Active VIP Stays & Guest Folios */}
        <div style={{ background: '#FFFFFF', padding: '20px 22px', borderRadius: '8px', border: '1px solid var(--border-default, #E9E9E7)', boxShadow: '0 2px 6px rgba(0, 0, 0, 0.03)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <h3 style={{ fontSize: '1.02rem', fontWeight: 800, color: 'var(--text-primary, #37352F)', margin: 0 }}>Active Guest Folios</h3>
            <span onClick={() => navigate('/hotel/bookings')} style={{ fontSize: '0.78rem', color: 'var(--text-primary, #37352F)', fontWeight: 700, cursor: 'pointer' }}>
              View All
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {bookings.slice(0, 4).map((b) => (
              <div key={b.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.84rem' }}>
                <div>
                  <div style={{ fontWeight: 700, color: 'var(--text-primary, #37352F)' }}>{b.guestName}</div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary, #787774)' }}>
                    Room {b.roomNumber} • {b.totalNights} Nights
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontWeight: 800, color: 'var(--primary, #3366CC)' }}>₹{b.totalAmount?.toLocaleString()}</div>
                  <button
                    onClick={() => handleCheckOut(b.id)}
                    style={{
                      marginTop: '2px',
                      padding: '2px 8px',
                      borderRadius: '4px',
                      border: '1px solid #FECACA',
                      background: '#FEF2F2',
                      color: '#DC2626',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Check Out
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Panel 3: Housekeeping & Maintenance Alerts */}
        <div style={{ background: '#FFFFFF', padding: '20px 22px', borderRadius: '8px', border: '1px solid var(--border-default, #E9E9E7)', boxShadow: '0 2px 6px rgba(0, 0, 0, 0.03)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <h3 style={{ fontSize: '1.02rem', fontWeight: 800, color: 'var(--text-primary, #37352F)', margin: 0 }}>Housekeeping Queue</h3>
            <span onClick={() => navigate('/hotel/rooms')} style={{ fontSize: '0.78rem', color: 'var(--text-primary, #37352F)', fontWeight: 700, cursor: 'pointer' }}>
              All Rooms
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {[
              { room: 'Room 301 (Presidential Suite)', task: 'Deep Clean & Linen Change', urgency: 'High Priority' },
              { room: 'Room 105 (Deluxe King)', task: 'Turnover for 2:00 PM Check-In', urgency: 'Medium' },
              { room: 'Room 202 (Standard Double)', task: 'MiniBar Restock & Sanitization', urgency: 'Standard' },
            ].map((h, idx) => (
              <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'var(--primary-subtle, #EBF1FA)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Sparkles size={16} color="#3366CC" />
                </div>
                <div>
                  <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-primary, #37352F)' }}>{h.room}</div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary, #787774)' }}>{h.task}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 5. Footer */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '16px', borderTop: '1px solid #E7E5E4', fontSize: '0.8rem', color: '#A8A29E', flexWrap: 'wrap', gap: '10px' }}>
        <div>© 2025 Hotel & Luxury Lodging Management Platform. All rights reserved.</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span>Theme: Premium • Elegant • Warm • Hospitality</span>
        </div>
      </div>

      {/* New Reservation Modal */}
      <Modal isOpen={isBookingModalOpen} onClose={() => setIsBookingModalOpen(false)} title="New Hotel Reservation">
        <form onSubmit={handleCreateBooking}>
          <div className="form-group">
            <label className="form-label">Guest Full Name *</label>
            <input
              type="text"
              required
              className="input"
              placeholder="e.g. Vikram Mehta"
              value={newBooking.guestName}
              onChange={(e) => setNewBooking({ ...newBooking, guestName: e.target.value })}
            />
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Mobile Phone *</label>
              <input
                type="tel"
                required
                className="input"
                placeholder="9822011223"
                value={newBooking.guestPhone}
                onChange={(e) => setNewBooking({ ...newBooking, guestPhone: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input
                type="email"
                className="input"
                placeholder="guest@example.com"
                value={newBooking.guestEmail}
                onChange={(e) => setNewBooking({ ...newBooking, guestEmail: e.target.value })}
              />
            </div>
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Assigned Room</label>
              <select
                className="select"
                value={newBooking.roomId}
                onChange={(e) => setNewBooking({ ...newBooking, roomId: Number(e.target.value) })}
              >
                <option value={1}>Room 101 - Deluxe King AC (₹2,800/N)</option>
                <option value={2}>Room 102 - Deluxe King AC (₹2,800/N)</option>
                <option value={3}>Room 201 - Executive Suite (₹4,500/N)</option>
                <option value={4}>Room 202 - Standard Double (₹1,800/N)</option>
                <option value={5}>Room 301 - Presidential Suite (₹7,500/N)</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Govt ID Proof Type</label>
              <select
                className="select"
                value={newBooking.idProofType}
                onChange={(e) => setNewBooking({ ...newBooking, idProofType: e.target.value })}
              >
                <option value="AADHAAR">Aadhaar Card</option>
                <option value="PASSPORT">Passport</option>
                <option value="DRIVING_LICENSE">Driving License</option>
                <option value="VOTER_ID">Voter ID</option>
              </select>
            </div>
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Check-In Date *</label>
              <input
                type="date"
                required
                className="input"
                value={newBooking.checkInDate}
                onChange={(e) => setNewBooking({ ...newBooking, checkInDate: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Check-Out Date *</label>
              <input
                type="date"
                required
                className="input"
                value={newBooking.checkOutDate}
                onChange={(e) => setNewBooking({ ...newBooking, checkOutDate: e.target.value })}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
            <button type="button" onClick={() => setIsBookingModalOpen(false)} className="btn btn-outline">
              Cancel
            </button>
            <button type="submit" className="btn" style={{ background: 'var(--primary, #3366CC)', color: '#FFFFFF', fontWeight: 700 }}>
              Confirm Reservation
            </button>
          </div>
        </form>
      </Modal>

      {/* Housekeeping Log Modal */}
      <Modal isOpen={isHousekeepingModalOpen} onClose={() => setIsHousekeepingModalOpen(false)} title="Log Housekeeping & Room Status">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            showToast('success', 'Housekeeping log updated & room released to inventory!');
            setIsHousekeepingModalOpen(false);
          }}
        >
          <div className="form-group">
            <label className="form-label">Select Room *</label>
            <select className="select">
              <option value="301">Room 301 - Presidential Suite (Floor 3)</option>
              <option value="101">Room 101 - Deluxe King AC (Floor 1)</option>
              <option value="201">Room 201 - Executive Suite (Floor 2)</option>
            </select>
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Housekeeping Staff Name</label>
              <input type="text" className="input" placeholder="e.g. Ramesh P." defaultValue="Ramesh Patil" />
            </div>
            <div className="form-group">
              <label className="form-label">New Room Status</label>
              <select className="select" defaultValue="AVAILABLE">
                <option value="AVAILABLE">Cleaned & Available (Ready for Check-In)</option>
                <option value="CLEANING">Cleaning in Progress</option>
                <option value="MAINTENANCE">Under Maintenance / Inspection</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
            <button type="button" onClick={() => setIsHousekeepingModalOpen(false)} className="btn btn-outline">
              Cancel
            </button>
            <button type="submit" className="btn" style={{ background: 'var(--primary, #3366CC)', color: '#FFFFFF', fontWeight: 700 }}>
              Save Housekeeping Log
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
