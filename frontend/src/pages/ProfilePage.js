import React, { useEffect, useState } from "react";
import axios from "axios";
import { useToast } from '../context/ToastContext';

export default function ProfilePage() {
  const [user, setUser] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  const API = "http://localhost:5000/api/auth";

  // ---------------------------------------------------
  // FETCH USER FROM LOCAL STORAGE
  // ---------------------------------------------------
  useEffect(() => {
    const saved = localStorage.getItem("user");
    if (saved) setUser(JSON.parse(saved));
  }, []);

  if (!user)
    return (
      <div className="text-center text-xl text-gray-600 mt-10">
        Loading profile...
      </div>
    );

  // ---------------------------------------------------
  // HANDLE INPUT CHANGE
  // ---------------------------------------------------
  const handleChange = (e) => {
    const { name, value } = e.target;
    setUser((prev) => ({ ...prev, [name]: value }));
  };

  // ---------------------------------------------------
  // HANDLE PROFILE UPDATE
  // ---------------------------------------------------
  const handleUpdateProfile = async () => {
    try {
      setLoading(true);

      const token = localStorage.getItem("token");
      const fd = new FormData();

      fd.append("name", user.name);
      fd.append("rollno", user.rollno);
      if (user.newProfilePic) fd.append("profilePic", user.newProfilePic);

      const res = await axios.put(`${API}/update-profile`, fd, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data",
        },
      });

      localStorage.setItem("user", JSON.stringify(res.data.user));
      setUser(res.data.user);
      setEditMode(false);
      toast.success("Profile updated successfully!");
    } catch (err) {
      toast.error(err.response?.data?.message || "Update failed");
    }

    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gray-100 flex justify-center py-10 px-4">
      <div className="w-full max-w-lg bg-white shadow-xl rounded-2xl p-8">

        {/* Avatar */}
        <div className="flex justify-center mb-4">
          <img
            src={
              user.profilePic
                ? `http://localhost:5000${user.profilePic}`
                : "https://via.placeholder.com/150"
            }
            alt="Profile"
            className="w-32 h-32 rounded-full border shadow-sm object-cover"
          />
        </div>

        {/* Profile Picture Upload in Edit Mode */}
        {editMode && (
          <div className="mb-4">
            <label className="text-gray-600 font-medium text-sm">Change Photo</label>
            <input
              type="file"
              onChange={(e) =>
                setUser((prev) => ({ ...prev, newProfilePic: e.target.files[0] }))
              }
              className="mt-2 block w-full text-sm"
            />
          </div>
        )}

        {/* Name */}
        <label className="block mt-3 text-gray-700 font-medium text-sm">
          Full Name
        </label>
        <input
          name="name"
          value={user.name}
          disabled={!editMode}
          onChange={handleChange}
          className={`w-full mt-1 p-2 border rounded-lg ${
            !editMode ? "bg-gray-100" : "bg-white"
          }`}
        />

        {/* Email (NOT EDITABLE) */}
        <label className="block mt-3 text-gray-700 font-medium text-sm">
          Email
        </label>
        <input
          value={user.email}
          disabled
          className="w-full mt-1 p-2 bg-gray-100 border rounded-lg"
        />

        {/* Roll Number */}
        <label className="block mt-3 text-gray-700 font-medium text-sm">
          Roll Number
        </label>
        <input
          name="rollno"
          value={user.rollno || ""}
          disabled={!editMode}
          onChange={handleChange}
          className={`w-full mt-1 p-2 border rounded-lg ${
            !editMode ? "bg-gray-100" : "bg-white"
          }`}
        />

        {/* Buttons */}
        <div className="mt-6 flex gap-4">
          {!editMode ? (
            <button
              onClick={() => setEditMode(true)}
              className="flex-1 bg-blue-600 text-white p-2 rounded-lg hover:bg-blue-700"
            >
              Edit Profile
            </button>
          ) : (
            <>
              <button
                onClick={() => setEditMode(false)}
                className="flex-1 bg-gray-400 text-white p-2 rounded-lg hover:bg-gray-500"
              >
                Cancel
              </button>

              <button
                onClick={handleUpdateProfile}
                className="flex-1 bg-green-600 text-white p-2 rounded-lg hover:bg-green-700"
              >
                {loading ? "Saving..." : "Save Changes"}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
