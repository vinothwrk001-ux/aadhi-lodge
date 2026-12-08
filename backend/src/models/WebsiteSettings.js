import mongoose from 'mongoose';

const localizedTextSchema = new mongoose.Schema(
  {
    en: { type: String, default: '' },
    ta: { type: String, default: '' }
  },
  { _id: false }
);

const websiteSettingsSchema = new mongoose.Schema(
  {
    propertyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Property',
      required: true,
      unique: true
    },
    lodgeName: { type: String, default: 'Aadhi Aanandha Palace' },
    developerBrand: { type: String, default: 'CODEVAP TECHNOLOGIES' },
    logoUrl: { type: String, default: '' },
    logoPublicId: { type: String, default: '' },
    heroTitle: {
      type: localizedTextSchema,
      default: () => ({
        en: 'AADHI AANANDHA PALACE',
        ta: 'ஆதி ஆனந்தா பேலஸ்'
      })
    },
    heroTagline: {
      type: localizedTextSchema,
      default: () => ({
        en: 'Your Comfort, Our Priority.',
        ta: 'உங்கள் வசதியே எங்கள் முன்னுரிமை.'
      })
    },
    heroSubtitle: {
      type: localizedTextSchema,
      default: () => ({
        en: 'A welcoming stay experience in Alandurai, Coimbatore.',
        ta: 'கோயம்புத்தூர் ஆலந்துறையில் அமைதியான மற்றும் இனிமையான தங்குமிட அனுபவம்.'
      })
    },
    heroImageUrl: { type: String, default: '/images/hero-palace.jpg' },
    aboutTitle: {
      type: localizedTextSchema,
      default: () => ({
        en: 'Thoughtful Hospitality in Alandurai',
        ta: 'ஆலந்துறையில் அக்கறையான விருந்தோம்பல்'
      })
    },
    aboutContent: {
      type: localizedTextSchema,
      default: () => ({
        en: 'Aadhi Aanandha Palace offers 9 thoughtfully appointed air-conditioned rooms across the Ground Floor and First Floor in Alandurai, Coimbatore. Designed for calm, restorative stays with dedicated parking and complimentary Wi-Fi.',
        ta: 'கோயம்புத்தூர் ஆலந்துறையில் அமைந்துள்ள ஆதி ஆனந்தா பேலஸ், தரை தளம் மற்றும் முதல் தளத்தில் முழுமையான ஏசி வசதியுடன் கூடிய 9 அறைகள், வாகன நிறுத்துமிடம் மற்றும் இலவச வைஃபை வசதியுடன் அமைதியான தங்குமிடத்தை வழங்குகிறது.'
      })
    },
    aboutImageUrl: { type: String, default: '/images/about-courtyard.jpg' },
    contact: {
      address: {
        type: localizedTextSchema,
        default: () => ({
          en: 'Aadhi Aanandha Palace, Alandurai, Coimbatore, Tamil Nadu, India',
          ta: 'ஆதி ஆனந்தா பேலஸ், ஆலந்துறை, கோயம்புத்தூர், தமிழ்நாடு, இந்தியா'
        })
      },
      phone: { type: String, default: '' },
      whatsappNumber: { type: String, default: '' },
      email: { type: String, default: '' },
      googleMapsEmbedUrl: {
        type: String,
        default: 'https://www.google.com/maps?q=Alandurai,Coimbatore,Tamil+Nadu,India&output=embed'
      },
      googleMapsDirectionsUrl: {
        type: String,
        default: 'https://www.google.com/maps/search/?api=1&query=Alandurai,Coimbatore,Tamil+Nadu,India'
      },
      socialLinks: {
        instagram: { type: String, default: '' },
        facebook: { type: String, default: '' }
      }
    },
    policies: {
      privacy: {
        type: localizedTextSchema,
        default: () => ({
          en: 'We collect only the guest details required to confirm and manage your stay at Aadhi Aanandha Palace. Payment card credentials are never stored on our servers. WhatsApp notifications are sent only when you opt in.',
          ta: 'ஆதி ஆனந்தா பேலஸில் உங்கள் முன்பதிவை உறுதிப்படுத்தவும் நிர்வகிக்கவும் தேவையான விருந்தினர் விவரங்கள் மட்டுமே சேகரிக்கப்படுகின்றன. கட்டண அட்டை விவரங்கள் எங்கள் சேவையகத்தில் சேமிக்கப்படுவதில்லை.'
        })
      },
      terms: {
        type: localizedTextSchema,
        default: () => ({
          en: 'Valid government-issued photo identification is required at check-in as per local hospitality regulations. Check-in and check-out timings apply as configured by the lodge management.',
          ta: 'உள்ளூர் விருந்தோம்பல் விதிமுறைகளின்படி செக்-இன் செய்யும்போது செல்லுபடியாகும் அரசு புகைப்பட அடையாள அட்டை அவசியம்.'
        })
      },
      cancellation: {
        type: localizedTextSchema,
        default: () => ({
          en: 'Eligible bookings may be cancelled through the booking lookup portal or by contacting the lodge desk. Refund eligibility and processing timelines follow the property cancellation policy configured by management.',
          ta: 'தகுதியான முன்பதிவுகளை முன்பதிவு தேடல் பக்கம் மூலமாகவோ அல்லது நிர்வாகத்தைத் தொடர்பு கொண்டோ ரத்து செய்யலாம்.'
        })
      }
    },
    bookingConfig: {
      holdMinutes: { type: Number, default: 15, min: 5, max: 120 },
      manualApprovalRequired: { type: Boolean, default: false },
      checkInTime: { type: String, default: '12:00 PM' },
      checkOutTime: { type: String, default: '11:00 AM' },
      defaultTaxPercent: { type: Number, default: 0, min: 0, max: 40 },
      currency: { type: String, default: 'INR' },
      freeCancellationHours: { type: Number, default: 24, min: 0 }
    }
  },
  { timestamps: true }
);

export default mongoose.model('WebsiteSettings', websiteSettingsSchema);
