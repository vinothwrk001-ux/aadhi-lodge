import { Property, WebsiteSettings } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';

export const DEFAULT_PROPERTY_SLUG = 'aadhi-aanandha-palace';

export const resolveProperty = async (slug = DEFAULT_PROPERTY_SLUG) => {
  const property = await Property.findOne({ slug, isActive: true }).lean();
  if (!property) {
    throw new ApiError(
      503,
      'Property configuration not initialized. Run database setup first.',
      'PROPERTY_NOT_INITIALIZED'
    );
  }
  return property;
};

export const getPropertySettings = async (propertyId) => {
  let settings = await WebsiteSettings.findOne({ propertyId }).lean();
  if (!settings) {
    settings = await WebsiteSettings.create({ propertyId });
    settings = settings.toObject();
  }
  return settings;
};
