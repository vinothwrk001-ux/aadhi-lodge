const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Aadhi Aanandha Palace — Lodge Booking & Management API',
    version: '1.0.0',
    description:
      'Production REST API for Aadhi Aanandha Palace (Alandurai, Coimbatore), engineered by CODEVAP TECHNOLOGIES.'
  },
  servers: [
    {
      url: '/api/v1',
      description: 'API v1'
    }
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT'
      }
    }
  },
  paths: {
    '/health': {
      get: {
        summary: 'API & Integration Health Status',
        responses: { 200: { description: 'OK' } }
      }
    },
    '/public/site': {
      get: {
        summary: 'Fetch property settings, categories, gallery, and integration flags',
        responses: { 200: { description: 'Site configuration data' } }
      }
    },
    '/rooms': {
      get: {
        summary: 'List all active rooms for the property',
        responses: { 200: { description: 'Room list' } }
      }
    },
    '/availability': {
      get: {
        summary: 'Real-time availability check for date range and guest count',
        parameters: [
          { name: 'checkIn', in: 'query', required: true, schema: { type: 'string', format: 'date' } },
          { name: 'checkOut', in: 'query', required: true, schema: { type: 'string', format: 'date' } },
          { name: 'guests', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'rooms', in: 'query', schema: { type: 'integer', default: 1 } }
        ],
        responses: { 200: { description: 'Available and unavailable rooms with pricing quotes' } }
      }
    },
    '/bookings': {
      post: {
        summary: 'Create a concurrency-safe booking reservation hold',
        responses: {
          201: { description: 'Booking hold created' },
          409: { description: 'Room unavailable or blocked' }
        }
      }
    },
    '/bookings/lookup': {
      get: {
        summary: 'Lookup booking by bookingReference and phone',
        responses: { 200: { description: 'Booking details' } }
      }
    },
    '/bookings/cancel': {
      post: {
        summary: 'Cancel eligible booking as customer',
        responses: { 200: { description: 'Booking cancelled and inventory released' } }
      }
    },
    '/payments/create-order': {
      post: {
        summary: 'Create Razorpay order for booking hold',
        responses: { 200: { description: 'Razorpay order payload' } }
      }
    },
    '/payments/verify': {
      post: {
        summary: 'Verify Razorpay payment signature server-side and confirm booking',
        responses: { 200: { description: 'Confirmed booking' } }
      }
    },
    '/auth/login': {
      post: {
        summary: 'Admin login (JWT + HTTP-only refresh cookie)',
        responses: { 200: { description: 'Authenticated' } }
      }
    },
    '/admin/dashboard': {
      get: {
        summary: 'MongoDB aggregation KPIs and analytics charts',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Analytics overview' } }
      }
    },
    '/admin/rooms': {
      get: {
        summary: 'List all rooms, categories, and maintenance blocks',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Admin room inventory' } }
      }
    },
    '/admin/bookings': {
      get: {
        summary: 'List, search, and filter bookings',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Paginated bookings' } }
      }
    },
    '/admin/reports': {
      get: {
        summary: 'Generate JSON, XLSX, or PDF operational reports',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Report payload or binary file' } }
      }
    },
    '/webhooks/razorpay': {
      post: {
        summary: 'Razorpay verified payment/refund webhook',
        responses: { 200: { description: 'Acknowledged' } }
      }
    },
    '/webhooks/whatsapp': {
      get: {
        summary: 'Meta WhatsApp webhook verification challenge',
        responses: { 200: { description: 'Challenge echo' } }
      },
      post: {
        summary: 'Meta WhatsApp delivery status webhook',
        responses: { 200: { description: 'Acknowledged' } }
      }
    }
  }
};

export default openApiSpec;
