import api from './api';

export const fetchPublicSiteData = async () => {
  const res = await api.get('/public/site');
  return res.data.data;
};

export const fetchPublicRooms = async () => {
  const res = await api.get('/rooms');
  return res.data.data.rooms;
};

export const fetchPublicRoomById = async (id) => {
  const res = await api.get(`/rooms/${id}`);
  return res.data.data.room;
};

export const checkRoomAvailability = async ({ checkIn, checkOut, guests, rooms }) => {
  const res = await api.get('/availability', {
    params: { checkIn, checkOut, guests, rooms }
  });
  return res.data.data;
};

export const fetchBookingQuote = async (payload) => {
  const res = await api.post('/bookings/quote', payload);
  return res.data.data;
};

export const createBooking = async (payload) => {
  const res = await api.post('/bookings', payload);
  return res.data.data;
};

export const createPaymentOrder = async (bookingId) => {
  const res = await api.post('/payments/create-order', { bookingId });
  return res.data.data;
};

export const verifyPayment = async (payload) => {
  const res = await api.post('/payments/verify', payload);
  return res.data.data;
};

export const lookupBooking = async ({ bookingReference, phone }) => {
  const res = await api.get('/bookings/lookup', {
    params: { bookingReference, phone }
  });
  return res.data.data;
};

export const cancelBookingAsCustomer = async (payload) => {
  const res = await api.post('/bookings/cancel', payload);
  return res.data.data;
};
