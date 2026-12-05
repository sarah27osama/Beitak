import { Fragment, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { doc, updateDoc } from "firebase/firestore";
import { db } from "../../firebase";
import {
  formatProviderCurrency,
  formatProviderDate,
  transitionJobRequest,
} from "./providerMockData";

const STATUS_FILTERS = [
  "All",
  "Pending",
  "Confirmed",
  "Completed",
  "Declined",
];

function getStatusClass(status) {
  return `provider-status provider-status--${status.toLowerCase()}`;
}

export default function JobRequests() {
  const { jobRequests, setJobRequests } = useOutletContext();
  const [activeFilter, setActiveFilter] = useState("All");
  const [expandedRequestId, setExpandedRequestId] = useState(null);

  const filteredRequests =
    activeFilter === "All"
      ? jobRequests
      : jobRequests.filter((request) => request.status === activeFilter);

  const updateRequest = async (requestId, action) => {
    const newStatus = action === "accept" ? "Confirmed" : "Declined";
    try {
      const reqDoc = doc(db, "jobRequests", requestId);
      await updateDoc(reqDoc, { status: newStatus });

      setJobRequests((currentRequests) =>
        transitionJobRequest(currentRequests, requestId, action),
      );
    } catch (error) {
      console.error("Error updating job request:", error);
      alert("حصل مشكلة أثناء تحديث الطلب، حاولي تاني.");
    }
  };

  const toggleRequestDetails = (requestId) => {
    setExpandedRequestId((currentId) =>
      currentId === requestId ? null : requestId,
    );
  };

  return (
    <div className="provider-page">
      <header className="provider-page-header">
        <div>
          <h1>Job Requests</h1>
          <p>Review customer requests and manage your upcoming work.</p>
        </div>
      </header>

      <section className="provider-card">
        <div className="provider-card-header provider-card-header--stack-mobile">
          <div>
            <h2 className="provider-card-title">Customer Requests</h2>
            <p className="provider-card-subtitle">
              {filteredRequests.length}{" "}
              {filteredRequests.length === 1 ? "request" : "requests"}
            </p>
          </div>
          <div className="provider-filter-list" aria-label="Filter requests by status">
            {STATUS_FILTERS.map((filter) => (
              <button
                type="button"
                key={filter}
                className={`provider-filter${activeFilter === filter ? " active" : ""}`}
                aria-pressed={activeFilter === filter}
                onClick={() => setActiveFilter(filter)}
              >
                {filter}
              </button>
            ))}
          </div>
        </div>

        <div className="provider-table-wrap">
          <table className="provider-table provider-requests-table">
            <thead>
              <tr>
                <th scope="col">Customer</th>
                <th scope="col">Requested Service</th>
                <th scope="col">Date & Time</th>
                <th scope="col">Location</th>
                <th scope="col">Price</th>
                <th scope="col">Status</th>
                <th scope="col">Details</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredRequests.map((request) => {
                const isExpanded = expandedRequestId === request.id;

                return (
                  <Fragment key={request.id}>
                    <tr>
                      <td data-label="Customer">
                        <strong>{request.customerName}</strong>
                      </td>
                      <td data-label="Requested Service">{request.service}</td>
                      <td data-label="Date & Time">
                        {formatProviderDate(request.date, {
                          hour: "numeric",
                          minute: "2-digit",
                        })}
                      </td>
                      <td data-label="Location">{request.location}</td>
                      <td data-label="Price">
                        {formatProviderCurrency(request.price)}
                      </td>
                      <td data-label="Status">
                        <span className={getStatusClass(request.status)}>
                          {request.status}
                        </span>
                      </td>
                      <td data-label="Details">
                        <button
                          type="button"
                          className="provider-button provider-button--small provider-button--secondary"
                          aria-expanded={isExpanded}
                          aria-controls={`request-details-${request.id}`}
                          onClick={() => toggleRequestDetails(request.id)}
                        >
                          {isExpanded ? "Hide" : "View"}
                        </button>
                      </td>
                      <td data-label="Actions">
                        <div className="provider-action-group">
                          {request.status === "Pending" ? (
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
                          ) : (
                            <span className="provider-muted">No action</span>
                          )}
                        </div>
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr
                        className="provider-details-row"
                        key={`${request.id}-details`}
                      >
                        <td colSpan="8">
                          <div
                            className="provider-request-details"
                            id={`request-details-${request.id}`}
                          >
                            <div>
                              <span className="provider-detail-label">
                                Customer phone
                              </span>
                              <a href={`tel:${request.customerPhone}`}>
                                {request.customerPhone}
                              </a>
                            </div>
                            <div>
                              <span className="provider-detail-label">
                                Problem description
                              </span>
                              <p>{request.notes}</p>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
              {filteredRequests.length === 0 && (
                <tr>
                  <td className="provider-empty-cell" colSpan="8">
                    No requests match this status.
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