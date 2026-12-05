import { useEffect, useMemo, useState } from "react";
import {
  collection,
  doc,
  onSnapshot,
  updateDoc,
} from "firebase/firestore";
import { db } from "../../firebase";

const FILTERS = ["All", "Pending", "Confirmed", "Completed", "Cancelled"];

function badgeClass(status) {
  if (status === "Pending") return "status-pending";
  if (status === "Completed") return "status-completed";
  if (status === "Cancelled") return "status-cancelled";
  return "status-confirmed";
}

function formatId(booking) {
  const code = booking.bookingCode || booking.id.slice(0, 6);
  return String(code).startsWith("#") ? String(code) : `#${code}`;
}

function formatFee(price) {
  if (price === undefined || price === null || price === "") return "—";
  const number = Number(String(price).replace(/[^\d.]/g, ""));
  return Number.isFinite(number) && String(price).match(/\d/)
    ? `EGP ${number.toLocaleString("en-EG")}`
    : String(price);
}

function customerName(booking) {
  return booking.customer || booking.customerName || booking.customerEmail || "—";
}

export default function AllBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "bookings"),
      (snapshot) => {
        const list = snapshot.docs
          .map((d) => ({
            id: d.id,
            ...d.data(),
          }))
          .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

        setBookings(list);
        setLoading(false);
      },
      (error) => {
        console.error("Error loading platform bookings:", error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const updateStatus = async (id, status) => {
    try {
      await updateDoc(doc(db, "bookings", id), { status });
      if (selected && selected.id === id) {
        setSelected((prev) => (prev ? { ...prev, status } : null));
      }
    } catch (error) {
      console.error("Error updating booking status:", error);
      alert("حصل مشكلة أثناء تحديث حالة الحجز.");
    }
  };

  const visibleBookings = useMemo(() => {
    const queryText = search.trim().toLowerCase();
    return bookings.filter((b) => {
      const status = b.status || "Pending";
      const statusMatch = filter === "All" || status === filter;
      const searchMatch =
        !queryText ||
        [
          b.id,
          b.bookingCode,
          b.service,
          b.provider,
          b.customer,
          b.customerName,
          b.customerEmail,
          b.date,
        ].some((v) => String(v || "").toLowerCase().includes(queryText));
      return statusMatch && searchMatch;
    });
  }, [bookings, filter, search]);

  const closed = (status) => status === "Completed" || status === "Cancelled";

  return (
    <>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ margin: 0, fontSize: 26, color: "#0f172a" }}>All Bookings</h1>
        <p style={{ margin: "7px 0 0", color: "#64748b", fontSize: 14 }}>
          Every booking, every status, across Alexandria.
        </p>
      </div>

      <section className="customer-card" style={{ marginBottom: 16 }}>
        <input
          className="customer-input"
          style={{ width: "100%", boxSizing: "border-box" }}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search booking ID, customer, or service..."
          aria-label="Search bookings"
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
            {status}
          </button>
        ))}
      </div>

      <section className="customer-card">
        <div className="customer-card-header">
          <div className="customer-card-title">All platform bookings</div>
        </div>
        {loading ? (
          <p style={{ padding: "20px", color: "#64748b" }}>Loading bookings...</p>
        ) : visibleBookings.length === 0 ? (
          <div style={{ padding: "28px 12px", textAlign: "center", color: "#64748b" }}>
            <div style={{ fontSize: 30, marginBottom: 8 }}>▤</div>
            <strong style={{ color: "#334155" }}>No bookings found</strong>
            <p style={{ margin: "6px 0 0", fontSize: 13 }}>
              {bookings.length === 0
                ? "There are no bookings in Firestore yet."
                : "Try changing the search or selected filter."}
            </p>
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="customer-table">
              <thead>
                <tr>
                  <th>Booking / service</th>
                  <th>Customer</th>
                  <th>Provider</th>
                  <th>Visit fee</th>
                  <th>Status</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {visibleBookings.map((b) => {
                  const status = b.status || "Pending";
                  return (
                    <tr key={b.id}>
                      <td>
                        <strong>{formatId(b)}</strong>
                        <div style={{ color: "#94a3b8", fontSize: 12 }}>
                          {b.service || "—"}
                        </div>
                      </td>
                      <td>{customerName(b)}</td>
                      <td>{b.provider || "—"}</td>
                      <td>{formatFee(b.price)}</td>
                      <td>
                        <span className={`status-pill ${badgeClass(status)}`}>
                          {status}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="customer-tab-btn"
                          onClick={() => setSelected(b)}
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Booking details"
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
            style={{ width: "min(100%, 500px)", boxSizing: "border-box" }}
          >
            <div className="customer-card-header">
              <div className="customer-card-title">Booking Details</div>
              <button
                type="button"
                className="customer-tab-btn"
                onClick={() => setSelected(null)}
              >
                Close
              </button>
            </div>
            <p><strong>Booking ID:</strong> {formatId(selected)}</p>
            <p><strong>Customer:</strong> {customerName(selected)}</p>
            <p><strong>Service:</strong> {selected.service || "—"}</p>
            <p><strong>Provider:</strong> {selected.provider || "—"}</p>
            <p><strong>Date:</strong> {selected.date || "—"}</p>
            <p><strong>Visit fee:</strong> {formatFee(selected.price)}</p>
            <p><strong>Status:</strong> {selected.status || "Pending"}</p>
            <p><strong>Notes:</strong> {selected.notes || "No notes provided."}</p>
            {!closed(selected.status || "Pending") && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
                {(selected.status || "Pending") === "Pending" && (
                  <button
                    type="button"
                    className="customer-primary-btn"
                    onClick={() => updateStatus(selected.id, "Confirmed")}
                  >
                    Confirm
                  </button>
                )}
                <button
                  type="button"
                  className="customer-tab-btn"
                  onClick={() => updateStatus(selected.id, "Completed")}
                >
                  Complete
                </button>
                <button
                  type="button"
                  className="customer-danger-btn"
                  onClick={() => updateStatus(selected.id, "Cancelled")}
                >
                  Cancel
                </button>
              </div>
            )}
          </section>
        </div>
      )}

      <style>{`.status-cancelled { background: #fee2e2; color: #b91c1c; }`}</style>
    </>
  );
}