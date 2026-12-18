import { useState } from "react";

const REGIONS = [
  { code: "IN", label: "India" },
  { code: "US", label: "United States" },
  { code: "GB", label: "United Kingdom" },
  { code: "CA", label: "Canada" },
  { code: "AU", label: "Australia" },
];

function WatchProviders({ providersData }) {
  const [region, setRegion] = useState("IN");
  const results = providersData?.results || {};
  const regionData = results[region] || results.US || null;

  const streamList = regionData?.flatrate || [];
  const rentList = regionData?.rent || [];
  const buyList = regionData?.buy || [];

  const hasAny = streamList.length > 0 || rentList.length > 0 || buyList.length > 0;

  return (
    <div className="providers-section">
      <div className="providers-header">
        <h3 className="details-section-title" style={{ marginBottom: 0 }}>
          Where to Watch
        </h3>
        <select
          aria-label="Streaming region"
          className="providers-region-select"
          value={region}
          onChange={(e) => setRegion(e.target.value)}
        >
          {REGIONS.map((r) => (
            <option key={r.code} value={r.code}>
              {r.label}
            </option>
          ))}
        </select>
      </div>

      {!hasAny ? (
        <p className="providers-empty">
          No streaming or rental availability reported in this region.
        </p>
      ) : (
        <div className="providers-groups">
          {streamList.length > 0 && (
            <div className="providers-group">
              <span className="providers-label">Stream</span>
              <div className="providers-logos">
                {streamList.map((p) => (
                  <div key={p.provider_id} className="provider-chip" title={p.provider_name}>
                    <img
                      src={`https://image.tmdb.org/t/p/w92${p.logo_path}`}
                      alt={p.provider_name}
                    />
                    <span>{p.provider_name}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {rentList.length > 0 && (
            <div className="providers-group">
              <span className="providers-label">Rent</span>
              <div className="providers-logos">
                {rentList.slice(0, 6).map((p) => (
                  <div key={p.provider_id} className="provider-chip" title={p.provider_name}>
                    <img
                      src={`https://image.tmdb.org/t/p/w92${p.logo_path}`}
                      alt={p.provider_name}
                    />
                    <span>{p.provider_name}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {buyList.length > 0 && streamList.length === 0 && (
            <div className="providers-group">
              <span className="providers-label">Buy</span>
              <div className="providers-logos">
                {buyList.slice(0, 6).map((p) => (
                  <div key={p.provider_id} className="provider-chip" title={p.provider_name}>
                    <img
                      src={`https://image.tmdb.org/t/p/w92${p.logo_path}`}
                      alt={p.provider_name}
                    />
                    <span>{p.provider_name}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default WatchProviders;
