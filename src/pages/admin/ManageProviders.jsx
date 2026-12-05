import { useEffect, useMemo, useState } from "react";
import {
  collection,
  doc,
  onSnapshot,
  updateDoc,
} from "firebase/firestore";
import { db } from "../../firebase";
import { SPECIALTIES } from "../../constants/specialties";

const FILTERS = ["All", "Pending", "Verified", "Suspended"];

const getSpecialtyLabel = (value) =>
  SPECIALTIES.find((s) => s.value === value)?.label || value || "—";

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

export default function ManageProviders() {
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    const unsubscribe = onSnapshot(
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
        console.error("Error loading providers:", error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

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

  const count = (status) =>
    status === "All"
      ? providers.length
      : providers.filter((p) => p.status === status).length;

  const visibleProviders = useMemo(() => {
    const query = search.trim().toLowerCase();
    return providers.filter((p) => {
      const matchesFilter = filter === "All" || p.status === filter;
      const specialtyText = getSpecialtyLabel(p.specialty);
      const matchesSearch =
        !query ||
        [p.name, p.email, p.specialty, specialtyText, p.area, p.id].some((v) =>
          String(v || "").toLowerCase().includes(query)
        );
      return matchesFilter && matchesSearch;
    });
  }, [providers, filter, search]);

  const tabLabel = (status) => {
    if (status === "All") return "All providers";
    if (status === "Suspended") return "Suspended";
    return `${status} (${count(status)})`;
  };

  return (
    <>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ margin: 0, fontSize: 26, color: "#0f172a" }}>Manage Providers</h1>
        <p style={{ margin: "7px 0 0", color: "#64748b", fontSize: 14 }}>
          Verify expertise. Keep the quality of our community high.
        </p>
      </div>

      <section className="customer-card" style={{ marginBottom: 16 }}>
        <input
          className="customer-input"
          style={{ width: "100%", boxSizing: "border-box" }}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, specialty, or area..."
          aria-label="Search providers"
        />
      </section>

      <div className="customer-tabs">
        {FILTERS.map((status) => (
          <button
            key={status}
            type="button"
            className={`customer-tab-btn${filter === status ? " active" : ""}`}
            onClick={() => setFilter(status)}
          >
            {tabLabel(status)}
          </button>
        ))}
      </div>

      <section className="customer-card">
        <div className="customer-card-header">
          <div className="customer-card-title">All providers</div>
        </div>
        {loading ? (
          <p style={{ color: "#64748b" }}>Loading providers...</p>
        ) : visibleProviders.length === 0 ? (
          <p style={{ color: "#64748b" }}>No providers match your search.</p>
        ) : (
          <div style={{ overflowX: "auto" }}>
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
                {visibleProviders.map((p) => (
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
              </tbody>
            </table>
          </div>
        )}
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
            <p><strong>ID:</strong> {selected.id}</p>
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