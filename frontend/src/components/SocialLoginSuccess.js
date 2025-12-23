import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";

export default function SocialLoginSuccess() {
  const navigate = useNavigate();

  useEffect(() => {
    // After social login, redirect to home page
    setTimeout(() => {
      navigate("/home");
    }, 1500);
  }, [navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center flex-col bg-gray-900 text-white">
      <h1 className="text-4xl font-bold text-green-400">Login Successful</h1>
      <p className="text-gray-300 mt-4">Redirecting to your dashboard...</p>
    </div>
  );
}
