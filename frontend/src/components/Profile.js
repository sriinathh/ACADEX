import React, { useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";

export default function Profile() {
  const { user, setUser } = useContext(AuthContext);
  const navigate = useNavigate();

  const logout = () => {
    localStorage.removeItem("token");
    setUser(null);
    navigate("/");
  };

  return (
    <div className="container center">
      <h2>My Profile</h2>
      {user?.avatar && (
        <img
          src={`http://localhost:5000${user.avatar}`}
          alt="avatar"
          style={{ width: 120, borderRadius: "50%" }}
        />
      )}
      <p><strong>Name:</strong> {user?.name}</p>
      <p><strong>Email:</strong> {user?.email}</p>
      <p><strong>Role:</strong> {user?.role}</p>
      {user?.college && <p><strong>College:</strong> {user.college}</p>}
      {user?.branch && <p><strong>Branch:</strong> {user.branch}</p>}
      <button onClick={logout}>Logout</button>
    </div>
  );
}
