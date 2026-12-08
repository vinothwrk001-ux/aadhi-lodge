import ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';
import mongoose from 'mongoose';
import { Booking, CancellationRecord, Payment, Room, RoomNightLock } from '../models/index.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import {
  addDaysUTC,
  formatDisplayDateIST,
  getTodayIST,
  parseISODateOnly
} from '../utils/dateUtils.js';

const resolveRange = (period, fromDate, toDate) => {
  const todayDate = parseISODateOnly(getTodayIST());
  if (fromDate && toDate) {
    const start = parseISODateOnly(fromDate);
    const end = parseISODateOnly(toDate);
    if (start && end && end >= start) {
      return { start, end: addDaysUTC(end, 1) };
    }
  }
  if (period === 'daily') {
    return { start: todayDate, end: addDaysUTC(todayDate, 1) };
  }
  if (period === 'weekly') {
    return { start: addDaysUTC(todayDate, -6), end: addDaysUTC(todayDate, 1) };
  }
  // default monthly
  const monthStart = new Date(Date.UTC(todayDate.getUTCFullYear(), todayDate.getUTCMonth(), 1));
  return { start: monthStart, end: addDaysUTC(todayDate, 1) };
};

export const generateReport = asyncHandler(async (req, res) => {
  const {
    type = 'bookings',
    period = 'monthly',
    fromDate,
    toDate,
    format = 'json'
  } = req.query;

  const propertyId = new mongoose.Types.ObjectId(req.propertyId);
  const { start, end } = resolveRange(period, fromDate, toDate);

  let title = 'Aadhi Aanandha Palace — Report';
  let columns = [];
  let rows = [];
  let summary = {};

  if (type === 'bookings' || type === 'revenue') {
    title =
      type === 'revenue'
        ? 'Aadhi Aanandha Palace — Revenue Report'
        : `Aadhi Aanandha Palace — ${period.toUpperCase()} Booking Report`;

    const bookings = await Booking.find({
      propertyId,
      createdAt: { $gte: start, $lt: end }
    })
      .populate('customer', 'fullName phone')
      .sort({ createdAt: -1 })
      .lean();

    columns = [
      { header: 'Booking Ref', key: 'bookingReference', width: 20 },
      { header: 'Guest Name', key: 'guestName', width: 24 },
      { header: 'Phone', key: 'phone', width: 16 },
      { header: 'Rooms', key: 'rooms', width: 18 },
      { header: 'Check-In', key: 'checkIn', width: 15 },
      { header: 'Check-Out', key: 'checkOut', width: 15 },
      { header: 'Nights', key: 'nights', width: 10 },
      { header: 'Booking Status', key: 'bookingStatus', width: 16 },
      { header: 'Payment Status', key: 'paymentStatus', width: 16 },
      { header: 'Total (INR)', key: 'totalAmount', width: 14 }
    ];

    rows = bookings.map((b) => ({
      bookingReference: b.bookingReference,
      guestName: b.customer?.fullName || 'Guest',
      phone: b.customer?.phone || '',
      rooms: (b.rooms || []).map((r) => r.roomNumber).join(', '),
      checkIn: formatDisplayDateIST(b.checkInDate),
      checkOut: formatDisplayDateIST(b.checkOutDate),
      nights: b.nights,
      bookingStatus: b.bookingStatus,
      paymentStatus: b.paymentStatus,
      totalAmount: b.totalAmount
    }));

    summary = {
      totalBookings: bookings.length,
      confirmedBookings: bookings.filter((b) =>
        ['confirmed', 'checked_in', 'checked_out'].includes(b.bookingStatus)
      ).length,
      totalPaidRevenue: bookings
        .filter((b) => b.paymentStatus === 'paid')
        .reduce((s, b) => s + (b.totalAmount || 0), 0)
    };
  } else if (type === 'occupancy') {
    title = 'Aadhi Aanandha Palace — Occupancy Report';
    const totalRooms = await Room.countDocuments({ propertyId, isActive: true });
    const locks = await RoomNightLock.aggregate([
      {
        $match: {
          propertyId,
          status: 'confirmed',
          createdAt: { $gte: start, $lt: end }
        }
      },
      { $group: { _id: '$nightDate', occupiedRooms: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]);

    columns = [
      { header: 'Date', key: 'date', width: 16 },
      { header: 'Occupied Rooms', key: 'occupiedRooms', width: 18 },
      { header: 'Total Rooms', key: 'totalRooms', width: 16 },
      { header: 'Occupancy (%)', key: 'occupancyPercent', width: 16 }
    ];

    rows = locks.map((l) => ({
      date: l._id,
      occupiedRooms: l.occupiedRooms,
      totalRooms,
      occupancyPercent: totalRooms > 0 ? Math.round((l.occupiedRooms / totalRooms) * 100) : 0
    }));

    summary = {
      totalRooms,
      nightsTracked: rows.length,
      averageOccupancyPercent:
        rows.length > 0
          ? Math.round(rows.reduce((s, r) => s + r.occupancyPercent, 0) / rows.length)
          : 0
    };
  } else if (type === 'cancellations') {
    title = 'Aadhi Aanandha Palace — Cancellation Report';
    const records = await CancellationRecord.find({
      propertyId,
      processedAt: { $gte: start, $lt: end }
    })
      .populate('booking', 'bookingReference totalAmount')
      .populate('customer', 'fullName phone')
      .sort({ processedAt: -1 })
      .lean();

    columns = [
      { header: 'Booking Ref', key: 'bookingReference', width: 20 },
      { header: 'Customer', key: 'customerName', width: 24 },
      { header: 'Cancelled By', key: 'cancelledBy', width: 14 },
      { header: 'Reason', key: 'reason', width: 28 },
      { header: 'Fee (INR)', key: 'cancellationFee', width: 14 },
      { header: 'Refund (INR)', key: 'refundAmount', width: 14 },
      { header: 'Refund Status', key: 'refundStatus', width: 16 }
    ];

    rows = records.map((r) => ({
      bookingReference: r.booking?.bookingReference || '',
      customerName: r.customer?.fullName || '',
      cancelledBy: r.cancelledBy,
      reason: r.reason || '-',
      cancellationFee: r.cancellationFee,
      refundAmount: r.refundAmount,
      refundStatus: r.refundStatus
    }));

    summary = {
      totalCancellations: records.length,
      totalRefundAmount: records.reduce((s, r) => s + (r.refundAmount || 0), 0)
    };
  } else if (type === 'payments') {
    title = 'Aadhi Aanandha Palace — Payment Report';
    const payments = await Payment.find({
      propertyId,
      createdAt: { $gte: start, $lt: end }
    })
      .populate('booking', 'bookingReference')
      .sort({ createdAt: -1 })
      .lean();

    columns = [
      { header: 'Payment Ref', key: 'paymentReference', width: 20 },
      { header: 'Booking Ref', key: 'bookingReference', width: 20 },
      { header: 'Gateway', key: 'gateway', width: 14 },
      { header: 'Method', key: 'method', width: 14 },
      { header: 'Amount (INR)', key: 'amount', width: 14 },
      { header: 'Status', key: 'paymentStatus', width: 16 },
      { header: 'Refund Status', key: 'refundStatus', width: 16 }
    ];

    rows = payments.map((p) => ({
      paymentReference: p.paymentReference,
      bookingReference: p.booking?.bookingReference || '',
      gateway: p.gateway,
      method: p.method || '-',
      amount: p.amount,
      paymentStatus: p.paymentStatus,
      refundStatus: p.refundStatus
    }));

    summary = {
      totalTransactions: payments.length,
      capturedAmount: payments
        .filter((p) => p.paymentStatus === 'captured')
        .reduce((s, p) => s + (p.amount || 0), 0)
    };
  } else {
    throw new ApiError(400, 'Unsupported report type.', 'INVALID_REPORT_TYPE');
  }

  if (format === 'xlsx') {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'CODEVAP TECHNOLOGIES';
    const sheet = workbook.addWorksheet('Report');
    sheet.columns = columns;
    sheet.getRow(1).font = { bold: true };
    rows.forEach((row) => sheet.addRow(row));

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="aap-${type}-report.xlsx"`
    );
    await workbook.xlsx.write(res);
    return res.end();
  }

  if (format === 'pdf') {
    const doc = new PDFDocument({ margin: 40, size: 'A4', layout: 'landscape' });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="aap-${type}-report.pdf"`);
    doc.pipe(res);

    doc.fontSize(16).text(title, { align: 'left' });
    doc
      .fontSize(9)
      .fillColor('#555555')
      .text(
        `Period: ${formatDisplayDateIST(start)} to ${formatDisplayDateIST(
          addDaysUTC(end, -1)
        )}  |  Generated by CODEVAP TECHNOLOGIES`,
        { align: 'left' }
      );
    doc.moveDown(1);

    const colWidth = Math.floor(740 / Math.max(1, columns.length));
    let y = doc.y;
    doc.fontSize(8).fillColor('#171A19');
    columns.forEach((c, idx) => {
      doc.text(c.header, 40 + idx * colWidth, y, { width: colWidth - 4, ellipsis: true });
    });
    y += 16;
    doc.moveTo(40, y - 3).lineTo(780, y - 3).stroke('#CCCCCC');

    rows.slice(0, 150).forEach((row) => {
      if (y > 530) {
        doc.addPage({ size: 'A4', layout: 'landscape', margin: 40 });
        y = 40;
      }
      columns.forEach((c, idx) => {
        doc.text(String(row[c.key] ?? ''), 40 + idx * colWidth, y, {
          width: colWidth - 4,
          ellipsis: true
        });
      });
      y += 15;
    });

    doc.end();
    return undefined;
  }

  return res.json({
    success: true,
    data: {
      title,
      period,
      range: {
        start: formatDisplayDateIST(start),
        end: formatDisplayDateIST(addDaysUTC(end, -1))
      },
      summary,
      columns,
      rows
    }
  });
});
