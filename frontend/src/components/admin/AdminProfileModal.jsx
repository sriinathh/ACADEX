import React, { useState, useEffect } from "react";
import client from "../../api/client";

/**
 * AdminProfileModal.jsx
 *
 * Props:
 * - user        : logged in admin
 * - onClose()   : close modal
 *
 * NOTE: Backend endpoints expected:
 *
 * GET    /api/admin/profile
 * PUT    /api/admin/profile/update
 * PUT    /api/admin/profile/avatar
 * PUT    /api/admin/profile/password
 * GET    /api/admin/activity/logs
 */

export default function AdminProfileModal({ user, onClose }) {
  const [activeTab, setActiveTab] = useState("profile");

  const [form, setForm] = useState({
    name: user?.name || "",
    email: user?.email || "",
    phone: user?.phone || "",
  });

  const [avatarPreview, setAvatarPreview] = useState(user?.avatar || "");
  const [avatarFile, setAvatarFile] = useState(null);

  const [saving, setSaving] = useState(false);
  const [activity, setActivity] = useState([]);
  const [loadingActivity, setLoadingActivity] = useState(false);

  const [passwordData, setPasswordData] = useState({
    oldPass: "",
    newPass: "",
    confirmPass: "",
  });

  const [passwordSaving, setPasswordSaving] = useState(false);

  const closeModal = () => {
    if (saving || passwordSaving) return;
    onClose();
  };

  /***********************
   * Load Admin Activity
   ***********************/
  const loadActivity = async () => {
    setLoadingActivity(true);
    try {
      const res = await client.get("/api/admin/activity/logs");
      setActivity(res.data || []);
    } catch (err) {
      console.error("Activity load failed:", err);
    }
    setLoadingActivity(false);
  };

  useEffect(() => {
    if (activeTab === "activity") loadActivity();
  }, [activeTab]);

  /***********************
   * Update Profile
   ***********************/
  const saveProfile = async () => {
    setSaving(true);
    try {
      await client.put("/api/admin/profile/update", {
        name: form.name,
        email: form.email,
        phone: form.phone,
      });
      alert("Profile updated!");
      closeModal();
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || "Failed to update profile.");
    }
    setSaving(false);
  };

  /***********************
   * Upload Avatar
   ***********************/
  const uploadAvatar = async () => {
    if (!avatarFile) return;

    const fd = new FormData();
    fd.append("avatar", avatarFile);

    setSaving(true);
    try {
      await client.put("/api/admin/profile/avatar", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      alert("Avatar updated.");
      closeModal();
    } catch (err) {
      alert("Avatar upload failed.");
    }
    setSaving(false);
  };

  /***********************
   * Change Password
   ***********************/
  const changePassword = async () => {
    if (passwordData.newPass !== passwordData.confirmPass)
      return alert("New passwords do not match!");

    setPasswordSaving(true);
    try {
      await client.put("/api/admin/profile/password", {
        oldPass: passwordData.oldPass,
        newPass: passwordData.newPass,
      });
      alert("Password updated!");
      setPasswordData({ oldPass: "", newPass: "", confirmPass: "" });
      closeModal();
    } catch (err) {
      alert(err.response?.data?.message || "Password update failed.");
    }
    setPasswordSaving(false);
  };

  /***********************
   * TABS
   ***********************/
  const TAB_LIST = [
    { key: "profile", label: "Profile" },
    { key: "avatar", label: "Avatar" },
    { key: "password", label: "Password" },
    { key: "activity", label: "Activity Logs" },
  ];

  /***********************
   * Dynamic Render
   ***********************/
  const TabContent = () => {
    switch (activeTab) {
      case "profile":
        return renderProfileForm();
      case "avatar":
        return renderAvatarForm();
      case "password":
        return renderPasswordForm();
      case "activity":
        return renderActivityLogs();
      default:
        return null;
    }
  };

  /***********************
   * PROFILE FORM
   ***********************/
  const renderProfileForm = () => (
    <div className="space-y-4">
      <div>
        <label className="block text-xs font-medium text-slate-600">Name</label>
        <input
          className="w-full border px-3 py-2 rounded-xl bg-white mt-1 text-sm"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-600">Email</label>
        <input
          className="w-full border px-3 py-2 rounded-xl bg-white mt-1 text-sm"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-600">Phone</label>
        <input
          className="w-full border px-3 py-2 rounded-xl bg-white mt-1 text-sm"
          value={form.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value })}
        />
      </div>

      <button
        disabled={saving}
        onClick={saveProfile}
        className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-2 rounded-xl text-sm"
      >
        {saving ? "Saving..." : "Save Profile"}
      </button>
    </div>
  );

  /***********************
   * AVATAR FORM
   ***********************/
  const renderAvatarForm = () => (
    <div className="space-y-4">
      <div className="flex justify-center">
        <img
          src={avatarPreview || "/default-avatar.png"}
          className="w-24 h-24 rounded-full border shadow"
          alt="avatar"
        />
      </div>

      <div className="text-center">
        <label className="text-xs">Upload new avatar</label>
        <input
          type="file"
          accept="image/*"
          onChange={(e) => {
            setAvatarFile(e.target.files[0]);
            setAvatarPreview(URL.createObjectURL(e.target.files[0]));
          }}
          className="w-full bg-white border px-3 py-2 rounded-xl mt-2 text-sm"
        />
      </div>

      <button
        disabled={!avatarFile || saving}
        onClick={uploadAvatar}
        className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-2 rounded-xl text-sm"
      >
        {saving ? "Uploading..." : "Update Avatar"}
      </button>
    </div>
  );

  /***********************
   * PASSWORD FORM
   ***********************/
  const renderPasswordForm = () => (
    <div className="space-y-4">
      <div>
        <label className="text-xs font-medium">Old Password</label>
        <input
          type="password"
          className="w-full border px-3 py-2 rounded-xl mt-1 text-sm bg-white"
          value={passwordData.oldPass}
          onChange={(e) =>
            setPasswordData({ ...passwordData, oldPass: e.target.value })
          }
        />
      </div>

      <div>
        <label className="text-xs font-medium">New Password</label>
        <input
          type="password"
          className="w-full border px-3 py-2 rounded-xl mt-1 text-sm bg-white"
          value={passwordData.newPass}
          onChange={(e) =>
            setPasswordData({ ...passwordData, newPass: e.target.value })
          }
        />
      </div>

      <div>
        <label className="text-xs font-medium">Confirm New Password</label>
        <input
          type="password"
          className="w-full border px-3 py-2 rounded-xl mt-1 text-sm bg-white"
          value={passwordData.confirmPass}
          onChange={(e) =>
            setPasswordData({ ...passwordData, confirmPass: e.target.value })
          }
        />
      </div>

      <button
        disabled={passwordSaving}
        onClick={changePassword}
        className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-2 rounded-xl text-sm"
      >
        {passwordSaving ? "Updating..." : "Update Password"}
      </button>
    </div>
  );

  /***********************
   * ACTIVITY LOGS
   ***********************/
  const renderActivityLogs = () => (
    <div className="space-y-4 max-h-[60vh] overflow-auto">
      {loadingActivity ? (
        <p className="text-xs text-slate-500">Loading activity...</p>
      ) : activity.length === 0 ? (
        <p className="text-xs text-slate-500">No activity found.</p>
      ) : (
        activity.map((log, i) => (
          <div
            key={i}
            className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs"
          >
            <p className="font-medium text-slate-800">{log.action}</p>
            <p className="text-slate-600 mt-1">{log.meta}</p>
            <p className="text-[10px] text-slate-500 mt-1">
              {new Date(log.time).toLocaleString()}
            </p>
          </div>
        ))
      )}
    </div>
  );

  return (
    <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-40 p-4">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden">

        {/* HEADER */}
        <div className="flex justify-between items-center px-5 py-4 border-b">
          <h3 className="text-base font-semibold text-slate-900">
            Admin Profile
          </h3>
          <button
            onClick={closeModal}
            className="text-xl text-slate-500 hover:text-slate-700"
          >
            ✕
          </button>
        </div>

        {/* TABS */}
        <div className="flex border-b overflow-x-auto">
          {TAB_LIST.map((t) => (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key)}
              className={`px-4 py-2 text-sm border-b-2 ${
                activeTab === t.key
                  ? "border-indigo-500 text-indigo-600 font-medium"
                  : "border-transparent text-slate-500 hover:text-slate-700"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* CONTENT */}
        <div className="p-5">
          <TabContent />
        </div>
      </div>
    </div>
  );
}
