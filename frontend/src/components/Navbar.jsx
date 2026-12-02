import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { FiMenu, FiUser, FiX } from "react-icons/fi";
import styles from "../styles/Navbar.module.css";

const isTokenExpired = (token) => {
  if (typeof token !== "string") {
    return true;
  }

  try {
    const encodedPayload = token.split(".")[1];
    if (!encodedPayload) {
      return true;
    }

    const payload = JSON.parse(
      window.atob(
        encodedPayload.replace(/-/g, "+").replace(/_/g, "/").padEnd(
          Math.ceil(encodedPayload.length / 4) * 4,
          "=",
        ),
      ),
    );
    return typeof payload.exp !== "number" || payload.exp * 1000 <= Date.now();
  } catch {
    return true;
  }
};

export default function Navbar() {
  const navigate = useNavigate();
  const { isAuthenticated, user, token, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleAccountClick = () => {
    setMobileMenuOpen(false);

    if (isTokenExpired(token)) {
      logout();
      return;
    }

    const dashboardPaths = {
      admin: "/admin/dashboard",
      participant: "/participant/dashboard",
      partner: "/partner/dashboard",
    };
    const dashboardPath = dashboardPaths[user?.role];

    if (!dashboardPath) {
      logout();
      return;
    }

    navigate(dashboardPath);
  };

  const toggleMenu = () => {
    setMobileMenuOpen(!mobileMenuOpen);
  };

  return (
    <nav className={styles["navbar"]}>
      <div className={styles["navbar-container"]}>
        {/* Logo Section */}
        <Link to="/" className={styles["navbar-logo"]}>
          <div className={styles["logo-group"]}>
            <img
              src="/ndma-logo.png"
              alt="NDMA"
              className={styles["logo-icon"]}
              onError={(e) =>
                (e.target.src =
                  "https://via.placeholder.com/40?text=NDMA")
              }
            />
            <div className={styles["logo-text"]}>
              <div className={styles["logo-title"]}>NDMA</div>
              <div className={styles["logo-subtitle"]}>Training Portal</div>
            </div>
          </div>
        </Link>

        {/* Mobile Menu Toggle */}
        <button
          className={styles["mobile-toggle"]}
          onClick={toggleMenu}
          aria-label="Toggle menu"
        >
          {mobileMenuOpen ? <FiX size={24} /> : <FiMenu size={24} />}
        </button>

        {/* Navigation Links */}
        <div
          className={`${styles["navbar-menu"]} ${
            mobileMenuOpen ? styles["active"] : ""
          }`}
        >
          <Link
            to="/"
            className={styles["nav-link"]}
            onClick={() => setMobileMenuOpen(false)}
          >
            Home
          </Link>

          {isAuthenticated && user?.role === "partner" && (
            <Link
              to="/partner/dashboard"
              className={styles["nav-link"]}
              onClick={() => setMobileMenuOpen(false)}
            >
              Dashboard
            </Link>
          )}

          <Link
            to="/calendar"
            className={styles["nav-link"]}
            onClick={() => setMobileMenuOpen(false)}
          >
            Calendar
          </Link>

          <Link
            to="/resources"
            className={styles["nav-link"]}
            onClick={() => setMobileMenuOpen(false)}
          >
            Resources
          </Link>

          <Link
            to="/verify"
            className={styles["nav-link"]}
            onClick={() => setMobileMenuOpen(false)}
          >
            Verify
          </Link>

          {/* Right Section - Auth Buttons */}
          <div className={styles["nav-right"]}>
            {!isAuthenticated ? (
              <>
                <Link
                  to="/login"
                  className={`${styles["nav-link"]} ${styles["login-btn"]}`}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Login
                </Link>
              </>
            ) : (
              <div className={styles["user-menu"]}>
                <button
                  type="button"
                  className={styles["user-account"]}
                  onClick={handleAccountClick}
                  aria-label="Open account dashboard"
                >
                  <FiUser size={16} aria-hidden="true" />
                  <span className={styles["user-name"]}>
                    {user?.email || user?.contactPerson}
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
