"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  function handleReset() {
    document.cookie = "pipeline_demo_mode=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
    document.cookie = "pipeline_demo_user_id=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
    window.location.href = "/login";
  }

  return (
    <html>
      <body style={{ margin: 0, fontFamily: "system-ui, -apple-system, sans-serif", background: "#f8fafc", color: "#0f172a", display: "flex", minHeight: "100vh", alignItems: "center", justifyContent: "center", padding: "24px" }}>
        <div style={{ maxWidth: "460px", background: "#ffffff", borderRadius: "16px", padding: "32px", textAlign: "center", boxShadow: "0 10px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.1)", border: "1px solid #e2e8f0" }}>
          <div style={{ width: "48px", height: "48px", borderRadius: "12px", background: "#fee2e2", color: "#dc2626", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: "24px", marginBottom: "16px" }}>
            ⚠
          </div>
          <h2 style={{ fontSize: "20px", fontWeight: "600", margin: "0 0 8px 0" }}>Unable to load workspace</h2>
          <p style={{ fontSize: "14px", color: "#64748b", margin: "0 0 24px 0", lineHeight: "1.5" }}>
            A client-side error occurred while rendering the page. Click below to reload or reset your browser session.
          </p>
          <div style={{ display: "flex", gap: "10px", justifyContent: "center", flexWrap: "wrap" }}>
            <button onClick={() => reset()} style={{ padding: "9px 18px", borderRadius: "8px", background: "#0f172a", color: "#ffffff", border: "none", fontWeight: "500", fontSize: "14px", cursor: "pointer" }}>
              Try again
            </button>
            <button onClick={handleReset} style={{ padding: "9px 18px", borderRadius: "8px", background: "#f1f5f9", color: "#334155", border: "1px solid #cbd5e1", fontWeight: "500", fontSize: "14px", cursor: "pointer" }}>
              Reset Session
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
