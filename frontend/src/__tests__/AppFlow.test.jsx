import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../context/LanguageContext';
import Navbar from '../components/Navbar';
import BookingSearchWidget from '../components/BookingSearchWidget';
import RoomCard from '../components/RoomCard';

const wrap = (ui) =>
  render(
    <MemoryRouter>
      <LanguageProvider>{ui}</LanguageProvider>
    </MemoryRouter>
  );

describe('Aadhi Aanandha Palace — Frontend Core Flows', () => {
  it('switches language between English and Tamil and updates document lang attribute', () => {
    wrap(<Navbar />);
    expect(screen.getByText('Book Your Stay')).toBeInTheDocument();

    const langBtns = screen.getAllByRole('button', { name: /toggle language/i });
    fireEvent.click(langBtns[0]);

    expect(document.documentElement.lang).toBe('ta');
    expect(screen.getByText('அறை முன்பதிவு')).toBeInTheDocument();

    // Switch back to English for subsequent tests
    fireEvent.click(langBtns[0]);
    expect(document.documentElement.lang).toBe('en');
  });

  it('validates booking dates in BookingSearchWidget and invokes search callback on valid dates', () => {
    const onSearch = vi.fn();
    wrap(
      <BookingSearchWidget
        initialValues={{ checkIn: '2026-12-20', checkOut: '2026-12-22', guests: 2, rooms: 1 }}
        onSearchResults={onSearch}
      />
    );

    const submitBtn = screen.getByRole('button', { name: /search availability/i });
    fireEvent.click(submitBtn);

    expect(onSearch).toHaveBeenCalledWith({
      checkIn: '2026-12-20',
      checkOut: '2026-12-22',
      guests: 2,
      rooms: 1
    });
  });

  it('renders RoomCard with pending tariff state when basePrice is 0 and formatted INR when configured', () => {
    const unconfiguredRoom = {
      _id: 'room1',
      roomNumber: '101',
      roomName: { en: 'Room 101', ta: 'அறை 101' },
      floor: 'ground',
      isAC: true,
      maxGuests: 2,
      basePrice: 0,
      pricingConfigured: false,
      availabilityStatus: 'available',
      images: []
    };

    const { rerender } = wrap(<RoomCard room={unconfiguredRoom} />);
    expect(screen.getByText('Tariff configurable by management')).toBeInTheDocument();

    const configuredRoom = {
      ...unconfiguredRoom,
      basePrice: 2800,
      pricingConfigured: true
    };
    rerender(
      <MemoryRouter>
        <LanguageProvider>
          <RoomCard room={configuredRoom} />
        </LanguageProvider>
      </MemoryRouter>
    );
    expect(screen.getByText('₹2,800')).toBeInTheDocument();
  });
});
