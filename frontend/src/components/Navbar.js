import React from "react";
import { Link } from "react-router-dom";

export default function Navbar() {
  return (
    <div className="bg-sky-700 text-white flex justify-between items-center px-6 py-3 shadow-md">
      <h1 className="text-2xl font-bold">LearnSphere</h1>
      <div className="space-x-6">
        <Link to="/" className="hover:text-sky-200">Home</Link>
        <Link to="/register" className="hover:text-sky-200">Register</Link>
        <Link to="/login" className="hover:text-sky-200">Login</Link>
      </div>
    </div>
  );
}
