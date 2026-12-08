const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Returns today's calendar date string (YYYY-MM-DD) in Asia/Kolkata (+05:30).
 */
export const getTodayIST = (now = new Date()) => {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
  return formatter.format(now);
};

/**
 * Parses a YYYY-MM-DD string into canonical UTC midnight Date.
 * Ensures consistent date math regardless of host OS timezone.
 */
export const parseISODateOnly = (dateStr) => {
  if (typeof dateStr !== 'string' || !DATE_RE.test(dateStr)) {
    return null;
  }
  const [year, month, day] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() !== month - 1 ||
    dt.getUTCDate() !== day
  ) {
    return null;
  }
  return dt;
};

export const formatUTCDateOnly = (date) => {
  const dt = date instanceof Date ? date : new Date(date);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const addDaysUTC = (date, days) => {
  const dt = new Date(date.getTime());
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt;
};

export const calculateNights = (checkInDate, checkOutDate) => {
  const diffMs = checkOutDate.getTime() - checkInDate.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
};

/**
 * Enumerates every occupied night key (YYYY-MM-DD) in [checkInDate, checkOutDate).
 */
export const enumerateNightDates = (checkInDate, checkOutDate) => {
  const nights = calculateNights(checkInDate, checkOutDate);
  const result = [];
  for (let i = 0; i < nights; i += 1) {
    result.push(formatUTCDateOnly(addDaysUTC(checkInDate, i)));
  }
  return result;
};

export const formatDisplayDateIST = (date, locale = 'en-IN') => {
  const dt = date instanceof Date ? date : new Date(date);
  return new Intl.DateTimeFormat(locale, {
    timeZone: 'UTC',
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).format(dt);
};

export const validateDateRange = (checkInStr, checkOutStr, { allowPast = false } = {}) => {
  const checkInDate = parseISODateOnly(checkInStr);
  const checkOutDate = parseISODateOnly(checkOutStr);

  if (!checkInDate || !checkOutDate) {
    return { valid: false, message: 'Invalid check-in or check-out date format (expected YYYY-MM-DD).' };
  }

  if (!allowPast) {
    const todayStr = getTodayIST();
    const todayDate = parseISODateOnly(todayStr);
    if (checkInDate.getTime() < todayDate.getTime()) {
      return { valid: false, message: 'Check-in date cannot be in the past.' };
    }
  }

  const nights = calculateNights(checkInDate, checkOutDate);
  if (nights <= 0) {
    return { valid: false, message: 'Check-out date must be after check-in date.' };
  }
  if (nights > 60) {
    return { valid: false, message: 'Maximum stay duration per online booking is 60 nights.' };
  }

  return {
    valid: true,
    checkInDate,
    checkOutDate,
    nights,
    nightKeys: enumerateNightDates(checkInDate, checkOutDate)
  };
};
