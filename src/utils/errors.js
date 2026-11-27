export class ApiError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

export function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

export function validatePassword(password) {
  const errors = [];
  if (typeof password !== "string" || !/[A-Z]/.test(password)) {
    errors.push("Password must contain at least one uppercase letter.");
  }
  if (typeof password !== "string" || !/[a-z]/.test(password)) {
    errors.push("Password must contain at least one lowercase letter.");
  }
  if (typeof password !== "string" || password.length < 6) {
    errors.push("Password must be at least 6 characters long.");
  }
  return errors;
}

export function publicUser(user) {
  return {
    _id: user._id?.toString?.() || user._id,
    name: user.name,
    email: user.email,
    photoURL: user.photoURL || "",
  };
}
