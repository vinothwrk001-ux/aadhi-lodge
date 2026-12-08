import { ApiError } from '../utils/ApiError.js';

export const validate = (schema, target = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[target]);
  if (!result.success) {
    return next(
      new ApiError(
        400,
        'Validation failed. Please check the submitted fields.',
        'VALIDATION_ERROR',
        result.error.flatten().fieldErrors
      )
    );
  }
  req[target] = result.data;
  return next();
};
