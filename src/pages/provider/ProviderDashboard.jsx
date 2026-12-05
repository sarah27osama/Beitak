import { Link, useOutletContext } from "react-router-dom";
import { doc, updateDoc } from "firebase/firestore";
import { db } from "../../firebase";
import {
  formatProviderCurrency,
  formatProviderDate,
  formatProviderSpecialty,
  transitionJobRequest,
} from "./providerMockData";

function getStatusClass(status) {
  return `provider-status provider-status--${status.toLowerCase()}`;
}

export default function ProviderDashboard() {
  const {
    earningsByMonth,
    jobRequests,
    providerProfile,
    setJobRequests,
  } = useOutletContext();

  const newRequests = jobRequests.filter((request) => request.status === "Pending").length;
  const completedJobs = jobRequests.filter(
    (request) => request.status === "Completed",
  ).length;
  const totalEarnings = earningsByMonth.reduce(
    (total, month) => total + month.amount,
    0,
  );

  const updateRequest = async (requestId, action) => {
    const statusMap = {
      accept: "Confirmed",
      decline: "Declined",
      complete: "Completed",
    };
    const newStatus = statusMap[action];
    if (!newStatus) return;

    try {
      const reqDoc = doc(db, "jobRequests", requestId);
      await updateDoc(reqDoc, { status: newStatus });

      setJobRequests((currentRequests) =>
        transitionJobRequest(currentRequests, requestId, action),
      );
    } catch (error) {
      console.error("Error updating request from dashboard:", error);
      alert("حصل مشكلة أثناء تحديث الطلب، حاولي تاني.");
    }
  };

  const recentRequests = jobRequests.slice(0, 5);

  return (
    <div className="provider-page">
      <header className="provider-page-header">
        <div>
          <h1>Provider Dashboard</h1>
          <p>Keep track of your requests, work, and earnings.</p>
        </div>
        <Link className="provider-button provider-button--primary" to="/provider/requests">
          View all requests
        </Link>
      </header>

      <section className="provider-kpi-grid" aria-label="Provider overview">
        <article className="provider-kpi-card">
          <div className="provider-kpi-icon provider-kpi-icon--blue" aria-hidden="true">
            <i className="fa-solid fa-inbox" />
          </div>
          <p className="provider-kpi-label">New Requests</p>
          <p className="provider-kpi-value">{newRequests}</p>
        </article>
        <article className="provider-kpi-card">
          <div className="provider-kpi-icon provider-kpi-icon--green" aria-hidden="true">
            <i className="fa-solid fa-circle-check" />
          </div>
          <p className="provider-kpi-label">Completed Jobs</p>
          <p className="provider-kpi-value">{completedJobs}</p>
        </article>
        <article className="provider-kpi-card">
          <div className="provider-kpi-icon provider-kpi-icon--purple" aria-hidden="true">
            <i className="fa-solid fa-wallet" />
          </div>
          <p className="provider-kpi-label">Total Earnings</p>
          <p className="provider-kpi-value provider-kpi-value--compact">
            {formatProviderCurrency(totalEarnings)}
          </p>
          <span className="provider-kpi-note">Mock earnings</span>
        </article>
        <article className="provider-kpi-card">
          <div className="provider-kpi-icon provider-kpi-icon--amber" aria-hidden="true">
            <i className="fa-solid fa-screwdriver-wrench" />
          </div>
          <p className="provider-kpi-label">Specialty</p>
          <p className="provider-kpi-value provider-kpi-value--compact">
            {formatProviderSpecialty(providerProfile.specialty)}
          </p>
        </article>
      </section>

      <section className="provider-card">
        <div className="provider-card-header">
          <div>
            <h2 className="provider-card-title">Recent Job Requests</h2>
            <p className="provider-card-subtitle">
              Accept new work or update a confirmed job when it is complete.
            </p>
          </div>
          <Link className="provider-text-link" to="/provider/requests">
            Manage requests
            <i className="fa-solid fa-arrow-right" aria-hidden="true" />
          </Link>
        </div>

        <div className="provider-table-wrap">
          <table className="provider-table">
            <thead>
              <tr>
                <th scope="col">Request</th>
                <th scope="col">Customer</th>
                <th scope="col">Service</th>
                <th scope="col">Date</th>
                <th scope="col">Price</th>
                <th scope="col">Status</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {recentRequests.map((request) => (
                <tr key={request.id}>
                  <td data-label="Request">
                    <strong>{request.requestCode || request.id.slice(0, 6)}</strong>
                  </td>
                  <td data-label="Customer">{request.customerName}</td>
                  <td data-label="Service">{request.service}</td>
                  <td data-label="Date">
                    {formatProviderDate(request.date, {
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </td>
                  <td data-label="Price">
                    {formatProviderCurrency(request.price)}
                  </td>
                  <td data-label="Status">
                    <span className={getStatusClass(request.status)}>
                      {request.status}
                    </span>
                  </td>
                  <td data-label="Actions">
                    <div className="provider-action-group">
                      {request.status === "Pending" && (
                        <>
                          <button
                            type="button"
                            className="provider-button provider-button--small provider-button--primary"
                            onClick={() => updateRequest(request.id, "accept")}
                          >
                            Accept
                          </button>
                          <button
                            type="button"
                            className="provider-button provider-button--small provider-button--danger"
                            onClick={() => updateRequest(request.id, "decline")}
                          >
                            Decline
                          </button>
                        </>
                      )}
                      {request.status === "Confirmed" && (
                        <button
                          type="button"
                          className="provider-button provider-button--small provider-button--primary"
                          onClick={() => updateRequest(request.id, "complete")}
                        >
                          Complete
                        </button>
                      )}
                      {["Completed", "Declined"].includes(request.status) && (
                        <span className="provider-muted">No action</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {recentRequests.length === 0 && (
                <tr>
                  <td className="provider-empty-cell" colSpan="7">
                    No job requests yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}