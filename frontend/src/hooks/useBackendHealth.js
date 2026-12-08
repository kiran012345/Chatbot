import { useCallback, useEffect, useState } from "react";
import { fetchHealthStatus } from "../services/api";

/**
 * Custom hook that polls or refreshes the backend /health endpoint.
 */
export function useBackendHealth() {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const checkHealth = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchHealthStatus();
      setHealth(data);
    } catch (err) {
      setHealth(null);
      setError(
        err?.response?.data?.detail ||
          err?.message ||
          "Unable to reach the backend server."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkHealth();
  }, [checkHealth]);

  return { health, loading, error, refresh: checkHealth };
}
