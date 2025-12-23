import React, { useContext } from "react";
import { AuthContext } from "../context/AuthContext";
export default function ProfilePage() {
  const { user } = useContext(AuthContext);

  if (!user) return <p>Loading...</p>;

  return (
    <div className="p-8">
      <div className="bg-white rounded-xl shadow-lg p-6 max-w-md mx-auto text-center">
        <img
          src={user.avatar || "https://via.placeholder.com/150"}
          alt="profile"
          className="w-32 h-32 mx-auto rounded-full mb-4 border-4 border-sky-400"
        />
        <h2 className="text-2xl font-bold text-sky-900 mb-2">{user.name}</h2>
        <p className="text-sky-700 mb-1">{user.email}</p>
        <p className="text-sky-700 capitalize">{user.role}</p>
        {user.role === "student" && (
          <>
            <p className="mt-2 text-sky-600">Branch: {user.branch}</p>
            
          </>
        )}
      </div>
    </div>
  );
}
