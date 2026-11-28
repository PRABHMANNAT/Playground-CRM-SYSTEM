import { useCompany } from "./CompanyContext";

export function WorkspaceStatus() {
  const { preview, error, loading, refresh } = useCompany();
  if (!preview && !error && !loading) return null;
  return <div className="hq-status" role="status">
    {preview ? "Preview · Changes stay in this browser."
      : loading ? "Loading shared company data…" : <span role="alert">Company data unavailable: {error} <button onClick={refresh}>Retry</button></span>}
  </div>;
}
