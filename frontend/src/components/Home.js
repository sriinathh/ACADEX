import React, { useContext } from "react";
import { AuthContext } from "../context/AuthContext";


export default function Home() {
  const { user } = useContext(AuthContext);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-50 to-cyan-50">
      <h1 className="text-4xl font-bold text-gray-800">
        Welcome, {user?.email}
      </h1>
    </div>
  );
}
