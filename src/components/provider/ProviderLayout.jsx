
import { useEffect, useState } from "react";
import { NavLink, Outlet, useNavigate, Link } from "react-router-dom";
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
import {
  INITIAL_EARNINGS_BY_MONTH,
  INITIAL_JOB_REQUESTS,
  INITIAL_TRANSACTIONS,
} from "../../pages/provider/providerMockData";
import "../../styles/provider.css";

export default function ProviderLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [isNavigationOpen, setIsNavigationOpen] = useState(false);
  const [jobRequests, setJobRequests] = useState([]);

  const [providerProfile, setProviderProfile] = useState({
    fullName: user?.fullName || "",
    email: user?.email || "",
    phone: user?.phone || "",
    specialty: user?.specialty || "",
  });

  useEffect(() => {
    if (!user?.uid) return;

    let isMounted = true;

    const loadProviderData = async () => {
      setProviderProfile((currentProfile) => ({
        ...currentProfile,
        fullName: user.fullName ?? "",
        email: user.email ?? "",
        phone: user.phone ?? "",
        specialty: user.specialty ?? "",
      }));

      try {
        // 1. تحميل بروفايل الفني
        const providerRef = doc(db, "providers", user.uid);
        const providerSnap = await getDoc(providerRef);

        if (!isMounted) return;

        if (providerSnap.exists()) {
          const providerData = providerSnap.data();

          setProviderProfile((currentProfile) => ({
            ...currentProfile,
            ...providerData,
            email: user.email || "",
          }));
        }

        // 2. تحميل طلبات الشغل الخاصة بالفني من Firestore
        const requestsRef = collection(db, "jobRequests");
        const q = query(requestsRef, where("providerId", "==", user.uid));
        const snapshot = await getDocs(q);

        if (!isMounted) return;

        if (snapshot.empty) {
          const seeded = [];
          for (const item of INITIAL_JOB_REQUESTS) {
            const { id, ...rest } = item;
            const docRef = await addDoc(requestsRef, {
              ...rest,
              requestCode: id,
              providerId: user.uid,
            });
            seeded.push({ id: docRef.id, requestCode: id, ...rest });
          }
          setJobRequests(seeded);
        } else {
          const list = snapshot.docs.map((d) => ({
            id: d.id,
            ...d.data(),
          }));
          setJobRequests(list);
        }
      } catch (error) {
        console.error("Error loading provider data:", error);
      }
    };

    loadProviderData();

    return () => {
      isMounted = false;
    };
  }, [user]);

  const closeNavigation = () => setIsNavigationOpen(false);

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const outletContext = {
    jobRequests,
    setJobRequests,
    providerProfile,
    setProviderProfile,
    earningsByMonth: INITIAL_EARNINGS_BY_MONTH,
    transactions: INITIAL_TRANSACTIONS,
  };

  return (
    <div className="provider-shell" dir="ltr">
      <aside className={`provider-sidebar${isNavigationOpen ? " is-open" : ""}`}>
        <div className="provider-sidebar-header">
          <NavLink
            to="/"
            className="provider-brand"
            onClick={closeNavigation}
          >
            <span><i className="fa-regular fa-house"></i></span>
            <span>BEITAK</span>
          </NavLink>

          <button
            type="button"
            className="provider-menu-toggle"
            aria-label={isNavigationOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={isNavigationOpen}
            aria-controls="provider-navigation"
            onClick={() => setIsNavigationOpen((isOpen) => !isOpen)}
          >
            <i
              className={`fa-solid ${isNavigationOpen ? "fa-xmark" : "fa-bars"}`}
              aria-hidden="true"
            />
            <span>{isNavigationOpen ? "Close" : "Menu"}</span>
          </button>
        </div>

        <nav
          className="provider-nav"
          id="provider-navigation"
          aria-label="Provider navigation"
        >
          <NavLink
            to="/provider/dashboard"
            end
            className={({ isActive }) =>
              `provider-nav-link${isActive ? " active" : ""}`
            }
            onClick={closeNavigation}
          >
            <i className="fa-solid fa-chart-line" aria-hidden="true" />
            <span>Dashboard</span>
          </NavLink>

          <NavLink
            to="/provider/requests"
            className={({ isActive }) =>
              `provider-nav-link${isActive ? " active" : ""}`
            }
            onClick={closeNavigation}
          >
            <i className="fa-solid fa-clipboard-list" aria-hidden="true" />
            <span>Job Requests</span>
          </NavLink>

          <NavLink
            to="/provider/services"
            className={({ isActive }) =>
              `provider-nav-link${isActive ? " active" : ""}`
            }
            onClick={closeNavigation}
          >
            <i className="fa-solid fa-screwdriver-wrench" aria-hidden="true" />
            <span>My Services</span>
          </NavLink>

          <NavLink
            to="/provider/profile"
            className={({ isActive }) =>
              `provider-nav-link${isActive ? " active" : ""}`
            }
            onClick={closeNavigation}
          >
            <i className="fa-solid fa-user-gear" aria-hidden="true" />
            <span>Profile & Earnings</span>
          </NavLink>

          <Link to="/" className="customer-nav-link">
            ← Back to Website
          </Link>
        </nav>

        <button
          type="button"
          className="provider-logout-btn"
          onClick={handleLogout}
        >
          <i className="fa-solid fa-arrow-right-from-bracket" aria-hidden="true" />
          <span>Logout</span>
        </button>
      </aside>

      <div className="provider-main">
        <header className="provider-topbar">
          <span className="provider-welcome">
            Welcome back, {providerProfile.fullName || "Provider"}
          </span>
          <span className="provider-role-badge">Provider Account</span>
        </header>

        <main className="provider-content">
          <Outlet context={outletContext} />
        </main>
      </div>
    </div>
  );
}