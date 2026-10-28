import { delay } from './api';
import { ApiResponse, HotelRoom, HotelBooking, HotelGuest, HotelServiceItem } from '../types';

const FALLBACK_ROOMS: HotelRoom[] = [
  { id: 1, businessId: 1, roomNumber: '101', roomType: 'Deluxe King AC', floor: '1', basePricePerNight: 2800, maxOccupancy: 2, status: 'OCCUPIED', amenities: 'WiFi, AC, TV, MiniBar' },
  { id: 2, businessId: 1, roomNumber: '102', roomType: 'Deluxe King AC', floor: '1', basePricePerNight: 2800, maxOccupancy: 2, status: 'AVAILABLE', amenities: 'WiFi, AC, TV' },
  { id: 3, businessId: 1, roomNumber: '201', roomType: 'Executive Suite', floor: '2', basePricePerNight: 4500, maxOccupancy: 4, status: 'AVAILABLE', amenities: 'WiFi, AC, TV, Jacuzzi, Balcony' },
  { id: 4, businessId: 1, roomNumber: '202', roomType: 'Standard Double', floor: '2', basePricePerNight: 1800, maxOccupancy: 2, status: 'AVAILABLE', amenities: 'WiFi, TV' },
  { id: 5, businessId: 1, roomNumber: '301', roomType: 'Executive Suite', floor: '3', basePricePerNight: 4500, maxOccupancy: 4, status: 'CLEANING', amenities: 'WiFi, AC, TV, Jacuzzi' },
];

const FALLBACK_BOOKINGS: HotelBooking[] = [
  {
    id: 1,
    businessId: 1,
    roomId: 1,
    roomNumber: '101',
    roomType: 'Deluxe King AC',
    guestId: 1,
    guestName: 'Vikram Mehta',
    guestPhone: '9822011223',
    checkInDate: new Date().toISOString().split('T')[0],
    checkOutDate: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
    totalNights: 2,
    totalAmount: 5600,
    bookingStatus: 'CHECKED_IN',
    services: [],
  },
];

const FALLBACK_GUESTS: HotelGuest[] = [
  { id: 1, businessId: 1, fullName: 'Vikram Mehta', phone: '9822011223', email: 'vikram.m@example.com', idProofType: 'AADHAAR', idProofNumber: 'XXXX-XXXX-4521', address: 'Mumbai' },
  { id: 2, businessId: 1, fullName: 'Ananya Roy', phone: '9833099887', email: 'ananya.r@example.com', idProofType: 'PASSPORT', idProofNumber: 'Z8921045', address: 'Kolkata' },
];

export const hotelService = {
  isBackendConnected: false,
  moduleStatus: 'PROTOTYPE_PREVIEW' as const,

  getRooms: async (businessId = 1, status?: string): Promise<HotelRoom[]> => {
    await delay(100);
    return FALLBACK_ROOMS;
  },

  createRoom: async (room: Partial<HotelRoom>): Promise<HotelRoom> => {
    await delay(100);
    throw new Error('Hotel Room management backend API is not yet connected in this release. Database persistence is unavailable.');
  },

  updateRoomStatus: async (id: number, status: string): Promise<HotelRoom> => {
    await delay(100);
    throw new Error('Hotel Room status backend API is not yet connected in this release.');
  },

  getBookings: async (businessId = 1, status?: string): Promise<HotelBooking[]> => {
    await delay(100);
    return FALLBACK_BOOKINGS;
  },

  createBooking: async (bookingData: any): Promise<HotelBooking> => {
    await delay(100);
    throw new Error('Hotel Reservation backend API is not yet connected in this release. Database persistence is unavailable.');
  },

  updateBookingStatus: async (id: number, status: string): Promise<HotelBooking> => {
    await delay(100);
    throw new Error('Hotel Booking status backend API is not yet connected in this release.');
  },

  getGuests: async (businessId = 1): Promise<HotelGuest[]> => {
    await delay(100);
    return FALLBACK_GUESTS;
  },

  createGuest: async (guest: Partial<HotelGuest>): Promise<HotelGuest> => {
    await delay(100);
    throw new Error('Hotel Guest registration backend API is not yet connected in this release.');
  },

  addService: async (serviceData: Partial<HotelServiceItem>): Promise<HotelServiceItem> => {
    await delay(100);
    throw new Error('Hotel Folio Service backend API is not yet connected in this release.');
  },
};
