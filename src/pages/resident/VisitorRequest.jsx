
import { useState, useEffect } from 'react';
import axios from 'axios';
import './VisitorRequest.css';
import {
  FaCheck,
  FaTimes,
  FaShieldAlt,
  FaTrash
} from 'react-icons/fa';

const API_URL = 'http://localhost:5000/api';

function VisitorRequest({ residentId }) {

  const [errorMsg, setErrorMsg] = useState('');
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  // Attach the logged-in resident's JWT
  const getAuthConfig = () => ({
    headers: {
      Authorization: `Bearer ${sessionStorage.getItem('token')}`
    }
  });

  // Fetch requests belonging to this resident
  const fetchRequests = async () => {
    if (!residentId) {
      setErrorMsg('Resident information is missing. Please log in again.');
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setErrorMsg('');

      const response = await axios.get(
        `${API_URL}/visitor_requests/resident/${residentId}`,
        getAuthConfig()
      );

      setRequests(
        Array.isArray(response.data) ? response.data : []
      );

    } catch (error) {
      console.error('Error fetching visitor requests:', error);

      setErrorMsg(
        error.response?.data?.message ||
        error.response?.data?.error ||
        `Failed to load visitor requests. Status: ${error.response?.status || 'No response'}`
      );

    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, [residentId]);

  // Resident approves or denies a visitor request
  const handleStatusUpdate = async (id, status) => {
    try {
      setErrorMsg('');

      await axios.patch(
        `${API_URL}/visitor_requests/${id}/status`,
        { status },
        getAuthConfig()
      );

      await fetchRequests();

    } catch (error) {
      console.error(
        `Error updating request status to ${status}:`,
        error
      );

      setErrorMsg(
        error.response?.data?.error ||
        `Failed to ${status.toLowerCase()} request.`
      );
    }
  };

  // Resident can delete a request only after denying it
  const handleDeleteRequest = async (request) => {

    if (request.status !== 'Denied') {
      setErrorMsg('Only denied visitor requests can be deleted.');
      return;
    }

    const confirmed = window.confirm(
      `Delete the denied request for ${request.visName}?`
    );

    if (!confirmed) return;

    try {
      setErrorMsg('');

      await axios.delete(
        `${API_URL}/visitor_requests/${request.id}`,
        getAuthConfig()
      );

      await fetchRequests();

    } catch (error) {
      console.error('Error deleting visitor request:', error);

      setErrorMsg(
        error.response?.data?.error ||
        'Failed to delete visitor request.'
      );
    }
  };

  return (
    <div className="requests-container">

      {errorMsg && (
        <div className="error-message">
          {errorMsg}
        </div>
      )}

      <div className="table-card">

        {loading ? (

          <div className="loading-state">
            Loading Gate Requests...
          </div>

        ) : requests.length === 0 ? (

          <div className="empty-state">
            No Visitor Requests
          </div>

        ) : (

          <table className="visitors-table">

            <thead>
              <tr>
                <th>Visitor Name</th>
                <th>Category</th>
                <th>Gate</th>
                <th>Guard ID</th>
                <th>Requested At</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>

              {requests.map((req) => (

                <tr key={req.id}>

                  <td>
                    <strong>{req.visName}</strong>
                  </td>

                  <td>
                    <span className="category-tag">
                      {req.type || 'Guest'}
                    </span>
                  </td>

                  <td>
                    {req.entryGate || 'Main Gate'}
                  </td>

                  <td>
                    <FaShieldAlt /> Guard #{req.guardId || 1}
                  </td>

                  <td>
                    {req.createdAt
                      ? new Date(req.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit'
                        })
                      : '--:--'}
                  </td>

                  <td>
                    <span
                      className={`status-badge ${(req.status || 'Pending').toLowerCase()}`}
                    >
                      {req.status || 'Pending'}
                    </span>
                  </td>

                  <td>

                    {req.status === 'Pending' ? (

                      <div className="action-buttons">

                        <button
                          className="action-btn checkin-btn"
                          onClick={() =>
                            handleStatusUpdate(req.id, 'Approved')
                          }
                        >
                          <FaCheck /> Approve
                        </button>

                        <button
                          className="action-btn checkout-btn"
                          onClick={() =>
                            handleStatusUpdate(req.id, 'Denied')
                          }
                        >
                          <FaTimes /> Deny
                        </button>

                      </div>

                    ) : req.status === 'Denied' ? (

                      <button
                        className="action-btn checkout-btn"
                        onClick={() => handleDeleteRequest(req)}
                        title="Delete denied request"
                      >
                        <FaTrash /> Delete
                      </button>

                    ) : (

                      <span className="completed-lbl">
                        Responded
                      </span>

                    )}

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

export default VisitorRequest;
