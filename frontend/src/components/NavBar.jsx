import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';

export default function NavBar() {
  const [q, setQ] = useState('');
  const [user, setUser] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();

  // Watch localStorage EVERY TIME route changes
  useEffect(() => {
    const stored = localStorage.getItem("user");
    setUser(stored ? JSON.parse(stored) : null);
  }, [location]);   // ⬅ reruns every time user navigates (including after login)

  const logout = () => {
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    setUser(null);
    navigate("/");
  };

  const submit = (e) => {
    e.preventDefault();
    navigate(`/search?q=${encodeURIComponent(q)}`);
  };

  return (
    <header
      style={{
        backgroundColor: "#4A004E",
        padding: "15px 20px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        color: "white",
        borderBottom: "2px solid #ff99cc",
      }}
    >
      <Link to="/" style={{ color: "white", fontSize: "24px", fontWeight: "bold", textDecoration: "none" }}>
        Food-A-Holic
      </Link>

      <form onSubmit={submit} style={{ display: "flex", alignItems: "center", gap: "8px" }}>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search recipes..."
          style={{
            padding: "8px 12px",
            borderRadius: "6px",
            border: "1px solid #ccc",
            width: "240px",
            fontSize: "14px",
          }}
        />

        <button
          type="submit"
          style={{
            padding: "8px 14px",
            borderRadius: "6px",
            backgroundColor: "#ff007f",
            color: "white",
            border: "none",
            cursor: "pointer",
            fontWeight: "bold",
          }}
        >
          Search
        </button>
      </form>

      <nav style={{ display: "flex", alignItems: "center", gap: "15px" }}>
        <Link to="/favorites" style={{ color: "white", fontSize: "18px", textDecoration: "none" }}>
          Favorites
        </Link>

        {!user ? (
          <>
            <Link to="/login" style={{ color: "white", fontSize: "18px", textDecoration: "none" }}>
              Login
            </Link>

            <Link to="/signup" style={{ color: "white", fontSize: "18px", textDecoration: "none" }}>
              Signup
            </Link>
          </>
        ) : (
          <>
            <span style={{ color: "white", fontSize: "16px" }}>
              Hi, {user.name}
            </span>

            <button
              onClick={logout}
              style={{
                background: "#FF3366",
                color: "white",
                border: "none",
                padding: "8px 12px",
                borderRadius: "6px",
                cursor: "pointer",
              }}
            >
              Logout
            </button>
          </>
        )}
      </nav>
    </header>
  );
}
