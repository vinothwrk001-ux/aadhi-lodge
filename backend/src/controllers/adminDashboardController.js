import mongoose from 'mongoose';
import { Booking, Payment, Room, RoomNightLock } from '../models/index.js';
import { asyncHandler } from '../utils/ApiError.js';
import { addDaysUTC, getTodayIST, parseISODateOnly } from '../utils/dateUtils.js';
import { releaseExpiredHolds } from '../services/availabilityService.js';

export const getDashboardOverview = asyncHandler(async (req, res) => {
  const propertyId = new mongoose.Types.ObjectId(req.propertyId);
  await releaseExpiredHolds(propertyId);

  const todayStr = getTodayIST();
  const todayDate = parseISODateOnly(todayStr);
  const tomorrowDate = addDaysUTC(todayDate, 1);
  const monthStart = new Date(Date.UTC(todayDate.getUTCFullYear(), todayDate.getUTCMonth(), 1));
  const thirtyDaysAgo = addDaysUTC(todayDate, -29);
  const sixMonthsAgo = new Date(Date.UTC(todayDate.getUTCFullYear(), todayDate.getUTCMonth() - 5, 1));

  const [
    totalRooms,
    occupiedTodayLocks,
    upcomingCheckIns,
    upcomingCheckOuts,
    todayBookings,
    totalConfirmedBookings,
    pendingPayments,
    cancellationCount,
    revenueAgg,
    monthlyRevenueAgg,
    dailyTrendsAgg,
    monthlyRevenueTrendAgg,
    paymentBreakdownAgg,
    statusDistAgg,
    occupancyTrendAgg
  ] = await Promise.all([
    Room.countDocuments({ propertyId, isActive: true }),
    RoomNightLock.distinct('room', {
      propertyId,
      nightDate: todayStr,
      $or: [{ status: 'confirmed' }, { holdExpiresAt: { $gt: new Date() } }]
    }),
    Booking.countDocuments({
      propertyId,
      checkInDate: { $gte: todayDate, $lt: tomorrowDate },
      bookingStatus: { $in: ['confirmed', 'pending_approval'] }
    }),
    Booking.countDocuments({
      propertyId,
      checkOutDate: { $gte: todayDate, $lt: tomorrowDate },
      bookingStatus: { $in: ['confirmed', 'checked_in'] }
    }),
    Booking.countDocuments({
      propertyId,
      createdAt: { $gte: todayDate }
    }),
    Booking.countDocuments({
      propertyId,
      bookingStatus: { $in: ['confirmed', 'checked_in', 'checked_out'] }
    }),
    Booking.countDocuments({
      propertyId,
      paymentStatus: { $in: ['pending', 'hold'] },
      bookingStatus: { $nin: ['cancelled', 'expired'] }
    }),
    Booking.countDocuments({
      propertyId,
      bookingStatus: 'cancelled'
    }),
    Payment.aggregate([
      { $match: { propertyId, paymentStatus: { $in: ['captured', 'partially_refunded'] } } },
      { $group: { _id: null, total: { $sum: { $subtract: ['$amount', '$refundAmount'] } } } }
    ]),
    Payment.aggregate([
      {
        $match: {
          propertyId,
          paymentStatus: { $in: ['captured', 'partially_refunded'] },
          paidAt: { $gte: monthStart }
        }
      },
      { $group: { _id: null, total: { $sum: { $subtract: ['$amount', '$refundAmount'] } } } }
    ]),
    Booking.aggregate([
      { $match: { propertyId, createdAt: { $gte: thirtyDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'Asia/Kolkata' } },
          bookings: { $sum: 1 },
          revenue: {
            $sum: {
              $cond: [{ $eq: ['$paymentStatus', 'paid'] }, '$totalAmount', 0]
            }
          }
        }
      },
      { $sort: { _id: 1 } }
    ]),
    Payment.aggregate([
      {
        $match: {
          propertyId,
          paymentStatus: { $in: ['captured', 'partially_refunded'] },
          paidAt: { $gte: sixMonthsAgo }
        }
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$paidAt', timezone: 'Asia/Kolkata' } },
          revenue: { $sum: { $subtract: ['$amount', '$refundAmount'] } },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]),
    Payment.aggregate([
      { $match: { propertyId, paymentStatus: 'captured' } },
      {
        $group: {
          _id: { $ifNull: ['$method', '$gateway'] },
          amount: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      }
    ]),
    Booking.aggregate([
      { $match: { propertyId } },
      { $group: { _id: '$bookingStatus', count: { $sum: 1 } } }
    ]),
    RoomNightLock.aggregate([
      {
        $match: {
          propertyId,
          status: 'confirmed',
          nightDate: { $gte: todayStr }
        }
      },
      { $group: { _id: '$nightDate', occupiedRooms: { $sum: 1 } } },
      { $sort: { _id: 1 } },
      { $limit: 14 }
    ])
  ]);

  const occupiedRooms = occupiedTodayLocks.length;
  const availableRoomsToday = Math.max(0, totalRooms - occupiedRooms);

  res.json({
    success: true,
    data: {
      kpis: {
        totalRooms,
        availableRoomsToday,
        occupiedRooms,
        upcomingCheckIns,
        upcomingCheckOuts,
        todayBookings,
        totalConfirmedBookings,
        pendingPayments,
        cancellationCount,
        totalRevenue: revenueAgg[0]?.total || 0,
        monthlyRevenue: monthlyRevenueAgg[0]?.total || 0
      },
      charts: {
        dailyBookings: dailyTrendsAgg.map((d) => ({
          date: d._id,
          bookings: d.bookings,
          revenue: d.revenue
        })),
        monthlyRevenue: monthlyRevenueTrendAgg.map((m) => ({
          month: m._id,
          revenue: m.revenue,
          count: m.count
        })),
        occupancyTrends: occupancyTrendAgg.map((o) => ({
          date: o._id,
          occupiedRooms: o.occupiedRooms,
          occupancyPercent: totalRooms > 0 ? Math.round((o.occupiedRooms / totalRooms) * 100) : 0
        })),
        paymentBreakdown: paymentBreakdownAgg.map((p) => ({
          method: p._id || 'unknown',
          amount: p.amount,
          count: p.count
        })),
        bookingStatusDistribution: statusDistAgg.map((s) => ({
          status: s._id,
          count: s.count
        }))
      }
    }
  });
});
