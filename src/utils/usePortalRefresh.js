import { useEffect } from "react";

/**
 * Runs `loadFn` on mount and whenever the user clicks the instant Update button.
 */
export function usePortalRefresh(loadFn) {
  useEffect(() => {
    loadFn();
    const handleRefresh = () => {
      loadFn();
    };
    window.addEventListener("dsa-portal-refresh", handleRefresh);
    return () => window.removeEventListener("dsa-portal-refresh", handleRefresh);
  }, [loadFn]);
}
