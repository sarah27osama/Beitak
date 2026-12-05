import { useEffect, useMemo, useState } from "react";
import {
  collection,
  doc,
  onSnapshot,
  query,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "../../firebase";

const FILTERS = ["All", "Active", "Suspended"];

export default function ManageUsers() {
  const [customers, setCustomers] = useState([]);
  const [bookingsByCustomer, setBookingsByCustomer] = useState({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    // 1. الاستماع اللحظي لكل العملاء من Firestore
    const customersQ = query(
      collection(db, "users"),
      where("role", "==", "customer")
    );

    const unsubUsers = onSnapshot(
      customersQ,
      (snapshot) => {
        const list = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ...data,
            name: data.fullName || data.name || "Customer",
            area: data.address || data.location || data.area || "—",
            status: data.status || "Active",
          };
        });
        setCustomers(list);
        setLoading(false);
      },
      (error) => {
        console.error("Error loading customers:", error);
        setLoading(false);
      }
    );

    // 2. حساب عدد الحجوزات الفعلي لكل عميل من bookings
    const unsubBookings = onSnapshot(collection(db, "bookings"), (snapshot) => {
      const counts = {};
      snapshot.docs.forEach((d) => {
        const cId = d.data().customerId;
        if (cId) {
          counts[cId] = (counts[cId] || 0) + 1;
        }
      });
      setBookingsByCustomer(counts);
    });

    return () => {
      unsubUsers();
      unsubBookings();
    };
  }, []);

  const changeStatus = async (id, status) => {
    try {
      await updateDoc(doc(db, "users", id), { status });
      if (selected && selected.id === id) {
        setSelected((prev) => (prev ? { ...prev, status } : null));
      }
    } catch (error) {
      console.error("Error updating user status:", error);
      alert("حصل مشكلة أثناء تحديث حالة المستخدم.");
    }
  };

  const usersWithCounts = useMemo(
    () =>
      customers.map((u) => ({
        ...u,
        bookings: bookingsByCustomer[u.id] ?? 0,
      })),
    [customers, bookingsByCustomer]
  );

  const visibleUsers = useMemo(() => {
    const queryText = search.trim().toLowerCase();
    return usersWithCounts.filter((u) => {
      const statusMatch = filter === "All" || u.status === filter;
      const searchMatch =
        !queryText ||
        [u.name, u.email, u.area, u.id].some((v) =>
          String(v || "").toLowerCase().includes(queryText)
        );
      return statusMatch && searchMatch;
    });
  }, [usersWithCounts, search, filter]);

  return (
    <>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ margin: 0, fontSize: 26, color: "#0f172a" }}>Manage Users</h1>
        <p style={{ margin: "7px 0 0", color: "#64748b", fontSize: 14 }}>
          A clear view of the people who call BEITAK home.
        </p>
      </div>

      <section className="customer-card" style={{ marginBottom: 16 }}>
        <input
          className="customer-input"
          style={{ width: "100%", boxSizing: "border-box" }}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search customer name or email..."
          aria-label="Search users"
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
          <div className="customer-card-title">Customers</div>
        </div>
        {loading ? (
          <p style={{ color: "#64748b" }}>Loading customers...</p>
        ) : visibleUsers.length === 0 ? (
          <p style={{ color: "#64748b" }}>No users match your search.</p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="customer-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Area</th>
                  <th>Bookings</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {visibleUsers.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <strong>{u.name}</strong>
                      <div style={{ color: "#94a3b8", fontSize: 12 }}>{u.email}</div>
                    </td>
                    <td>{u.area || "—"}</td>
                    <td>{u.bookings}</td>
                    <td>
                      <span
                        className={`status-pill ${
                          u.status === "Active" ? "status-confirmed" : "status-suspended"
                        }`}
                      >
                        {u.status}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                        {u.status === "Suspended" ? (
                          <button
                            type="button"
                            className="customer-tab-btn"
                            onClick={() => changeStatus(u.id, "Active")}
                          >
                            Restore
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="customer-danger-btn"
                            onClick={() => changeStatus(u.id, "Suspended")}
                          >
                            Suspend
                          </button>
                        )}
                        <button
                          type="button"
                          className="customer-tab-btn"
                          onClick={() => setSelected(u)}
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
          aria-label="Customer details"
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
            style={{ width: "min(100%, 460px)", boxSizing: "border-box" }}
          >
            <div className="customer-card-header">
              <div className="customer-card-title">Customer Details</div>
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
            <p><strong>Area:</strong> {selected.area || "—"}</p>
            <p><strong>Bookings:</strong> {selected.bookings}</p>
            <p><strong>Status:</strong> {selected.status}</p>
          </section>
        </div>
      )}
    </>
  );
}