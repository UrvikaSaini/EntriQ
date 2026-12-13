
import { useEffect, useState } from "react";
import { adminAccountAPI } from "../services/adminApi";

function ManageAccounts() {
  const [accountType, setAccountType] = useState("resident");
  const [residents, setResidents] = useState([]);
  const [guards, setGuards] = useState([]);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    unit: "",
    guardCode: "",
    password: "",
  });

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadAccounts = async () => {
    try {
      setLoading(true);
      const response = await adminAccountAPI.getAccounts();

      setResidents(response.data.residents || []);
      setGuards(response.data.guards || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load accounts."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAccounts();
  }, []);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    try {
      setSubmitting(true);

      if (accountType === "resident") {
        await adminAccountAPI.createResident({
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          unit: formData.unit,
          password: formData.password,
        });

        setMessage("Resident account created successfully.");
      } else {
        await adminAccountAPI.createGuard({
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          guardCode: formData.guardCode,
          password: formData.password,
        });

        setMessage("Guard account created successfully.");
      }

      setFormData({
        name: "",
        email: "",
        phone: "",
        unit: "",
        guardCode: "",
        password: "",
      });

      await loadAccounts();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to create account."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="manage-accounts">
      <div className="accounts-heading">
        <h2>Manage Accounts</h2>
        <p>Create and view resident and guard accounts.</p>
      </div>

      <div className="account-form-card">
        <h3>Create New Account</h3>

        <div className="account-tabs">
          <button
            type="button"
            className={accountType === "resident" ? "active" : ""}
            onClick={() => {
              setAccountType("resident");
              setMessage("");
              setError("");
            }}
          >
            Resident
          </button>

          <button
            type="button"
            className={accountType === "guard" ? "active" : ""}
            onClick={() => {
              setAccountType("guard");
              setMessage("");
              setError("");
            }}
          >
            Guard
          </button>
        </div>

        <form onSubmit={handleSubmit} className="account-form">
          <div className="account-form-grid">
            <div>
              <label>Full Name</label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
              />
            </div>

            <div>
              <label>Email</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                required
              />
            </div>

            <div>
              <label>Phone Number</label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                required
              />
            </div>

            {accountType === "resident" ? (
              <div>
                <label>Flat / Unit Number</label>
                <input
                  type="text"
                  name="unit"
                  value={formData.unit}
                  onChange={handleChange}
                  required
                />
              </div>
            ) : (
              <div>
                <label>Guard ID</label>
                <input
                  type="text"
                  name="guardCode"
                  value={formData.guardCode}
                  onChange={handleChange}
                  required
                />
              </div>
            )}

            <div>
              <label>Temporary Password</label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                minLength="8"
                autoComplete="new-password"
                required
              />
            </div>
          </div>

          {message && <p className="account-success">{message}</p>}
          {error && <p className="account-error">{error}</p>}

          <button type="submit" disabled={submitting}>
            {submitting ? "Creating..." : `Create ${accountType} Account`}
          </button>
        </form>
      </div>

      <div className="account-list-card">
        <h3>Resident Accounts ({residents.length})</h3>

        {loading ? (
          <p>Loading accounts...</p>
        ) : residents.length === 0 ? (
          <p>No resident accounts found.</p>
        ) : (
          <div className="account-table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Flat</th>
                </tr>
              </thead>
              <tbody>
                {residents.map((resident) => (
                  <tr key={resident.id}>
                    <td>{resident.name}</td>
                    <td>{resident.email}</td>
                    <td>{resident.phone}</td>
                    <td>{resident.unit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="account-list-card">
        <h3>Guard Accounts ({guards.length})</h3>

        {loading ? (
          <p>Loading accounts...</p>
        ) : guards.length === 0 ? (
          <p>No guard accounts found.</p>
        ) : (
          <div className="account-table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Guard ID</th>
                </tr>
              </thead>
              <tbody>
                {guards.map((guard) => (
                  <tr key={guard.id}>
                    <td>{guard.name}</td>
                    <td>{guard.email}</td>
                    <td>{guard.phone}</td>
                    <td>{guard.guardCode}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default ManageAccounts;
