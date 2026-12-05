import { useState, useEffect } from "react";
import {
  collection,
  query,
  where,
  getDocs,
  addDoc,
} from "firebase/firestore";
import { db } from "../../firebase"; // تأكدي إن المسار مطابق لمسار ملف الفايربيز عندك
import { useAuth } from "../../context/AuthContext";

const INITIAL_REVIEWS = [
  {
    service: "Kitchen Plumbing Repair",
    provider: "Mahmoud Ali",
    rating: 5,
    comment: "Arrived right on time and fixed the leak cleanly. Highly recommended!",
    date: "Nov 23, 2026",
  },
];

export default function MyReviews() {
  const { user } = useAuth();
  const [reviews, setReviews] = useState([]);
  const [service, setService] = useState("");
  const [provider, setProvider] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // 1. جلب التقييمات من Firestore أول ما الصفحة تفتح
  useEffect(() => {
    const fetchReviews = async () => {
      if (!user) return;
      try {
        const reviewsRef = collection(db, "reviews");
        const q = query(reviewsRef, where("customerId", "==", user.uid));
        const snapshot = await getDocs(q);

        // لو العميل ملوش تقييمات لسه في الداتابيز، نضيف التقييم المبدئي مرة واحدة
        if (snapshot.empty) {
          const seeded = [];
          for (const item of INITIAL_REVIEWS) {
            const docRef = await addDoc(reviewsRef, {
              ...item,
              customerId: user.uid,
              customerName: user.name || user.email,
              createdAt: Date.now(),
            });
            seeded.push({ id: docRef.id, ...item });
          }
          setReviews(seeded);
        } else {
          const list = snapshot.docs
            .map((d) => ({
              id: d.id,
              ...d.data(),
            }))
            .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
          setReviews(list);
        }
      } catch (error) {
        console.error("Error fetching reviews:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchReviews();
  }, [user]);

  // 2. حفظ التقييم الجديد في Firestore وتحديث الشاشة
  const handleAddReview = async (e) => {
    e.preventDefault();
    if (!service.trim() || !provider.trim() || !comment.trim() || !user) return;

    setSubmitting(true);
    try {
      const today = new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "2-digit",
        year: "numeric",
      });

      const newReviewData = {
        service,
        provider,
        rating: Number(rating),
        comment,
        date: today,
        customerId: user.uid,
        customerName: user.name || user.email,
        createdAt: Date.now(),
      };

      const docRef = await addDoc(collection(db, "reviews"), newReviewData);

      setReviews([{ id: docRef.id, ...newReviewData }, ...reviews]);
      setService("");
      setProvider("");
      setRating(5);
      setComment("");
    } catch (error) {
      console.error("Error adding review:", error);
      alert("حصل مشكلة أثناء حفظ التقييم، حاولي تاني.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      {/* فورم إضافة تقييم جديد */}
      <div className="customer-card">
        <div className="customer-card-header">
          <h3 className="customer-card-title">Write a Service Review</h3>
        </div>

        <form onSubmit={handleAddReview} className="customer-form">
          <div className="customer-field">
            <label className="customer-label">Service Name</label>
            <input
              type="text"
              placeholder="e.g., AC Maintenance"
              value={service}
              onChange={(e) => setService(e.target.value)}
              className="customer-input"
              required
            />
          </div>

          <div className="customer-field">
            <label className="customer-label">Provider Name</label>
            <input
              type="text"
              placeholder="e.g., Ahmed Hassan"
              value={provider}
              onChange={(e) => setProvider(e.target.value)}
              className="customer-input"
              required
            />
          </div>

          <div className="customer-field">
            <label className="customer-label">Rating (1 to 5 Stars)</label>
            <select
              value={rating}
              onChange={(e) => setRating(e.target.value)}
              className="customer-input"
            >
              <option value={5}>★★★★★ (5 - Excellent)</option>
              <option value={4}>★★★★☆ (4 - Very Good)</option>
              <option value={3}>★★★☆☆ (3 - Good)</option>
              <option value={2}>★★☆☆☆ (2 - Fair)</option>
              <option value={1}>★☆☆☆☆ (1 - Poor)</option>
            </select>
          </div>

          <div className="customer-field">
            <label className="customer-label">Your Feedback</label>
            <textarea
              rows={3}
              placeholder="Share your experience with this service..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="customer-input"
              required
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="customer-primary-btn"
            style={{ width: "fit-content" }}
          >
            {submitting ? "Submitting..." : "Submit Review"}
          </button>
        </form>
      </div>

      {/* قائمة التقييمات السابقة */}
      <div className="customer-card">
        <div className="customer-card-header">
          <h3 className="customer-card-title">My Submitted Reviews ({reviews.length})</h3>
        </div>

        {loading ? (
          <p style={{ padding: "20px", color: "#64748b" }}>Loading reviews...</p>
        ) : (
          <div className="customer-item-list">
            {reviews.map((rev) => (
              <div key={rev.id} className="customer-item-box">
                <div>
                  <strong style={{ fontSize: "15px" }}>
                    {rev.service} — <span style={{ color: "#2563eb" }}>{rev.provider}</span>
                  </strong>
                  <div style={{ color: "#f59e0b", margin: "4px 0", fontSize: "14px" }}>
                    {"★".repeat(rev.rating)}
                    {"☆".repeat(5 - rev.rating)}
                  </div>
                  <p style={{ color: "#475569", fontSize: "14px" }}>{rev.comment}</p>
                </div>
                <span style={{ color: "#64748b", fontSize: "12px" }}>{rev.date}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}