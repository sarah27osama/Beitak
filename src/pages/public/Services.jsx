import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  collection,
  query,
  where,
  onSnapshot,
} from "firebase/firestore";

import { db } from "../../firebase";

const DEFAULT_CATEGORIES = [
  "All",
  "Plumbing",
  "Electrical",
  "Painting",
  "AC Maintenance",
  "Carpentry",
  "Cleaning",
  "Appliance Repair",
  "Gardening",
  "Moving&Packing",
  "Insects Control",
];

// توحيد المسميات المختلفة في Firestore تحت القسم الرسمي للزرار
const CATEGORY_ALIASES = {
  ac: "AC Maintenance",
  "ac maintenance": "AC Maintenance",
  hvac: "AC Maintenance",
  electricity: "Electrical",
  electric: "Electrical",
  electrical: "Electrical",
  plumbing: "Plumbing",
  painting: "Painting",
  carpentry: "Carpentry",
  cleaning: "Cleaning",
  "appliance repair": "Appliance Repair",
  appliances: "Appliance Repair",
  gardening: "Gardening",
  "moving and packing": "Moving&Packing",
  "moving packing": "Moving&Packing",
  moving: "Moving&Packing",
  "insects control": "Insects Control",
  "pest control": "Insects Control",
};

function getCanonicalCategory(value) {
  const cleaned = String(value || "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[-_]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) return "General";
  if (CATEGORY_ALIASES[cleaned]) return CATEGORY_ALIASES[cleaned];

  // لو اسم قسم جديد فعلاً مش في القائمة، نرجعه زي ما هو بأول حرف كابيتال
  return String(value).trim();
}

export default function Services() {
  const [services, setServices] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const servicesQuery = query(
      collection(db, "services"),
      where("active", "==", true)
    );

    const unsubscribe = onSnapshot(
      servicesQuery,
      (snapshot) => {
        const seenKeys = new Set();
        const uniqueServices = [];

        snapshot.docs.forEach((serviceDoc) => {
          const data = serviceDoc.data();
          const canonicalCategory = getCanonicalCategory(
            data.category || data.specialty
          );

          // منع تكرار الكروت المتشابهة في العنوان والقسم والسعر
          const dedupeKey = `${canonicalCategory.toLowerCase()}|${String(
            data.title || ""
          )
            .toLowerCase()
            .trim()}|${data.price}`;

          if (!seenKeys.has(dedupeKey)) {
            seenKeys.add(dedupeKey);
            uniqueServices.push({
              id: serviceDoc.id,
              ...data,
              canonicalCategory,
            });
          }
        });

        setServices(uniqueServices);
        setError("");
        setIsLoading(false);
      },
      (error) => {
        console.error("Error loading public services:", error);
        setError("Unable to load services. Please try again.");
        setIsLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const filtered =
    selectedCategory === "All"
      ? services
      : services.filter(
          (service) => service.canonicalCategory === selectedCategory
        );

  return (
    <div className="public-container">
      <h1 className="section-heading">
        All Home Maintenance Services
      </h1>

      <p style={{ color: "#475569", marginBottom: "24px" }}>
        Browse our verified maintenance categories and book trusted technicians in Alexandria.
      </p>

      {/* Category Filter Buttons */}
      <div
        style={{
          display: "flex",
          gap: "10px",
          flexWrap: "wrap",
          marginBottom: "28px",
        }}
      >
        {DEFAULT_CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={
              selectedCategory === cat
                ? "btn-primary"
                : "btn-outline"
            }
            style={{ cursor: "pointer" }}
          >
            {cat}
          </button>
        ))}
      </div>

      {isLoading ? (
        <p>Loading services...</p>
      ) : error ? (
        <p role="alert" style={{ color: "#dc2626" }}>
          {error}
        </p>
      ) : filtered.length === 0 ? (
        <p style={{ color: "#475569" }}>
          No services available in this category yet.
        </p>
      ) : (
        <div className="cards-grid">
          {filtered.map((service) => (
            <div key={service.id} className="service-card">
              <div>
                <span className="service-category-badge">
                  {service.canonicalCategory}
                </span>

                <h3
                  style={{
                    fontSize: "18px",
                    margin: "12px 0 8px 0",
                  }}
                >
                  {service.title}
                </h3>

                <p
                  style={{
                    color: "#475569",
                    fontSize: "14px",
                    lineHeight: "1.5",
                  }}
                >
                  {service.description}
                </p>
              </div>

              <div>
                <div
                  style={{
                    fontWeight: "700",
                    color: "#0f172a",
                    marginBottom: "12px",
                  }}
                >
                  Starting from{" "}
                  {Number(service.price).toLocaleString("en-EG")} EGP
                </div>

                <Link
                  to={`/search?q=${encodeURIComponent(service.canonicalCategory)}`}
                  className="btn-primary"
                  style={{
                    display: "block",
                    textAlign: "center",
                  }}
                >
                  Book Now
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}