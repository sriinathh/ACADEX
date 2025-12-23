import axios from "axios";

const API = axios.create({
  baseURL: "http://localhost:5000/api/auth",
});

// REGISTER USER (with image)
export const register = async (formData) => {
  return await API.post("/register", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
};

// LOGIN USER
export const login = async (data) => {
  return await API.post("/login", data);
};

// ADMIN LOGIN
export const adminLogin = async (data) => {
  return await API.post("/admin-login", data);
};

// SEND OTP TO EMAIL
export const sendOtp = async (email) => {
  return await API.post("/send-otp", { email });
};

// VERIFY OTP
export const verifyOtp = async (data) => {
  return await API.post("/verify-otp", data);
};

// GOOGLE LOGIN
export const googleLogin = async (data) => {
  return await API.post("/google-login", data);
};
