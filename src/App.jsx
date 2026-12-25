import { useEffect, useState } from "react";
import axios from "axios";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import "./App.css";



const API_URL = import.meta.env.VITE_API_URL;

function App() {
  const [stats, setStats] = useState({
    totalRequests: 0,
    allowedRequests: 0,
    blockedRequests: 0,
  });

  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [testResult, setTestResult] = useState(null);
  const [retryCountdown, setRetryCountdown] = useState(0);
  const [analytics, setAnalytics] = useState([]);

  

  useEffect(() => {
    const controller = new AbortController();
    let timeoutId;

    const poll = async () => {
      try {
        const [stats, logs, analytics] = await Promise.all([
          axios.get(`${API_URL}/api/stats`, { signal: controller.signal }),
          axios.get(`${API_URL}/api/logs`, { signal: controller.signal }),
          axios.get(`${API_URL}/api/analytics`, { signal: controller.signal }),
        ]);

        if (!controller.signal.aborted) {
          setStats(stats.data.stats);
          setLogs(logs.data.logs);
          setAnalytics(analytics.data.analytics);
          setError("");
        }
      } catch (err) {
        if (!axios.isCancel(err)) {
          setError("Failed to connect to API Guard backend.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
          timeoutId = setTimeout(poll, 3000);
        }
      }
    };

    poll();
    return () => {
      controller.abort();
      clearTimeout(timeoutId);
    };
  }, []);

  useEffect(() => {
    if (retryCountdown <= 0) {
      return;
    }

    const timer = setTimeout(() => {
      setRetryCountdown((previous) =>
        Math.max(previous - 1, 0)
      );
    }, 1000);

    return () => {
      clearTimeout(timer);
    };
  }, [retryCountdown]);

  

  const testLoginAPI = async () => {
    try {
      const response = await axios.post(
        `${API_URL}/api/login`,
        {
          email: "test@apiguard.com",
          password: "123456",
        }
      );

      setRetryCountdown(0);

      setTestResult({
        type: "success",
        api: "POST /api/login",
        status: response.status,
        message: response.data.message,
        retryAfter: null,
      });
    } catch (error) {
      if (error.response) {
        const retryAfter =
          Number(error.response.data.retryAfter) || 0;

        setRetryCountdown(retryAfter);

        setTestResult({
          type: "blocked",
          api: "POST /api/login",
          status: error.response.status,
          message: error.response.data.message,
          retryAfter,
        });
      } else {
        setRetryCountdown(0);

        setTestResult({
          type: "error",
          api: "POST /api/login",
          status: "ERROR",
          message: "Unable to connect to backend.",
          retryAfter: null,
        });
      }
    }
  };



  const testVisitAPI = async () => {
    try {
      const response = await axios.get(
        `${API_URL}/api/visit`
      );

      setRetryCountdown(0);

      setTestResult({
        type: "success",
        api: "GET /api/visit",
        status: response.status,
        message:
          response.data.message ||
          "Request allowed successfully.",
        retryAfter: null,
      });
    } catch (error) {
      if (error.response) {
        const retryAfter =
          Number(error.response.data.retryAfter) || 0;

        setRetryCountdown(retryAfter);

        setTestResult({
          type: "blocked",
          api: "GET /api/visit",
          status: error.response.status,
          message: error.response.data.message,
          retryAfter,
        });
      } else {
        setRetryCountdown(0);

        setTestResult({
          type: "error",
          api: "GET /api/visit",
          status: "ERROR",
          message: "Unable to connect to backend.",
          retryAfter: null,
        });
      }
    }
  };


  if (loading) {
    return (
      <div className="dashboard">
        <h2>Loading API Guard...</h2>
      </div>
    );
  }

 
  if (error) {
    return (
      <div className="dashboard">
        <h2>{error}</h2>
      </div>
    );
  }

 

  return (
    <main className="dashboard">

      

      <header className="dashboard-header">
        <div>
          <h1>🛡️ API Guard</h1>

          <p>
            Real-time API rate limiting and monitoring dashboard
          </p>
        </div>

        <div className="status">
          ● System Active
        </div>
      </header>

      

      <section className="stats-grid">

        <div className="stat-card total">
          <h3>Total Requests</h3>
          <h2>{stats.totalRequests}</h2>
        </div>

        <div className="stat-card allowed">
          <h3>Allowed Requests</h3>
          <h2>{stats.allowedRequests}</h2>
        </div>

        <div className="stat-card blocked">
          <h3>Blocked Requests</h3>
          <h2>{stats.blockedRequests}</h2>
        </div>

      </section>


      <section className="playground-section">

        <div className="playground-header">
          <div>
            <h2>API Testing Playground</h2>

            <p>
              Send requests and test the rate limiter in real time.
            </p>
          </div>
        </div>

        <div className="playground-buttons">

          <button
            className="test-btn login-btn"
            onClick={testLoginAPI}
          >
            Test Login API
          </button>

          <button
            className="test-btn visit-btn"
            onClick={testVisitAPI}
          >
            Test Visit API
          </button>

        </div>

      

        {testResult && (
          <div className={`test-result ${testResult.type}`}>

            <div className="result-header">

              <strong>
                {testResult.type === "success"
                  ? "✓ Request Allowed"
                  : testResult.type === "blocked"
                  ? "✕ Request Blocked"
                  : "✕ Request Failed"}
              </strong>

              <span>
                Status {testResult.status}
              </span>

            </div>

            <p className="result-api">
              {testResult.api}
            </p>

            <p>
              {testResult.message}
            </p>

            {testResult.retryAfter != null && (
              <p className="retry-text">

                {retryCountdown > 0
                  ? `Retry available in ${retryCountdown} seconds`
                  : "✓ You can try the request again now"}

              </p>
            )}

          </div>
        )}

      </section>

      {/* Recent Requests */}

      <section className="logs-section">

        <div className="logs-header">
          <h2>Recent API Requests</h2>
        </div>

        <div className="table-container">

          {logs.length === 0 ? (

            <p style={{ padding: "20px" }}>
              No request logs available.
            </p>

          ) : (

            <table>

              <thead>
                <tr>
                  <th>Method</th>
                  <th>Endpoint</th>
                  <th>IP Address</th>
                  <th>Status</th>
                  <th>Result</th>
                  <th>Time</th>
                </tr>
              </thead>

              <tbody>

                {logs.map((log, index) => (

                  <tr key={`${log.timestamp}-${index}`}>

                    <td>
                      <span className="method">
                        {log.method}
                      </span>
                    </td>

                    <td>{log.path}</td>

                    <td>{log.ip}</td>

                    <td>{log.status}</td>

                    <td>
                      <span
                        className={`badge ${
                          log.result === "ALLOWED"
                            ? "allowed"
                            : "blocked"
                        }`}
                      >
                        {log.result}
                      </span>
                    </td>

                    <td>
                      {new Date(
                        log.timestamp
                      ).toLocaleString()}
                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

          )}

        </div>

      </section>

    </main>
  );
}

export default App;