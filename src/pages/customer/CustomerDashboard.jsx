import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { collection, query, where, onSnapshot } from "firebase/firestore";
import { db } from "../../firebase";
import { useAuth } from "../../context/AuthContext";

export default function CustomerDashboard() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [reviewsCount, setReviewsCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.uid) return;

    // 1. الاستماع اللحظي لحجوزات العميل من Firestore
    const bookingsQ = query(
      collection(db, "bookings"),
      where("customerId", "==", user.uid)
    );

    const unsubscribeBookings = onSnapshot(
      bookingsQ,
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
        console.error("Error loading dashboard bookings:", error);
        setLoading(false);
      }
    );

    // 2. الاستماع اللحظي لعدد تقييمات العميل
    const reviewsQ = query(
      collection(db, "reviews"),
      where("customerId", "==", user.uid)
    );

    const unsubscribeReviews = onSnapshot(reviewsQ, (snapshot) => {
      setReviewsCount(snapshot.size);
    });

    return () => {
      unsubscribeBookings();
      unsubscribeReviews();
    };
  }, [user]);

  const activeBookings = bookings.filter((b) =>
    ["Pending", "Confirmed"].includes(b.status)
  ).length;

  const completedServices = bookings.filter(
    (b) => b.status === "Completed"
  ).length;

  const recentBookings = bookings.slice(0, 5);

  return (
    <div>
      {/* كروت الإحصائيات السريعة */}
      <div className="customer-stats-grid">
        <div className="customer-stat-card">
          <div className="customer-stat-label">Active Bookings</div>
          <div className="customer-stat-value">{activeBookings}</div>
        </div>

        <div className="customer-stat-card">
          <div className="customer-stat-label">Completed Services</div>
          <div className="customer-stat-value">{completedServices}</div>
        </div>

        <div className="customer-stat-card">
          <div className="customer-stat-label">Submitted Reviews</div>
          <div className="customer-stat-value">{reviewsCount}</div>
        </div>

        <div className="customer-stat-card">
          <div className="customer-stat-label">Account Email</div>
          <div className="customer-stat-value" style={{ fontSize: "15px", marginTop: "8px" }}>
            {user?.email || "customer@beitak.com"}
          </div>
        </div>
      </div>

      {/* جدول أحدث الحجوزات */}
      <div className="customer-card">
        <div className="customer-card-header">
          <h3 className="customer-card-title">Recent Service Bookings</h3>
          <Link to="/customer/bookings" className="customer-primary-btn">
            View All Bookings
          </Link>
        </div>

        {loading ? (
          <p style={{ padding: "20px", color: "#64748b" }}>Loading dashboard...</p>
        ) : recentBookings.length === 0 ? (
          <p style={{ padding: "20px", color: "#64748b" }}>
            No bookings yet.{" "}
            <Link to="/services" style={{ color: "#2563eb", fontWeight: "600" }}>
              Browse services
            </Link>{" "}
            to book your first appointment!
          </p>
        ) : (
          <table className="customer-table">
            <thead>
              <tr>
                <th>Booking ID</th>
                <th>Service</th>
                <th>Provider</th>
                <th>Scheduled Date</th>
                <th>Price</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {recentBookings.map((booking) => (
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
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}