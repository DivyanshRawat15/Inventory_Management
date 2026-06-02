const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phonePattern = /^[0-9]{10,15}$/;

export const validateUserFields = ({
  name,
  email,
  password,
  number,
  requirePassword = true,
}) => {
  if (!name?.trim()) {
    return "Name is required";
  }

  if (!email?.trim()) {
    return "Email is required";
  }

  if (!emailPattern.test(email.trim())) {
    return "Enter a valid email address";
  }

  if (requirePassword && !password) {
    return "Password is required";
  }

  if (number && !phonePattern.test(String(number).trim())) {
    return "Phone number must be 10 to 15 digits";
  }

  return null;
};

export const normalizeUserImage = (file) => file?.path || null;
