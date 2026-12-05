import { useState, useEffect } from "react";
import {
  collection,
  query,
  where,
  getDocs,
  addDoc,
  doc,
  updateDoc,
} from "firebase/firestore";
import { db } from "../../firebase"; // تأكدي من اسم ملف الفايربيز عندك
import { useAuth } from "../../context/AuthContext";

const INITIAL_BOOKINGS = [
  {
    bookingCode: "BK-1024",
    service: "AC Maintenance & Gas Refill",
    provider: "Ahmed Hassan",
    date: "Nov 29, 2026 - 11:00 AM",
    price: "450 EGP",
    status: "Confirmed",
  },
  {
    bookingCode: "BK-1019",
    service: "Electrical Panel Inspection",
    provider: "Omar Tarek",
    date: "Dec 02, 2026 - 02:00 PM",
    price: "350 EGP",
    status: "Pending",
  },
  {
    bookingCode: "BK-1021",
    service: "Kitchen Plumbing Repair",
    provider: "Mahmoud Ali",
    date: "Nov 22, 2026 - 10:30 AM",
    price: "300 EGP",
    status: "Completed",
  },
];

export default function MyBookings() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [filter, setFilter] = useState("All");
  const [loading, setLoading] = useState(true);

  // 1. جلب الحجوزات من Firestore أول ما الصفحة تفتح
  useEffect(() => {
    const fetchBookings = async () => {
      if (!user) return;
      try {
        const bookingsRef = collection(db, "bookings");
        const q = query(bookingsRef, where("customerId", "==", user.uid));
        const snapshot = await getDocs(q);

        // لو العميل ده ملوش حجوزات لسه في Firestore، نضيفله البيانات المبدئية مرة واحدة
        if (snapshot.empty) {
          const seeded = [];
          for (const item of INITIAL_BOOKINGS) {
            const docRef = await addDoc(bookingsRef, {
              ...item,
              customerId: user.uid,
              customerName: user.name || user.email,
            });
            seeded.push({ id: docRef.id, ...item });
          }
          setBookings(seeded);
        } else {
          const list = snapshot.docs.map((d) => ({
            id: d.id, // ده الـ Document ID الحقيقي في Firestore
            ...d.data(),
          }));
          setBookings(list);
        }
      } catch (error) {
        console.error("Error fetching bookings:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchBookings();
  }, [user]);

  // تصفية الحجوزات حسب التاب المختار
  const filteredBookings =
    filter === "All"
      ? bookings
      : bookings.filter((item) => item.status === filter);

  // 2. إلغاء الحجز في Firestore وتحديث الشاشة
  const handleCancel = async (docId) => {
    try {
      const bookingDoc = doc(db, "bookings", docId);
      await updateDoc(bookingDoc, { status: "Cancelled" });

      setBookings((prev) =>
        prev.map((b) => (b.id === docId ? { ...b, status: "Cancelled" } : b))
      );
    } catch (error) {
      console.error("Error cancelling booking:", error);
      alert("حصل مشكلة أثناء إلغاء الحجز، حاولي تاني.");
    }
  };

  return (
    <div className="customer-card">
      <div className="customer-card-header">
        <h3 className="customer-card-title">My Bookings</h3>
      </div>

      {/* أزرار الفلترة */}
      <div className="customer-tabs">
        {["All", "Confirmed", "Pending", "Completed", "Cancelled"].map((tab) => (
          <button
            key={tab}
            onClick={() => setFilter(tab)}
            className={`customer-tab-btn ${filter === tab ? "active" : ""}`}
          >
            {tab}
          </button>
        ))}
      </div>

      {loading ? (
        <p style={{ padding: "20px", color: "#64748b" }}>Loading bookings...</p>
      ) : (
        <table className="customer-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Service</th>
              <th>Provider</th>
              <th>Date & Time</th>
              <th>Price</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {filteredBookings.map((booking) => (
              <tr key={booking.id}>
                <td>
                  <strong>{booking.bookingCode || booking.id.slice(0, 6)}</strong>
                </td>
                <td>{booking.service}</td>
                <td>{booking.provider}</td>
                <td>{booking.date}</td>
                <td>{booking.price}</td>
                <td>
                  <span
                    className={`status-pill status-${booking.status.toLowerCase()}`}
                  >
                    {booking.status}
                  </span>
                </td>
                <td>
                  {booking.status === "Pending" ? (
                    <button
                      onClick={() => handleCancel(booking.id)}
                      className="customer-danger-btn"
                    >
                      Cancel
                    </button>
                  ) : (
                    <span style={{ color: "#94a3b8", fontSize: "13px" }}>—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}