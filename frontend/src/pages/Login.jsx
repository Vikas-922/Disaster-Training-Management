import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Navbar from "../components/Navbar";
import { authAPI } from "../utils/api";
import styles from "../styles/Login.module.css";

const demoAccounts = [
  { role: "Admin", email: "admin@ndma.gov.in" },
  { role: "Partner", email: "partner1@ngo.org" },
  { role: "Participant", email: "participant2@gmail.com" },
];

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await authAPI.login(email, password);
      login(response.data.user, response.data.token);
      navigate(
        response.data.user.role === "admin"
          ? "/admin/dashboard"
          : response.data.user.role === "participant"
            ? "/participant/dashboard"
            : "/partner/dashboard",
      );
    } catch (err) {
      setError(
        err.response?.data?.message || "Login failed. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Navbar />
      <div className={styles["login-container"]}>
        <div className={styles["login-card"]}>
          <div className={styles["login-header"]}>
            <h1 className={styles["login-title"]}>
              Disaster Management Portal
            </h1>
            <p className={styles["login-subtitle"]}>
              Real-Time Training Monitoring System
            </p>
          </div>

          {error && <div className="alert alert-danger">{error}</div>}

          <form onSubmit={handleSubmit} className={styles["login-form"]}>
            <div className={styles["login-form-group"]}>
              <label>Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
              />
            </div>

            <div className={styles["login-form-group"]}>
              <label>Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
              />
            </div>

            {/* <div className={styles["login-remember"]}>
            <input type="checkbox" id="remember" />
            <label htmlFor="remember">Remember me</label>
          </div> */}

            <button
              type="submit"
              className={styles["login-btn"]}
              disabled={loading}
            >
              {loading ? "Logging in..." : "Login"}
            </button>
          </form>

          <section className={styles["demo-logins"]} aria-labelledby="demo-logins-title">
            <h2 id="demo-logins-title">Demo logins</h2>
            <ul>
              {demoAccounts.map(({ role, email }) => (
                <li key={role} className={styles["demo-login"]}>
                  <div>
                    <strong>{role}</strong>
                    <span>Email: {email}</span>
                    <span>Password: {email}</span>
                  </div>
                  <button
                    type="button"
                    className={styles["fill-login-btn"]}
                    onClick={() => {
                      setEmail(email);
                      setPassword(email);
                      setError("");
                    }}
                  >
                    Fill login
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <div className={styles["login-footer"]}>
            New Participant?{" "}
            <button
              type="button"
              className={styles["participant-register-link"]}
              onClick={() => navigate("/participant/register")}
            >
              Click here for Registration
            </button>
          </div>

          {/* <div className={styles["login-footer"]}>
            <div>
              <a href="#forgot">Forgot password?</a>
            </div>
          </div> */}
        </div>
      </div>
    </>
  );
}
