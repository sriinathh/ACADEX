import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

export default function SocialSuccess() {
  const navigate = useNavigate();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    const user = {
      fullname: params.get("fullname"),
      email: params.get("email"),
      profilePic: params.get("profilePic"),
    };

    localStorage.setItem("studentAccount", JSON.stringify(user));

    navigate("/home");
  }, []);

  return <p className="text-center mt-20">Logging in...</p>;
}
