import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  doc,
  getDoc,
  collection,
  query,
  where,
  getDocs,
  addDoc,
} from "firebase/firestore";
import { db } from "../../firebase";
import { useAuth } from "../../context/AuthContext";
import { SPECIALTIES } from "../../constants/specialties";

const getSpecialtyLabel = (value) =>
  SPECIALTIES.find((s) => s.value === value)?.label || value || "General Maintenance";

function formatDisplayDate(isoString) {
  if (!isoString) return "";
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return isoString;
  return parsed.toLocaleString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function ProviderProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [provider, setProvider] = useState(null);
  const [providerServices, setProviderServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [selectedServiceId, setSelectedServiceId] = useState("");
  const [date, setDate] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [booked, setBooked] = useState(false);

  // تحميل بيانات مقدم الخدمة وخدماته النشطة من Firestore
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError("");

    const loadProviderAndServices = async () => {
      try {
        const providerSnap = await getDoc(doc(db, "providers", id));
        if (cancelled) return;

        if (!providerSnap.exists()) {
          setProvider(null);
          return;
        }

        const providerData = { id: providerSnap.id, ...providerSnap.data() };
        setProvider(providerData);

        const servicesQ = query(
          collection(db, "services"),
          where("providerId", "==", id),
          where("active", "==", true)
        );
        const servicesSnap = await getDocs(servicesQ);
        if (cancelled) return;

        const servicesList = servicesSnap.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        }));
        setProviderServices(servicesList);
        if (servicesList.length > 0) {
          setSelectedServiceId(servicesList[0].id);
        }
      } catch (err) {
        console.error("Error loading provider:", err);
        if (!cancelled) {
          setLoadError("Could not load this provider. Please try again.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadProviderAndServices();

    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleBookService = async (e) => {
    e.preventDefault();

    if (!user) {
      navigate("/login");
      return;
    }

    if (!provider || submitting) return;

    setSubmitting(true);
    try {
      const chosenService = providerServices.find(
        (s) => s.id === selectedServiceId
      );

      const serviceTitle =
        chosenService?.title || getSpecialtyLabel(provider.specialty);

      const numericPrice = Number(
        chosenService?.price ?? provider.hourlyRate ?? 0
      );
      const formattedPrice =
        numericPrice > 0
          ? `${numericPrice.toLocaleString("en-EG")} EGP`
          : "TBD";

      const customerName =
        user.fullName || user.name || user.email || "Customer";
      const bookingCode = `BK-${Math.floor(1000 + Math.random() * 9000)}`;

      // 1. حفظ الحجز في bookings عشان يظهر عند العميل في My Bookings
      await addDoc(collection(db, "bookings"), {
        bookingCode,
        customerId: user.uid,
        customerName,
        providerId: provider.id,
        provider: provider.fullName || "Service Provider",
        service: serviceTitle,
        date: formatDisplayDate(date),
        rawDate: date,
        price: formattedPrice,
        notes: notes.trim(),
        status: "Pending",
        createdAt: Date.now(),
      });

      // 2. حفظ الطلب في jobRequests عشان يظهر عند الفني في Dashboard و Job Requests
      await addDoc(collection(db, "jobRequests"), {
        requestCode: bookingCode.replace("BK-", "REQ-"),
        providerId: provider.id,
        customerId: user.uid,
        customerName,
        customerPhone: user.phone || "Not provided",
        service: serviceTitle,
        date: date,
        location: user.address || user.location || provider.location || "Alexandria",
        price: numericPrice,
        notes: notes.trim(),
        status: "Pending",
        createdAt: Date.now(),
      });

      setBooked(true);
      setTimeout(() => {
        navigate("/customer/bookings");
      }, 1500);
    } catch (error) {
      console.error("Error creating booking:", error);
      alert("حصل مشكلة أثناء تأكيد الحجز، حاولي تاني.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="public-container" style={{ maxWidth: "850px" }}>
        <p style={{ color: "#64748b" }}>Loading provider...</p>
      </div>
    );
  }

  if (loadError || !provider) {
    return (
      <div className="public-container" style={{ maxWidth: "850px" }}>
        <Link to="/search" style={{ color: "#2563eb", textDecoration: "none", fontSize: "14px", fontWeight: "600" }}>
          ← Back to Search Results
        </Link>
        <p style={{ color: "#475569", marginTop: "20px" }}>
          {loadError || "This service provider was not found."}
        </p>
      </div>
    );
  }

  return (
    <div className="public-container" style={{ maxWidth: "850px" }}>
      <Link to="/search" style={{ color: "#2563eb", textDecoration: "none", fontSize: "14px", fontWeight: "600" }}>
        ← Back to Search Results
      </Link>

      <div
        style={{
          backgroundColor: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: "12px",
          padding: "28px",
          marginTop: "16px",
        }}
      >
        <span className="service-category-badge">{getSpecialtyLabel(provider.specialty)}</span>
        <h1 style={{ fontSize: "28px", margin: "12px 0 6px 0" }}>{provider.fullName}</h1>
        <div style={{ color: "#f59e0b", fontWeight: "600", marginBottom: "12px" }}>
          {provider.reviewsCount > 0
            ? `★ ${provider.rating} (${provider.reviewsCount} customer reviews)`
            : "New provider"}
          {provider.location ? ` • ${provider.location}` : ""}
        </div>
        {provider.bio && (
          <p style={{ color: "#475569", lineHeight: "1.6", marginBottom: "20px" }}>
            {provider.bio}
          </p>
        )}
        <div style={{ fontSize: "18px", fontWeight: "700", color: "#0f172a" }}>
          Starting Visit Fee:{" "}
          {provider.hourlyRate > 0
            ? `${Number(provider.hourlyRate).toLocaleString("en-EG")} EGP`
            : "Not set"}
        </div>

        <hr style={{ border: "none", borderTop: "1px solid #e2e8f0", margin: "24px 0" }} />

        <h3 style={{ fontSize: "18px", marginBottom: "14px" }}>Book an Appointment</h3>

        {booked && (
          <div
            style={{
              backgroundColor: "#ecfdf5",
              color: "#059669",
              padding: "12px",
              borderRadius: "8px",
              marginBottom: "16px",
              border: "1px solid #a7f3d0",
            }}
          >
            Booking confirmed with {provider.fullName}! Redirecting to My Bookings...
          </div>
        )}

        <form onSubmit={handleBookService} style={{ display: "flex", flexDirection: "column", gap: "14px", maxWidth: "450px" }}>
          {providerServices.length > 0 && (
            <div>
              <label style={{ display: "block", fontSize: "13px", fontWeight: "600", marginBottom: "6px" }}>
                Select Service
              </label>
              <select
                value={selectedServiceId}
                onChange={(e) => setSelectedServiceId(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  backgroundColor: "#ffffff",
                  color: "#0f172a",
                }}
              >
                {providerServices.map((srv) => (
                  <option key={srv.id} value={srv.id}>
                    {srv.title} ({Number(srv.price).toLocaleString("en-EG")} EGP)
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label style={{ display: "block", fontSize: "13px", fontWeight: "600", marginBottom: "6px" }}>
              Preferred Date & Time
            </label>
            <input
              type="datetime-local"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              style={{
                width: "100%",
                padding: "10px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                backgroundColor: "#ffffff",
                color: "#0f172a",
              }}
            />
          </div>

          <div>
            <label style={{ display: "block", fontSize: "13px", fontWeight: "600", marginBottom: "6px" }}>
              Problem Description
            </label>
            <textarea
              rows={3}
              placeholder="Describe the issue briefly..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              required
              style={{
                width: "100%",
                padding: "10px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                backgroundColor: "#ffffff",
                color: "#0f172a",
              }}
            />
          </div>

          <button
            type="submit"
            disabled={submitting || booked}
            className="btn-primary"
            style={{ width: "fit-content" }}
          >
            {!user
              ? "Sign In to Book"
              : submitting
              ? "Confirming..."
              : "Confirm Booking"}
          </button>
        </form>
      </div>
    </div>
  );
}