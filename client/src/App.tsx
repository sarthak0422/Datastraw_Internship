
import { useEffect, useState } from "react";
import api from "./services/api";

function App() {
  const [apiStatus, setApiStatus] = useState("Checking...");
  const [databaseStatus, setDatabaseStatus] = useState("Checking...");

  useEffect(() => {
    const checkBackend = async () => {
      try {
        const response = await api.get("/health");

        setApiStatus(
          response.data.success ? "Connected" : "Unavailable"
        );

        setDatabaseStatus("Connection established by backend");
      } catch (error) {
        console.error("Backend connection error:", error);

        setApiStatus("Disconnected");
        setDatabaseStatus("Unable to verify");
      }
    };

    checkBackend();
  }, []);

  return (
    <div className="min-h-screen p-8">
      <header className="mb-10">
        <p className="text-sm font-semibold text-blue-600">
          DATASTRAW TECHNOLOGIES ASSESSMENT
        </p>

        <h1 className="mt-2 text-3xl font-bold">
          RosterFlow
        </h1>

        <p className="mt-2 text-gray-500">
          Smart Roster Management System
        </p>
      </header>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="rounded-xl border bg-white p-6 shadow-sm">
          <h2 className="font-semibold">Backend API</h2>

          <p className="mt-3 text-lg font-medium">
            {apiStatus}
          </p>
        </div>

        <div className="rounded-xl border bg-white p-6 shadow-sm">
          <h2 className="font-semibold">Database</h2>

          <p className="mt-3 text-lg font-medium">
            {databaseStatus}
          </p>
        </div>
      </div>

      <div className="mt-8 rounded-xl bg-blue-50 p-6">
        <h2 className="font-semibold text-blue-900">
          Project initialization
        </h2>

        <p className="mt-2 text-sm text-blue-800">
          RosterFlow development environment is being configured.
          Employee management, scheduling and conflict detection
          will be implemented in the upcoming phases.
        </p>
      </div>
    </div>
  );
}

export default App;
