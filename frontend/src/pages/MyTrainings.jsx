import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  FiEdit2,
  FiEye,
  FiSearch,
  FiFilter,
  FiMenu,
  FiSend,
  FiXCircle,
  FiX,
} from "react-icons/fi";
import { useAuth } from "../context/AuthContext";
import Sidebar from "../components/Sidebar";
import { trainingAPI } from "../utils/api";
import themeOptions from "../data/themes.json";
import statesDistricts from "../data/statesDistricts.json";
import styles from "../styles/MyTrainings.module.css";

const ITEMS_PER_PAGE = 10;

export default function MyTrainings() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [trainings, setTrainings] = useState([]);
  const [filteredTrainings, setFilteredTrainings] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [showOtherPartnersTrainings, setShowOtherPartnersTrainings] =
    useState(false);
  const [otherPartnersTrainings, setOtherPartnersTrainings] = useState([]);
  const [filterTheme, setFilterTheme] = useState("all");
  const [filterUpcoming, setFilterUpcoming] = useState(false);
  const [filterState, setFilterState] = useState("all");
  const [filterDistrict, setFilterDistrict] = useState("all");
  const [showLocationOverlay, setShowLocationOverlay] = useState(false);
  const locationRef = useRef(null);
  const mobileFilterButtonRef = useRef(null);
  const mobileFilterCloseButtonRef = useRef(null);
  const mobileFilterSheetRef = useRef(null);

  const availableDistricts = (() => {
    if (filterState === "all") {
      return Array.from(
        new Set(Object.values(statesDistricts.districts).flat()),
      );
    }

    const stateObj = statesDistricts.states.find(
      (s) => s.label === filterState,
    );
    const key = stateObj ? stateObj.value : null;
    return key ? statesDistricts.districts[key] || [] : [];
  })();

  const getPartnerIdValue = (training) => {
    const partner = training?.partnerId || training?.partner;

    if (partner && typeof partner === "object") {
      return partner._id || null;
    }

    return partner || null;
  };

  const getPartnerLabel = (training) => {
    const partner = training?.partnerId || training?.partner;

    if (!partner) return "-";
    if (typeof partner === "object")
      return partner.organizationName || partner.name || partner._id || "-";
    return training?.partnerName || partner || "-";
  };

  const getParticipantDisplayCount = (training) => {
    const status = training?.status?.toLowerCase();

    if (status === "upcoming" || status === "ongoing") {
      return training?.registeredParticipants?.length || 0;
    }

    return Number(training?.participantsCount) || 0;
  };

  useEffect(() => {
    fetchTrainings();
    fetchOtherPartnersTrainings();
  }, []);

  useEffect(() => {
    const handler = (e) => {
      if (
        showLocationOverlay &&
        locationRef.current &&
        !locationRef.current.contains(e.target)
      ) {
        setShowLocationOverlay(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [showLocationOverlay]);

  useEffect(() => {
    if (!showMobileFilters) {
      return;
    }

    const previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    mobileFilterCloseButtonRef.current?.focus();

    const handleMobileFilterKeyDown = (event) => {
      if (event.key === "Escape") {
        setShowMobileFilters(false);
        return;
      }

      if (event.key === "Tab") {
        const focusableElements =
          mobileFilterSheetRef.current?.querySelectorAll(
            'button:not(:disabled), input:not(:disabled), select:not(:disabled)',
          );
        if (!focusableElements?.length) {
          return;
        }

        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];
        if (event.shiftKey && document.activeElement === firstElement) {
          event.preventDefault();
          lastElement.focus();
        } else if (!event.shiftKey && document.activeElement === lastElement) {
          event.preventDefault();
          firstElement.focus();
        }
      }
    };

    document.addEventListener("keydown", handleMobileFilterKeyDown);
    return () => {
      document.body.style.overflow = previousBodyOverflow;
      document.removeEventListener("keydown", handleMobileFilterKeyDown);
      mobileFilterButtonRef.current?.focus();
    };
  }, [showMobileFilters]);

  useEffect(() => {
    filterTrainings();
  }, [
    searchTerm,
    trainings,
    showOtherPartnersTrainings,
    otherPartnersTrainings,
    filterTheme,
    filterState,
    filterDistrict,
    filterUpcoming,
  ]);

  const fetchTrainings = async () => {
    setLoading(true);
    try {
      const response = await trainingAPI.getAll({
        partnerId: user?.organizationId,
      });
      setTrainings(response.data.trainings || response.data);
      setError("");
    } catch (err) {
      setError("Failed to fetch trainings");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchOtherPartnersTrainings = async () => {
    try {
      const response = await trainingAPI.getAll({ limit: 1000 });
      const allTrainings = response.data.trainings || response.data;
      const otherPartnersOnly = allTrainings.filter(
        (training) => getPartnerIdValue(training) !== user?.organizationId,
      );
      setOtherPartnersTrainings(otherPartnersOnly);
    } catch (err) {
      console.error("Failed to fetch other partners' trainings", err);
    }
  };

  const filterTrainings = () => {
    let dataSource = showOtherPartnersTrainings
      ? otherPartnersTrainings
      : trainings;

    if (showOtherPartnersTrainings) {
      const now = new Date();
      dataSource = dataSource.filter((training) => {
        const startDate = new Date(training.startDate);
        return (
          training.status?.toLowerCase() === "approved" || startDate >= now
        );
      });
    }

    if (filterUpcoming) {
      const now2 = new Date();
      dataSource = dataSource.filter(
        (training) => new Date(training.startDate) >= now2,
      );
    }

    if (filterTheme && filterTheme !== "all") {
      dataSource = dataSource.filter(
        (t) => (t.theme || "").toString() === filterTheme,
      );
    }

    if (filterState && filterState !== "all") {
      dataSource = dataSource.filter(
        (t) => (t.location?.state || "") === filterState,
      );
    }

    if (filterDistrict && filterDistrict !== "all") {
      dataSource = dataSource.filter(
        (t) => (t.location?.district || "") === filterDistrict,
      );
    }

    const filtered = dataSource.filter(
      (training) =>
        (training.title || "")
          .toLowerCase()
          .includes(searchTerm.toLowerCase()) ||
        (training.location?.district || "")
          .toLowerCase()
          .includes(searchTerm.toLowerCase()) ||
        (training.location?.state || "")
          .toLowerCase()
          .includes(searchTerm.toLowerCase()) ||
        (training.location?.city || "")
          .toLowerCase()
          .includes(searchTerm.toLowerCase()) ||
        (training.theme || "").toLowerCase().includes(searchTerm.toLowerCase()),
    );

    setFilteredTrainings(filtered);
    setCurrentPage(1);
  };

  const getStatusBadge = (status) => {
    const statusStyles = {
      upcoming: { color: "#2563eb", bg: "#dbeafe", label: "Upcoming" },
      canceled: { color: "#6b7280", bg: "#f3f4f6", label: "Canceled" },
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

  const totalPages = Math.ceil(filteredTrainings.length / ITEMS_PER_PAGE);
  const startIdx = (currentPage - 1) * ITEMS_PER_PAGE;
  const paginatedTrainings = filteredTrainings.slice(
    startIdx,
    startIdx + ITEMS_PER_PAGE,
  );

  const handleEdit = (id) => navigate(`/partner/edit-training/${id}`);
  const handleView = (id) => navigate(`/partner/view-training/${id}`);
  const handleSubmitForApproval = (id) => {
    navigate("/partner/add-training", {
      state: { scheduledTrainingId: id },
    });
  };

  const handleCancelScheduled = async (id) => {
    const confirmed = window.confirm(
      "Cancel this scheduled training? This cannot be submitted for approval later unless recreated.",
    );
    if (!confirmed) return;

    try {
      await trainingAPI.cancelScheduled(id);
      await fetchTrainings();
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to cancel scheduled training",
      );
    }
  };

  const clearAllFilters = () => {
    setSearchTerm("");
    setShowOtherPartnersTrainings(false);
    setFilterTheme("all");
    setFilterState("all");
    setFilterDistrict("all");
    setFilterUpcoming(false);
  };

  const activeFilterChips = [];
  if (searchTerm.trim()) {
    activeFilterChips.push({
      key: "search",
      label: `Search: ${searchTerm}`,
      onClear: () => setSearchTerm(""),
    });
  }
  if (showOtherPartnersTrainings) {
    activeFilterChips.push({
      key: "other-partners",
      label: "Other partners",
      onClear: () => setShowOtherPartnersTrainings(false),
    });
  }
  if (filterTheme !== "all") {
    const selectedTheme =
      themeOptions.find((theme) => theme.value === filterTheme)?.label ||
      filterTheme;
    activeFilterChips.push({
      key: "theme",
      label: `Theme: ${selectedTheme}`,
      onClear: () => setFilterTheme("all"),
    });
  }
  if (filterState !== "all") {
    activeFilterChips.push({
      key: "state",
      label: `State: ${filterState}`,
      onClear: () => {
        setFilterState("all");
        setFilterDistrict("all");
      },
    });
  }
  if (filterDistrict !== "all") {
    activeFilterChips.push({
      key: "district",
      label: `District: ${filterDistrict}`,
      onClear: () => setFilterDistrict("all"),
    });
  }
  if (filterUpcoming) {
    activeFilterChips.push({
      key: "upcoming",
      label: "Upcoming",
      onClear: () => setFilterUpcoming(false),
    });
  }

  return (
    <div className="layout-container">
      <Sidebar
        role="partner"
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />
      <div className="main-content">
        <div className="top-nav">
          <button
            className="sidebar-toggle"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label="Toggle sidebar"
          >
            <FiMenu size={24} />
          </button>
          <h2 className="nav-title">My Trainings</h2>
        </div>

        <div className="page-content">
          <div
            style={{
              backgroundColor: "white",
              borderRadius: "8px",
              padding: "20px",
            }}
          >
            {error && <div className="alert alert-danger">{error}</div>}

            <div className={styles.mobileFilterExperience}>
              <div className={styles.mobileFilterToolbar}>
                <div className={styles.mobileSearchField}>
                  <FiSearch aria-hidden="true" />
                  <input
                    type="text"
                    placeholder="Search trainings..."
                    aria-label="Search trainings"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <button
                  ref={mobileFilterButtonRef}
                  type="button"
                  className={styles.mobileFilterButton}
                  onClick={() => setShowMobileFilters(true)}
                  aria-expanded={showMobileFilters}
                  aria-controls="my-trainings-mobile-filters"
                >
                  <FiFilter aria-hidden="true" />
                  <span>Filters</span>
                  {activeFilterChips.length > 0 && (
                    <span className={styles.mobileFilterCount}>
                      {activeFilterChips.length}
                    </span>
                  )}
                </button>
              </div>

              {activeFilterChips.length > 0 && (
                <div className={styles.activeFilterChips}>
                  {activeFilterChips.map((chip) => (
                    <button
                      key={chip.key}
                      type="button"
                      className={styles.activeFilterChip}
                      onClick={chip.onClear}
                      aria-label={`Remove ${chip.label} filter`}
                    >
                      <span>{chip.label}</span>
                      <FiX aria-hidden="true" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {showMobileFilters && (
              <div className={styles.mobileFilterOverlay}>
                <button
                  type="button"
                  className={styles.mobileFilterBackdrop}
                  onClick={() => setShowMobileFilters(false)}
                  aria-label="Close filters"
                />
                <section
                  id="my-trainings-mobile-filters"
                  ref={mobileFilterSheetRef}
                  className={styles.mobileFilterSheet}
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="my-trainings-mobile-filters-title"
                >
                  <header className={styles.mobileFilterHeader}>
                    <h2 id="my-trainings-mobile-filters-title">Filters</h2>
                    <div className={styles.mobileFilterHeaderActions}>
                      <button
                        type="button"
                        className={styles.clearFiltersButton}
                        onClick={clearAllFilters}
                        disabled={activeFilterChips.length === 0}
                      >
                        Clear all
                      </button>
                      <button
                        ref={mobileFilterCloseButtonRef}
                        type="button"
                        className={styles.closeFiltersButton}
                        onClick={() => setShowMobileFilters(false)}
                        aria-label="Close filters"
                      >
                        <FiX aria-hidden="true" />
                      </button>
                    </div>
                  </header>

                  <div className={styles.mobileFilterFields}>
                    <label className={styles.mobileFilterToggle}>
                      <input
                        type="checkbox"
                        checked={showOtherPartnersTrainings}
                        onChange={(e) =>
                          setShowOtherPartnersTrainings(e.target.checked)
                        }
                      />
                      <span>Show other partners&apos; trainings</span>
                    </label>

                    <div className={styles.mobileFilterField}>
                      <label htmlFor="mobile-theme-filter">Theme</label>
                      <select
                        id="mobile-theme-filter"
                        value={filterTheme}
                        onChange={(e) => setFilterTheme(e.target.value)}
                      >
                        <option value="all">All themes</option>
                        {themeOptions.map((theme) => (
                          <option key={theme.value} value={theme.value}>
                            {theme.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className={styles.mobileFilterField}>
                      <label htmlFor="mobile-state-filter">State</label>
                      <select
                        id="mobile-state-filter"
                        value={filterState}
                        onChange={(e) => {
                          setFilterState(e.target.value);
                          setFilterDistrict("all");
                        }}
                      >
                        <option value="all">All states</option>
                        {statesDistricts.states.map((state) => (
                          <option key={state.value} value={state.label}>
                            {state.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className={styles.mobileFilterField}>
                      <label htmlFor="mobile-district-filter">District</label>
                      <select
                        id="mobile-district-filter"
                        value={filterDistrict}
                        onChange={(e) => setFilterDistrict(e.target.value)}
                      >
                        <option value="all">All districts</option>
                        {availableDistricts.map((district) => (
                          <option key={district} value={district}>
                            {district}
                          </option>
                        ))}
                      </select>
                    </div>

                    <label className={styles.mobileFilterToggle}>
                      <input
                        type="checkbox"
                        checked={filterUpcoming}
                        onChange={(e) => setFilterUpcoming(e.target.checked)}
                      />
                      <span>Upcoming trainings only</span>
                    </label>
                  </div>

                  <footer className={styles.mobileFilterFooter}>
                    <button
                      type="button"
                      onClick={() => setShowMobileFilters(false)}
                    >
                      Done
                    </button>
                  </footer>
                </section>
              </div>
            )}

            {/* Search + Filters (desktop) */}
            <div className={styles.desktopFilterToolbar}>
              <div style={{ position: "relative", flex: "0 1 40%" }}>
                <FiSearch
                  style={{
                    position: "absolute",
                    left: "12px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    color: "#999",
                  }}
                />
                <input
                  type="text"
                  placeholder="Search trainings..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "10px 12px 10px 36px",
                    border: "1px solid #ddd",
                    borderRadius: "6px",
                    fontSize: "14px",
                  }}
                />
              </div>

              <div
                style={{
                  display: "flex",
                  gap: "10px",
                  alignItems: "center",
                  position: "relative",
                }}
              >
                <button
                  onClick={() => setShowOtherPartnersTrainings((s) => !s)}
                  style={{
                    padding: "8px 12px",
                    borderRadius: "8px",
                    border: showOtherPartnersTrainings
                      ? "1px solid #3b82f6"
                      : "1px solid #ddd",
                    backgroundColor: showOtherPartnersTrainings
                      ? "#3b82f6"
                      : "white",
                    color: showOtherPartnersTrainings ? "white" : "#374151",
                    cursor: "pointer",
                    fontSize: "14px",
                    fontWeight: "normal",
                    whiteSpace: "nowrap",
                  }}
                  title="Toggle showing other partners' trainings"
                >
                  {showOtherPartnersTrainings
                    ? "Showing Others Trainings"
                    : "Show Others Trainings"}
                </button>

                <select
                  value={filterTheme}
                  onChange={(e) => setFilterTheme(e.target.value)}
                  style={{
                    padding: "8px 10px",
                    borderRadius: "8px",
                    border: "1px solid #ddd",
                    background: "white",
                    cursor: "pointer",
                    fontWeight: "normal",
                  }}
                  title="Filter by theme"
                >
                  <option value="all">All Theme</option>
                  {themeOptions.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>

                <button
                  onClick={() => setShowLocationOverlay((s) => !s)}
                  style={{
                    padding: "8px 12px",
                    borderRadius: "8px",
                    border: "1px solid #ddd",
                    backgroundColor: "white",
                    cursor: "pointer",
                    fontSize: "14px",
                    fontWeight: "normal",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  <span style={{ color: "#374151" }}>Location</span>
                  <span
                    style={{
                      transform: showLocationOverlay
                        ? "rotate(180deg)"
                        : "none",
                    }}
                  >
                    ▼
                  </span>
                </button>

                <button
                  onClick={() => setFilterUpcoming((s) => !s)}
                  style={{
                    padding: "8px 12px",
                    borderRadius: "8px",
                    border: filterUpcoming
                      ? "1px solid #3b82f6"
                      : "1px solid #ddd",
                    backgroundColor: filterUpcoming ? "#3b82f6" : "white",
                    color: filterUpcoming ? "white" : "#374151",
                    cursor: "pointer",
                    fontSize: "14px",
                    fontWeight: "normal",
                  }}
                  title="Toggle upcoming trainings"
                >
                  Upcoming
                </button>

                {/* Location overlay */}
                <div
                  ref={locationRef}
                  style={{ position: "absolute", top: "44px", right: 0 }}
                >
                  {showLocationOverlay && (
                    <div
                      style={{
                        minWidth: "260px",
                        background: "white",
                        border: "1px solid #e5e7eb",
                        boxShadow: "0 6px 18px rgba(0,0,0,0.08)",
                        padding: "12px",
                        borderRadius: "8px",
                        zIndex: 1200,
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "8px",
                        }}
                      >
                        <label
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "6px",
                          }}
                        >
                          <span style={{ fontSize: "13px", color: "#374151" }}>
                            State
                          </span>
                          <select
                            value={filterState}
                            onChange={(e) => {
                              setFilterState(e.target.value);
                              setFilterDistrict("all");
                            }}
                            style={{
                              padding: "6px",
                              borderRadius: "6px",
                              border: "1px solid #ddd",
                            }}
                          >
                            <option value="all">All</option>
                            {statesDistricts.states.map((st) => (
                              <option key={st.value} value={st.label}>
                                {st.label}
                              </option>
                            ))}
                          </select>
                        </label>

                        <label
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "6px",
                          }}
                        >
                          <span style={{ fontSize: "13px", color: "#374151" }}>
                            District
                          </span>
                          <select
                            value={filterDistrict}
                            onChange={(e) => setFilterDistrict(e.target.value)}
                            style={{
                              padding: "6px",
                              borderRadius: "6px",
                              border: "1px solid #ddd",
                            }}
                          >
                            <option value="all">All</option>
                            {availableDistricts.map((d) => (
                              <option key={d} value={d}>
                                {d}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Table */}
            {loading ? (
              <div style={{ textAlign: "center", padding: "40px" }}>
                Loading trainings...
              </div>
            ) : filteredTrainings.length === 0 ? (
              <div
                style={{ textAlign: "center", padding: "40px", color: "#666" }}
              >
                No trainings found
              </div>
            ) : (
              <>
                <div
                  style={{
                    marginBottom: "16px",
                    fontSize: "14px",
                    color: "#666",
                  }}
                >
                  {showOtherPartnersTrainings
                    ? "Showing approved & upcoming trainings from other partners"
                    : "Showing your trainings"}
                </div>

                <div style={{ overflowX: "auto" }}>
                  <table
                    style={{
                      width: "100%",
                      borderCollapse: "collapse",
                      fontSize: "14px",
                    }}
                  >
                    <thead>
                      <tr
                        style={{
                          backgroundColor: "#f9fafb",
                          borderBottom: "2px solid #e5e7eb",
                        }}
                      >
                        <th
                          style={{
                            padding: "12px",
                            textAlign: "left",
                            fontWeight: "600",
                            color: "#374151",
                          }}
                        >
                          Training Title
                        </th>
                        <th
                          style={{
                            padding: "12px",
                            textAlign: "left",
                            fontWeight: "600",
                            color: "#374151",
                          }}
                        >
                          Theme
                        </th>
                        <th
                          style={{
                            padding: "12px",
                            textAlign: "left",
                            fontWeight: "600",
                            color: "#374151",
                          }}
                        >
                          Start Date
                        </th>
                        <th
                          style={{
                            padding: "12px",
                            textAlign: "left",
                            fontWeight: "600",
                            color: "#374151",
                          }}
                        >
                          End Date
                        </th>
                        <th
                          style={{
                            padding: "12px",
                            textAlign: "left",
                            fontWeight: "600",
                            color: "#374151",
                          }}
                        >
                          Location
                        </th>
                        <th
                          style={{
                            padding: "12px",
                            textAlign: "left",
                            fontWeight: "600",
                            color: "#374151",
                          }}
                        >
                          Participants
                        </th>
                        {showOtherPartnersTrainings && (
                          <th
                            style={{
                              padding: "12px",
                              textAlign: "left",
                              fontWeight: "600",
                              color: "#374151",
                            }}
                          >
                            Partner Organization
                          </th>
                        )}
                        <th
                          style={{
                            padding: "12px",
                            textAlign: "left",
                            fontWeight: "600",
                            color: "#374151",
                          }}
                        >
                          Status
                        </th>
                        <th
                          style={{
                            padding: "12px",
                            textAlign: "left",
                            fontWeight: "600",
                            color: "#374151",
                          }}
                        >
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginatedTrainings.map((training) => (
                        <tr
                          key={training._id}
                          style={{ borderBottom: "1px solid #e5e7eb" }}
                        >
                          <td style={{ padding: "12px" }}>
                            <strong>{training.title}</strong>
                          </td>
                          <td style={{ padding: "12px" }}>
                            {(() => {
                              const themeObj = themeOptions.find(
                                (t) => t.value === training.theme,
                              );
                              return themeObj
                                ? `${themeObj.emoji} ${themeObj.label}`
                                : training.theme || "-";
                            })()}
                          </td>
                          <td style={{ padding: "12px" }}>
                            {training.startDate
                              ? new Date(
                                  training.startDate,
                                ).toLocaleDateString()
                              : "-"}
                          </td>
                          <td style={{ padding: "12px" }}>
                            {training.endDate
                              ? new Date(training.endDate).toLocaleDateString()
                              : "-"}
                          </td>
                          <td style={{ padding: "12px" }}>
                            {training.location?.district},{" "}
                            {training.location?.state}
                          </td>
                          <td style={{ padding: "12px" }}>
                            {getParticipantDisplayCount(training)}
                          </td>
                          {showOtherPartnersTrainings && (
                            <td style={{ padding: "12px" }}>
                              {getPartnerLabel(training)}
                            </td>
                          )}
                          <td style={{ padding: "12px" }}>
                            {getStatusBadge(training.status)}
                          </td>
                          <td style={{ padding: "12px" }}>
                            <div style={{ display: "flex", gap: "8px" }}>
                              {!showOtherPartnersTrainings &&
                                !(training.status === "approved") && (
                                  <button
                                    onClick={() => handleEdit(training._id)}
                                    style={{
                                      display: "flex",
                                      alignItems: "center",
                                      justifyContent: "center",
                                      padding: "8px",
                                      border: "1px solid #3b82f6",
                                      color: "#3b82f6",
                                      backgroundColor: "white",
                                      borderRadius: "6px",
                                      cursor: "pointer",
                                      fontWeight: "500",
                                    }}
                                    title="Edit Training"
                                  >
                                    <FiEdit2 size={16} />
                                  </button>
                                )}
                              {!showOtherPartnersTrainings &&
                                training.status?.toLowerCase() ===
                                  "upcoming" && (
                                  <>
                                    <button
                                      onClick={() =>
                                        handleSubmitForApproval(training._id)
                                      }
                                      style={{
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        padding: "8px",
                                        border: "1px solid #10b981",
                                        color: "#10b981",
                                        backgroundColor: "white",
                                        borderRadius: "6px",
                                        cursor: "pointer",
                                        fontWeight: "500",
                                      }}
                                      title="Submit for approval"
                                    >
                                      <FiSend size={16} />
                                    </button>
                                    <button
                                      onClick={() =>
                                        handleCancelScheduled(training._id)
                                      }
                                      style={{
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        padding: "8px",
                                        border: "1px solid #ef4444",
                                        color: "#ef4444",
                                        backgroundColor: "white",
                                        borderRadius: "6px",
                                        cursor: "pointer",
                                        fontWeight: "500",
                                      }}
                                      title="Cancel scheduled training"
                                    >
                                      <FiXCircle size={16} />
                                    </button>
                                  </>
                                )}
                              <button
                                onClick={() => handleView(training._id)}
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  padding: "8px",
                                  border: "1px solid #6b7280",
                                  color: "#6b7280",
                                  backgroundColor: "white",
                                  borderRadius: "6px",
                                  cursor: "pointer",
                                  fontWeight: "500",
                                }}
                                title="View Training"
                              >
                                <FiEye size={16} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                <div
                  style={{
                    marginTop: "20px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    color: "#666",
                    fontSize: "13px",
                  }}
                >
                  <span>
                    Showing {startIdx + 1} to{" "}
                    {Math.min(
                      startIdx + ITEMS_PER_PAGE,
                      filteredTrainings.length,
                    )}{" "}
                    of {filteredTrainings.length} trainings
                  </span>
                  <div
                    style={{
                      display: "flex",
                      gap: "5px",
                      alignItems: "center",
                    }}
                  >
                    <button
                      onClick={() =>
                        setCurrentPage(Math.max(1, currentPage - 1))
                      }
                      disabled={currentPage === 1}
                      style={{
                        padding: "6px 10px",
                        border: "1px solid #ddd",
                        borderRadius: "4px",
                        backgroundColor:
                          currentPage === 1 ? "#f3f4f6" : "white",
                        cursor: currentPage === 1 ? "not-allowed" : "pointer",
                        color: currentPage === 1 ? "#999" : "#333",
                      }}
                    >
                      ←
                    </button>
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                      (page) => (
                        <button
                          key={page}
                          onClick={() => setCurrentPage(page)}
                          style={{
                            minWidth: "30px",
                            padding: "6px 10px",
                            border: "1px solid #ddd",
                            borderRadius: "4px",
                            backgroundColor:
                              currentPage === page ? "#3b82f6" : "white",
                            color: currentPage === page ? "white" : "#333",
                            cursor: "pointer",
                            fontWeight: currentPage === page ? "600" : "normal",
                          }}
                        >
                          {page}
                        </button>
                      ),
                    )}
                    <button
                      onClick={() =>
                        setCurrentPage(Math.min(totalPages, currentPage + 1))
                      }
                      disabled={currentPage === totalPages}
                      style={{
                        padding: "6px 10px",
                        border: "1px solid #ddd",
                        borderRadius: "4px",
                        backgroundColor:
                          currentPage === totalPages ? "#f3f4f6" : "white",
                        cursor:
                          currentPage === totalPages
                            ? "not-allowed"
                            : "pointer",
                        color: currentPage === totalPages ? "#999" : "#333",
                      }}
                    >
                      →
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
