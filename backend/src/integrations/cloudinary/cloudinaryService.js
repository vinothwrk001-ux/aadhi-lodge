import { v2 as cloudinary } from 'cloudinary';
import env from '../../config/env.js';
import { ApiError } from '../../utils/ApiError.js';

export const isCloudinaryConfigured = () =>
  Boolean(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET);

const configureCloudinary = () => {
  if (!isCloudinaryConfigured()) {
    throw new ApiError(
      503,
      'Cloudinary media credentials are awaiting client configuration.',
      'CLOUDINARY_NOT_CONFIGURED'
    );
  }
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true
  });
};

export const uploadImageBuffer = async (buffer, folder = 'aadhi-aanandha-palace') => {
  configureCloudinary();

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        transformation: [{ quality: 'auto', fetch_format: 'auto' }]
      },
      (error, result) => {
        if (error) return reject(error);
        return resolve({
          url: result.secure_url,
          publicId: result.public_id,
          width: result.width,
          height: result.height
        });
      }
    );
    stream.end(buffer);
  });
};

export const deleteCloudinaryImage = async (publicId) => {
  if (!publicId || !isCloudinaryConfigured()) return null;
  configureCloudinary();
  return cloudinary.uploader.destroy(publicId);
};
