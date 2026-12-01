import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import LocationMap from "../components/LocationMap";
import { trainingAPI } from "../utils/api";
import styles from "../styles/Form.module.css";
import { FiDownload } from "react-icons/fi";

const ViewField = ({ label, value }) => (
  <div className={styles["form-group"]} style={{ pointerEvents: "none" }}>
    <label>{label}</label>
    <div
      style={{
        padding: "10px 12px",
        border: "1px solid #d1d5db",
        borderRadius: "6px",
        backgroundColor: "#f9fafb",
        fontSize: "13px",
        color: "#374151",
        minHeight: "36px",
        display: "flex",
        alignItems: "center",
      }}
    >
      {value || "-"}
    </div>
  </div>
);

export default function ViewTraining() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [training, setTraining] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const loggedInUser = JSON.parse(localStorage.getItem("user"));

  useEffect(() => {
    fetchTrainingData();
  }, [id]);

  const fetchTrainingData = async () => {
    try {
      const response = await trainingAPI.getById(id);
      setTraining(response.data);
      setError("");
    } catch (err) {
      setError("Failed to fetch training data");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const downloadMedia = async (url, filename) => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = filename || "media";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(link.href);
    } catch (error) {
      console.error("Error downloading file:", error);
      alert("Failed to download file");
    }
  };

  const getStatusBadge = (status) => {
    const statusStyles = {
      approved: { color: "#10b981", bg: "#d1fae5", label: "Approved" },
      pending: { color: "#f59e0b", bg: "#fef3c7", label: "Pending" },
      rejected: { color: "#ef4444", bg: "#fee2e2", label: "Rejected" },
    };

    const style = statusStyles[status?.toLowerCase()] || statusStyles.pending;
    return (
      <span
        style={{
          padding: "6px 12px",
          borderRadius: "20px",
          fontSize: "12px",
          fontWeight: "600",
          backgroundColor: style.bg,
          color: style.color,
        }}
      >
        {style.label}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="layout-container">
        <Sidebar role="partner" />
        <div className="main-content">
          <div style={{ padding: "40px", textAlign: "center" }}>
            Loading training details...
          </div>
        </div>
      </div>
    );
  }

  if (!training) {
    return (
      <div className="layout-container">
        <Sidebar role="partner" />
        <div className="main-content">
          <div
            style={{ padding: "40px", textAlign: "center", color: "#ef4444" }}
          >
            Training not found
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="layout-container">
      <Sidebar role="partner" />
      <div className="main-content">
        <div className="top-nav">
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <h2 className="nav-title">View Training Event</h2>
            {getStatusBadge(training.status)}
          </div>
        </div>

        <div className="page-content">
          <div className={styles["form-container"]}>
            <div className={styles["form-card"]}>
              {error && <div className="alert alert-danger">{error}</div>}

              {/* Admin rejection message banner for rejected trainings */}
              {training.status === "rejected" && (
                <div
                  style={{
                    background: "#fff1f2",
                    border: "1px solid #fecaca",
                    color: "#991b1b",
                    padding: "12px",
                    borderRadius: "6px",
                    marginBottom: "16px",
                    fontSize: "14px",
                  }}
                >
                  <strong>Rejected by Admin:</strong>
                  <span style={{ marginLeft: "8px" }}>
                    {training.rejectionReason ||
                      training.statusChangeReason ||
                      "No reason provided by admin."}
                  </span>
                </div>
              )}

              {/* Event Details */}
              <div className={styles["form-section"]}>
                <h3 className={styles["form-section-title"]}>Event Details</h3>

                <div className={styles["form-row"]}>
                  <ViewField label="Training Title" value={training.title} />
                  <ViewField label="Theme" value={training.theme} />
                </div>

                <div className={styles["form-row"]}>
                  <ViewField
                    label="Start Date"
                    value={
                      training.startDate
                        ? new Date(training.startDate).toLocaleDateString()
                        : "-"
                    }
                  />
                  <ViewField
                    label="End Date"
                    value={
                      training.endDate
                        ? new Date(training.endDate).toLocaleDateString()
                        : "-"
                    }
                  />
                </div>
              </div>

              {/* Location Details */}
              <div className={styles["form-section"]}>
                <h3 className={styles["form-section-title"]}>
                  Location Details
                </h3>

                <div className={styles["form-row"] + " " + styles["three-col"]}>
                  <ViewField label="State" value={training.location?.state} />
                  <ViewField
                    label="District"
                    value={training.location?.district}
                  />
                  <ViewField
                    label="City/Village"
                    value={training.location?.city}
                  />
                </div>

                <div className={styles["form-row"] + " " + styles["three-col"]}>
                  <ViewField
                    label="Pincode"
                    value={training.location?.pincode}
                  />
                  <ViewField
                    label="Latitude"
                    value={training.location?.latitude?.toFixed(4)}
                  />
                  <ViewField
                    label="Longitude"
                    value={training.location?.longitude?.toFixed(4)}
                  />
                </div>

                <div style={{ marginTop: "20px" }}>
                  <label
                    style={{
                      marginBottom: "10px",
                      display: "block",
                      fontWeight: "600",
                      fontSize: "13px",
                      color: "#374151",
                    }}
                  >
                    Training Location
                  </label>
                  <div
                    style={{
                      border: "1px solid #ddd",
                      borderRadius: "8px",
                      overflow: "hidden",
                    }}
                  >
                    <LocationMap
                      initialLat={training.location?.latitude}
                      initialLng={training.location?.longitude}
                      zoom={10}
                    />
                  </div>
                </div>
              </div>

              {/* Resource Person Details */}
              <div className={styles["form-section"]}>
                <h3 className={styles["form-section-title"]}>
                  Resource Person(s)
                </h3>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr 0.7fr",
                    gap: "20px",
                    marginBottom: "20px",
                  }}
                >
                  <ViewField
                    label="Trainer Name"
                    value={training.trainerName}
                  />
                  <ViewField
                    label="Trainer Email"
                    value={training.trainerEmail}
                  />
                  <ViewField
                    label="Participants Count"
                    value={training.participantsCount}
                  />
                </div>
              </div>

              {/* Additional Info */}
              <div className={styles["form-section"]}>
                <h3 className={styles["form-section-title"]}>
                  Status & Timeline
                </h3>

                <div className={styles["form-row"]}>
                  <ViewField
                    label="Status"
                    value={
                      <span
                        style={{
                          padding: "4px 8px",
                          borderRadius: "4px",
                          backgroundColor:
                            training.status === "approved"
                              ? "#d1fae5"
                              : training.status === "pending"
                                ? "#fef3c7"
                                : "#fee2e2",
                          color:
                            training.status === "approved"
                              ? "#10b981"
                              : training.status === "pending"
                                ? "#f59e0b"
                                : "#ef4444",
                          fontSize: "12px",
                          fontWeight: "600",
                        }}
                      >
                        {training.status?.charAt(0).toUpperCase() +
                          training.status?.slice(1)}
                      </span>
                    }
                  />
                  <ViewField
                    label="Created"
                    value={
                      training.createdAt
                        ? new Date(training.createdAt).toLocaleDateString()
                        : "-"
                    }
                  />
                </div>
              </div>

              {/* Submitted Media */}
              {training.photos && training.photos.length > 0 && (
                <div className={styles["form-section"]}>
                  <h3 className={styles["form-section-title"]}>
                    Submitted Media ({training.photos.length})
                  </h3>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(4, 1fr)",
                      gap: "15px",
                      marginBottom: "20px",
                    }}
                  >
                    {training.photos.map((photo, idx) => (
                      <div
                        key={idx}
                        style={{
                          position: "relative",
                          borderRadius: "8px",
                          overflow: "hidden",
                          cursor: "pointer",
                          group: "media",
                        }}
                      >
                        <img
                          src={photo.url}
                          alt={photo.filename}
                          style={{
                            width: "100%",
                            height: "120px",
                            objectFit: "cover",
                            borderRadius: "8px",
                            transition: "transform 0.3s",
                          }}
                          onMouseEnter={(e) =>
                            (e.target.style.transform = "scale(1.05)")
                          }
                          onMouseLeave={(e) =>
                            (e.target.style.transform = "scale(1)")
                          }
                        />
                        <button
                          onClick={() =>
                            downloadMedia(photo.url, photo.filename)
                          }
                          style={{
                            position: "absolute",
                            top: "50%",
                            left: "50%",
                            transform: "translate(-50%, -50%)",
                            background: "rgba(0, 0, 0, 0.7)",
                            color: "white",
                            border: "none",
                            width: "40px",
                            height: "40px",
                            borderRadius: "50%",
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: "1.2rem",
                            opacity: "0",
                            transition: "opacity 0.3s",
                          }}
                          onMouseEnter={(e) => (e.target.style.opacity = "1")}
                          onMouseLeave={(e) => (e.target.style.opacity = "0")}
                          title="Download photo"
                        >
                          <FiDownload />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Attendance Sheet Download */}
              {training.attendanceSheet &&
                training.partnerId === loggedInUser?._id && (
                  <div className={styles["form-section"]}>
                    <h3 className={styles["form-section-title"]}>
                      Attendance Sheet
                    </h3>
                    <button
                      onClick={() =>
                        downloadMedia(
                          training.attendanceSheet.url,
                          training.attendanceSheet.filename,
                        )
                      }
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "8px",
                        padding: "10px 16px",
                        background:
                          "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                        color: "white",
                        border: "none",
                        borderRadius: "6px",
                        fontWeight: "600",
                        fontSize: "14px",
                        cursor: "pointer",
                        transition: "opacity 0.2s",
                      }}
                      onMouseEnter={(e) => (e.target.style.opacity = "0.9")}
                      onMouseLeave={(e) => (e.target.style.opacity = "1")}
                      title="Download attendance sheet"
                    >
                      <FiDownload /> Download (
                      {training.attendanceSheet.filename})
                    </button>
                  </div>
                )}

              {/* Registered Participants */}
              {training.registeredParticipants &&
                training.registeredParticipants.length > 0 && (
                  <div className={styles["form-section"]}>
                    <h3 className={styles["form-section-title"]}>
                      Registered Participants (
                      {training.registeredParticipants.length})
                    </h3>
                    <div
                      style={{
                        overflowX: "auto",
                        marginBottom: "20px",
                      }}
                    >
                      <table
                        style={{
                          width: "100%",
                          borderCollapse: "collapse",
                          fontSize: "13px",
                        }}
                      >
                        <thead>
                          <tr
                            style={{
                              backgroundColor: "#f3f4f6",
                              borderBottom: "2px solid #e5e7eb",
                            }}
                          >
                            <th
                              style={{
                                padding: "12px",
                                textAlign: "left",
                                fontWeight: "600",
                              }}
                            >
                              Full Name
                            </th>
                            <th
                              style={{
                                padding: "12px",
                                textAlign: "left",
                                fontWeight: "600",
                              }}
                            >
                              Email
                            </th>
                            <th
                              style={{
                                padding: "12px",
                                textAlign: "left",
                                fontWeight: "600",
                              }}
                            >
                              Phone
                            </th>
                            <th
                              style={{
                                padding: "12px",
                                textAlign: "left",
                                fontWeight: "600",
                              }}
                            >
                              Aadhar ID
                            </th>
                            <th
                              style={{
                                padding: "12px",
                                textAlign: "left",
                                fontWeight: "600",
                              }}
                            >
                              Registered Date
                            </th>
                            <th
                              style={{
                                padding: "12px",
                                textAlign: "left",
                                fontWeight: "600",
                              }}
                            >
                              Status
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {training.registeredParticipants.map(
                            (participant, idx) => (
                              <tr
                                key={idx}
                                style={{ borderBottom: "1px solid #e5e7eb" }}
                              >
                                <td style={{ padding: "12px" }}>
                                  {participant.name || "-"}
                                </td>
                                <td style={{ padding: "12px" }}>
                                  {participant.email || "-"}
                                </td>
                                <td style={{ padding: "12px" }}>
                                  {participant.phone || "-"}
                                </td>
                                <td style={{ padding: "12px" }}>
                                  {participant.aadhaarNumber || "-"}
                                </td>
                                <td style={{ padding: "12px" }}>
                                  {participant.registeredAt
                                    ? new Date(
                                        participant.registeredAt,
                                      ).toLocaleDateString()
                                    : "-"}
                                </td>
                                <td style={{ padding: "12px" }}>
                                  <span
                                    style={{
                                      padding: "4px 8px",
                                      borderRadius: "4px",
                                      fontSize: "11px",
                                      fontWeight: "600",
                                      backgroundColor:
                                        participant.status === "registered"
                                          ? "#dbeafe"
                                          : participant.status === "attended"
                                            ? "#d1fae5"
                                            : "#fee2e2",
                                      color:
                                        participant.status === "registered"
                                          ? "#0284c7"
                                          : participant.status === "attended"
                                            ? "#10b981"
                                            : "#ef4444",
                                    }}
                                  >
                                    {participant.status
                                      ?.charAt(0)
                                      .toUpperCase() +
                                      participant.status?.slice(1)}
                                  </span>
                                </td>
                              </tr>
                            ),
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

              {/* Form Actions */}
              <div className={styles["form-actions"]}>
                <button
                  type="button"
                  className={
                    styles["form-btn"] + " " + styles["form-btn-cancel"]
                  }
                  onClick={() => navigate("/partner/my-trainings")}
                >
                  Back to My Trainings
                </button>
                {training.status === "upcoming" && (
                  <button
                    type="button"
                    className={
                      styles["form-btn"] + " " + styles["form-btn-submit"]
                    }
                    onClick={() =>
                      navigate("/partner/add-training", {
                        state: { scheduledTrainingId: training._id },
                      })
                    }
                  >
                    Submit for Approval
                  </button>
                )}
                {/* <button
                  type="button"
                  className={
                    styles["form-btn"] + " " + styles["form-btn-submit"]
                  }
                  onClick={() => navigate(`/partner/edit-training/${id}`)}
                >
                  Edit Training
                </button> */}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
