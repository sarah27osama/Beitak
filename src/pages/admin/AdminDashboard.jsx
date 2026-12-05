import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  collection,
  doc,
  onSnapshot,
  updateDoc,
} from "firebase/firestore";
import { db } from "../../firebase";
import { useAuth } from "../../context/AuthContext";
import { SPECIALTIES } from "../../constants/specialties";

const getSpecialtyLabel = (value) =>
  SPECIALTIES.find((s) => s.value === value)?.label || value || "—";

// دالة أمان بتحول أي تاريخ من Firebase Timestamp أو نص عادي لنص مقروء بدون أخطاء
function formatDate(value) {
  if (!value) return "—";

  let date;
  if (typeof value?.toDate === "function") {
    date = value.toDate();
  } else if (typeof value === "object" && typeof value.seconds === "number") {
    date = new Date(value.seconds * 1000);
  } else {
    date = new Date(value);
  }

  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
}

function statusClass(status) {
  if (status === "Pending") return "status-pending";
  if (status === "Verified") return "status-confirmed";
  return "status-suspended";
}

export default function AdminDashboard() {
  const { user } = useAuth();
  const [providers, setProviders] = useState([]);
  const [customersCount, setCustomersCount] = useState(0);
  const [bookingsCount, setBookingsCount] = useState(0);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubProviders = onSnapshot(
      collection(db, "providers"),
      (snapshot) => {
        const list = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ...data,
            name: String(data.fullName || data.name || "Provider"),
            area: String(data.location || data.area || "—"),
            status: String(data.status || "Pending"),
          };
        });
        setProviders(list);
        setLoading(false);
      },
      (error) => {
        console.error("Error fetching providers for admin:", error);
        setLoading(false);
      }
    );

    const unsubUsers = onSnapshot(collection(db, "users"), (snapshot) => {
      const customers = snapshot.docs.filter(
        (d) => d.data().role === "customer"
      );
      setCustomersCount(customers.length);
    });

    const unsubBookings = onSnapshot(collection(db, "bookings"), (snapshot) => {
      setBookingsCount(snapshot.size);
    });

    return () => {
      unsubProviders();
      unsubUsers();
      unsubBookings();
    };
  }, []);

  const pendingCount = providers.filter((p) => p.status === "Pending").length;
  const verifiedCount = providers.filter((p) => p.status === "Verified").length;

  const queue = useMemo(
    () =>
      [...providers]
        .sort((a, b) => (b.status === "Pending") - (a.status === "Pending"))
        .slice(0, 5),
    [providers]
  );

  const changeStatus = async (id, status) => {
    try {
      await updateDoc(doc(db, "providers", id), { status });
      if (selected && selected.id === id) {
        setSelected((prev) => (prev ? { ...prev, status } : null));
      }
    } catch (error) {
      console.error("Error updating provider status:", error);
      alert("حصل مشكلة أثناء تحديث حالة مقدم الخدمة.");
    }
  };

  const firstName = (user?.fullName || user?.name || "Admin").split(" ")[0];

  return (
    <>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ margin: 0, fontSize: 26, color: "#0f172a" }}>Platform overview</h1>
        <p style={{ margin: "7px 0 0", color: "#64748b", fontSize: 14 }}>
          Welcome, {firstName}. Here’s what’s happening across BEITAK.
        </p>
      </div>

      <section className="customer-stats-grid">
        <article className="customer-stat-card">
          <div className="customer-stat-label">Total Customers</div>
          <div className="customer-stat-value">{customersCount.toLocaleString()}</div>
        </article>
        <article className="customer-stat-card">
          <div className="customer-stat-label">Verified Providers</div>
          <div className="customer-stat-value">{verifiedCount.toLocaleString()}</div>
        </article>
        <article className="customer-stat-card">
          <div className="customer-stat-label">Pending Approvals</div>
          <div className="customer-stat-value" style={{ color: "#2563eb" }}>{pendingCount}</div>
        </article>
        <article className="customer-stat-card">
          <div className="customer-stat-label">Platform Bookings</div>
          <div className="customer-stat-value">{bookingsCount.toLocaleString()}</div>
        </article>
      </section>

      {pendingCount > 0 && (
        <section
          className="customer-card"
          style={{
            background: "#eff6ff",
            marginBottom: 22,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 16,
            flexWrap: "wrap",
          }}
        >
          <div>
            <div className="customer-card-title">
              {pendingCount} professional{pendingCount > 1 ? "s are" : " is"} waiting to join
            </div>
            <div style={{ color: "#64748b", fontSize: 13, marginTop: 4 }}>
              Review their identity and qualifications before approving.
            </div>
          </div>
          <Link to="/admin/providers" className="customer-tab-btn" style={{ textDecoration: "none" }}>
            Review Providers
          </Link>
        </section>
      )}

      <section className="customer-card">
        <div className="customer-card-header">
          <div className="customer-card-title">Provider Verification Queue</div>
        </div>
        <div style={{ overflowX: "auto" }}>
          {loading ? (
            <p style={{ padding: 20, color: "#64748b" }}>Loading providers...</p>
          ) : (
            <table className="customer-table">
              <thead>
                <tr>
                  <th>Provider</th>
                  <th>Specialty / area</th>
                  <th>Applied</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {queue.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <strong>{p.name}</strong>
                      <div style={{ color: "#94a3b8", fontSize: 12 }}>
                        {p.email || "ID and credentials on record"}
                      </div>
                    </td>
                    <td>
                      {getSpecialtyLabel(p.specialty)}
                      <div style={{ color: "#94a3b8", fontSize: 12 }}>{p.area || "—"}</div>
                    </td>
                    <td>{formatDate(p.createdAt || p.applied)}</td>
                    <td>
                      <span className={`status-pill ${statusClass(p.status)}`}>
                        {p.status}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                        {p.status === "Pending" && (
                          <button
                            type="button"
                            className="customer-primary-btn"
                            onClick={() => changeStatus(p.id, "Verified")}
                          >
                            Approve
                          </button>
                        )}
                        {p.status === "Verified" && (
                          <button
                            type="button"
                            className="customer-danger-btn"
                            onClick={() => changeStatus(p.id, "Suspended")}
                          >
                            Suspend
                          </button>
                        )}
                        {p.status === "Suspended" && (
                          <button
                            type="button"
                            className="customer-tab-btn"
                            onClick={() => changeStatus(p.id, "Verified")}
                          >
                            Restore
                          </button>
                        )}
                        <button
                          type="button"
                          className="customer-tab-btn"
                          onClick={() => setSelected(p)}
                        >
                          Details
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {queue.length === 0 && (
                  <tr>
                    <td colSpan="5" style={{ textAlign: "center", padding: 20, color: "#64748b" }}>
                      No providers registered yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </section>

      <style>{`.status-suspended { background: #fee2e2; color: #b91c1c; }`}</style>

      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Provider details"
          onClick={() => setSelected(null)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15,23,42,.45)",
            zIndex: 20,
            display: "grid",
            placeItems: "center",
            padding: 16,
          }}
        >
          <section
            className="customer-card"
            onClick={(e) => e.stopPropagation()}
            style={{ width: "min(100%, 480px)", boxSizing: "border-box" }}
          >
            <div className="customer-card-header">
              <div className="customer-card-title">Provider Details</div>
              <button
                type="button"
                className="customer-tab-btn"
                onClick={() => setSelected(null)}
              >
                Close
              </button>
            </div>
            <p><strong>Name:</strong> {selected.name}</p>
            <p><strong>Email:</strong> {selected.email || "—"}</p>
            <p><strong>Phone:</strong> {selected.phone || "—"}</p>
            <p><strong>Specialty:</strong> {getSpecialtyLabel(selected.specialty)}</p>
            <p><strong>Area:</strong> {selected.area || "—"}</p>
            <p><strong>Applied:</strong> {formatDate(selected.createdAt || selected.applied)}</p>
            <p><strong>Status:</strong> {selected.status}</p>
          </section>
        </div>
      )}
    </>
  );
}