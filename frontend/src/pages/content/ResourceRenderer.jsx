import { useState } from "react";

const RESOURCE_ICONS = {
  video: "▶",
  pdf: "📄",
  document: "📄",
  text: "📝",
  code: "💻",
  external_link: "🔗",
  project_file: "📦",
  design_file: "🎨",
  checklist: "☑",
  assignment: "📋",
  question: "❓",
};

function toEmbedUrl(url, provider, { autoplay = false } = {}) {
  if (!url) return null;

  const autoplayParam = autoplay ? "?autoplay=1" : "";

  if (provider === "youtube" || /youtube\.com|youtu\.be/.test(url)) {
    const short = url.match(/youtu\.be\/([^?&]+)/);
    if (short)
      return `https://www.youtube.com/embed/${short[1]}${autoplayParam}`;
    const watch = url.match(/[?&]v=([^&]+)/);
    if (watch)
      return `https://www.youtube.com/embed/${watch[1]}${autoplayParam}`;
    if (/youtube\.com\/embed\//.test(url)) {
      return autoplay
        ? `${url}${url.includes("?") ? "&" : "?"}autoplay=1`
        : url;
    }
    return null;
  }

  if (provider === "vimeo" || /vimeo\.com/.test(url)) {
    const match = url.match(/vimeo\.com\/(\d+)/);
    if (match)
      return `https://player.vimeo.com/video/${match[1]}${autoplayParam}`;
    return null;
  }

  return null;
}

function fileHref(resource) {
  if (resource.signed_url) return resource.signed_url;
  if (resource.file_id) return `/api/files/${resource.file_id}`;
  return null;
}

function fileDownloadHref(resource) {
  // Same URL — browser decides download vs inline based on Content-Disposition.
  // We add ?download=1 to hint, but the backend's `Content-Disposition: inline`
  // will keep it inline. To force download, the <a download> attribute + cross-origin
  // caveat applies — better approach: use the same signed URL and let the browser
  // open it. If the user wants to save, they use the browser's Save button.
  return fileHref(resource);
}

export default function ResourceRenderer({ resource }) {
  const [videoExpanded, setVideoExpanded] = useState(false);
  const icon = RESOURCE_ICONS[resource.resource_type] ?? "📎";

  // ---- VIDEO ----
  if (resource.resource_type === "video") {
    const embedUrl = toEmbedUrl(resource.external_url, resource.provider, {
      autoplay: videoExpanded,
    });

    if (embedUrl) {
      if (!videoExpanded) {
        return (
          <button
            type="button"
            onClick={() => setVideoExpanded(true)}
            style={{
              width: "100%",
              background: "var(--color-surface)",
              border: "1px solid var(--color-border)",
              borderRadius: "var(--radius-md)",
              padding: 16,
              display: "flex",
              alignItems: "center",
              gap: 16,
              cursor: "pointer",
              textAlign: "left",
              fontFamily: "inherit",
            }}
          >
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: "50%",
                background: "var(--color-primary)",
                color: "white",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 20,
                flexShrink: 0,
              }}
            >
              ▶
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  fontWeight: 600,
                  fontSize: 14,
                  color: "var(--color-text)",
                  marginBottom: 2,
                }}
              >
                {resource.title}
              </div>
              <div style={{ fontSize: 12, color: "var(--color-text-muted)" }}>
                Video
                {resource.duration_seconds
                  ? ` · ${Math.round(resource.duration_seconds / 60)} min`
                  : ""}
                {" · "}Click to watch
              </div>
            </div>
            <div
              style={{
                fontSize: 20,
                color: "var(--color-text-muted)",
                flexShrink: 0,
              }}
            >
              →
            </div>
          </button>
        );
      }

      return (
        <div
          style={{
            background: "var(--color-surface)",
            border: "1px solid var(--color-border)",
            borderRadius: "var(--radius-md)",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              padding: 12,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 8,
              flexWrap: "wrap",
            }}
          >
            <div style={{ fontWeight: 600, fontSize: 14 }}>
              {resource.title}
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                type="button"
                onClick={() => setVideoExpanded(false)}
                style={{
                  fontSize: 12,
                  padding: "4px 10px",
                  border: "1px solid var(--color-border-strong)",
                  background: "var(--color-surface)",
                  borderRadius: 4,
                  cursor: "pointer",
                  fontFamily: "inherit",
                }}
              >
                Collapse
              </button>
              <a
                href={resource.external_url}
                target="_blank"
                rel="noopener noreferrer"
                style={{ fontSize: 12, color: "var(--color-primary)" }}
              >
                Open in YouTube ↗
              </a>
            </div>
          </div>
          <div
            style={{ position: "relative", paddingBottom: "56.25%", height: 0 }}
          >
            <iframe
              src={embedUrl}
              title={resource.title}
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                height: "100%",
                border: "none",
              }}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        </div>
      );
    }

    // Uploaded video — collapsed by default
    const href = fileHref(resource);
    if (href) {
      if (!videoExpanded) {
        return (
          <button
            type="button"
            onClick={() => setVideoExpanded(true)}
            style={{
              width: "100%",
              background: "var(--color-surface)",
              border: "1px solid var(--color-border)",
              borderRadius: "var(--radius-md)",
              padding: 16,
              display: "flex",
              alignItems: "center",
              gap: 16,
              cursor: "pointer",
              textAlign: "left",
              fontFamily: "inherit",
            }}
          >
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: "50%",
                background: "var(--color-primary)",
                color: "white",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 20,
                flexShrink: 0,
              }}
            >
              ▶
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  fontWeight: 600,
                  fontSize: 14,
                  color: "var(--color-text)",
                  marginBottom: 2,
                }}
              >
                {resource.title}
              </div>
              <div style={{ fontSize: 12, color: "var(--color-text-muted)" }}>
                Video · Click to watch
              </div>
            </div>
            <div
              style={{
                fontSize: 20,
                color: "var(--color-text-muted)",
                flexShrink: 0,
              }}
            >
              →
            </div>
          </button>
        );
      }

      return (
        <div
          style={{
            background: "var(--color-surface)",
            border: "1px solid var(--color-border)",
            borderRadius: "var(--radius-md)",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              padding: 12,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 8,
            }}
          >
            <div style={{ fontWeight: 600, fontSize: 14 }}>
              {resource.title}
            </div>
            <button
              type="button"
              onClick={() => setVideoExpanded(false)}
              style={{
                fontSize: 12,
                padding: "4px 10px",
                border: "1px solid var(--color-border-strong)",
                background: "var(--color-surface)",
                borderRadius: 4,
                cursor: "pointer",
                fontFamily: "inherit",
              }}
            >
              Collapse
            </button>
          </div>
          <video
            controls
            autoPlay
            style={{ width: "100%", display: "block", maxHeight: 480 }}
          >
            <source src={href} type={resource.mime_type ?? "video/mp4"} />
            Your browser doesn't support embedded videos.
          </video>
        </div>
      );
    }

    return (
      <a
        href={resource.external_url ?? "#"}
        target="_blank"
        rel="noopener noreferrer"
        className="lv-resource"
      >
        <span className="lv-resource-icon">{icon}</span>
        <div className="lv-resource-body">
          <div className="lv-resource-title">{resource.title}</div>
          <div className="lv-resource-meta">Video · click to open</div>
        </div>
      </a>
    );
  }

  // ---- PDF ---- CHANGED: no inline preview, just Open + Download buttons
  if (resource.resource_type === "pdf") {
    const href = fileHref(resource);

    if (!href) {
      // No file — maybe an external PDF URL
      return (
        <a
          href={resource.external_url ?? "#"}
          target="_blank"
          rel="noopener noreferrer"
          className="lv-resource"
          style={{ padding: 16 }}
        >
          <span
            className="lv-resource-icon"
            style={{ width: 40, height: 40, fontSize: 18 }}
          >
            📄
          </span>
          <div className="lv-resource-body">
            <div className="lv-resource-title">{resource.title}</div>
            <div className="lv-resource-meta">PDF · click to open</div>
          </div>
        </a>
      );
    }

    return (
      <div
        style={{
          background: "var(--color-surface)",
          border: "1px solid var(--color-border)",
          borderRadius: "var(--radius-md)",
          padding: 16,
          display: "flex",
          alignItems: "center",
          gap: 16,
          flexWrap: "wrap",
        }}
      >
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: "var(--radius-sm)",
            background: "var(--color-primary-soft)",
            color: "var(--color-primary)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 22,
            flexShrink: 0,
          }}
        >
          📄
        </div>

        <div style={{ flex: 1, minWidth: 180 }}>
          <div
            style={{
              fontWeight: 600,
              fontSize: 14,
              color: "var(--color-text)",
              marginBottom: 2,
            }}
          >
            {resource.title}
          </div>
          <div style={{ fontSize: 12, color: "var(--color-text-muted)" }}>
            PDF
            {resource.file_size
              ? ` · ${Math.round(resource.file_size / 1024)} KB`
              : ""}
            {resource.is_required && " · required"}
          </div>
        </div>

        <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "8px 14px",
              background: "var(--color-primary)",
              color: "white",
              borderRadius: "var(--radius-sm)",
              fontSize: 13,
              fontWeight: 500,
              textDecoration: "none",
            }}
          >
            Open ↗
          </a>
          <a
            href={href}
            download={resource.file_name || resource.title || "document.pdf"}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "8px 14px",
              background: "var(--color-surface)",
              color: "var(--color-text)",
              border: "1px solid var(--color-border-strong)",
              borderRadius: "var(--radius-sm)",
              fontSize: 13,
              fontWeight: 500,
              textDecoration: "none",
            }}
          >
            ↓ Download
          </a>
        </div>
      </div>
    );
  }

  // ---- IMAGE ---- (unchanged)
  if (resource.resource_type === "design_file") {
    const href = fileHref(resource);
    if (href) {
      return (
        <div
          style={{
            background: "var(--color-surface)",
            border: "1px solid var(--color-border)",
            borderRadius: "var(--radius-md)",
            overflow: "hidden",
          }}
        >
          <div style={{ padding: 12, fontWeight: 600, fontSize: 14 }}>
            {resource.title}
          </div>
          <img
            src={href}
            alt={resource.title}
            style={{ maxWidth: "100%", height: "auto", display: "block" }}
          />
        </div>
      );
    }
  }

  // ---- TEXT / NOTE ---- (unchanged)
  if (resource.resource_type === "text" && resource.content_text) {
    return (
      <div
        style={{
          background: "var(--color-surface)",
          border: "1px solid var(--color-border)",
          borderRadius: "var(--radius-md)",
          padding: 16,
        }}
      >
        <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 8 }}>
          {resource.title}
        </div>
        <div
          style={{
            whiteSpace: "pre-wrap",
            fontSize: 14,
            lineHeight: 1.7,
            color: "var(--color-text)",
          }}
        >
          {resource.content_text}
        </div>
      </div>
    );
  }

  // ---- CODE / EXTERNAL LINK ---- (unchanged)
  if (
    resource.resource_type === "code" ||
    resource.resource_type === "external_link"
  ) {
    const isGithub = /github\.com|gitlab\.com|bitbucket\.org/.test(
      resource.external_url ?? "",
    );
    const platform = isGithub ? "GitHub" : "External";
    return (
      <a
        href={resource.external_url ?? "#"}
        target="_blank"
        rel="noopener noreferrer"
        className="lv-resource"
        style={{ padding: 16 }}
      >
        <span
          className="lv-resource-icon"
          style={{ width: 40, height: 40, fontSize: 18 }}
        >
          {isGithub ? "🐙" : "🔗"}
        </span>
        <div className="lv-resource-body">
          <div className="lv-resource-title">{resource.title}</div>
          <div className="lv-resource-meta">
            {platform} ·{" "}
            {resource.external_url?.replace(/^https?:\/\//, "").slice(0, 60)}
          </div>
        </div>
      </a>
    );
  }

  // ---- FALLBACK ---- (unchanged)
  const fallbackHref = resource.external_url ?? fileHref(resource) ?? "#";
  return (
    <a
      href={fallbackHref}
      target="_blank"
      rel="noopener noreferrer"
      className="lv-resource"
    >
      <span className="lv-resource-icon">{icon}</span>
      <div className="lv-resource-body">
        <div className="lv-resource-title">
          {resource.title}
          {resource.is_required && (
            <span className="lv-resource-required">required</span>
          )}
        </div>
        <div className="lv-resource-meta">
          {resource.resource_type.replace("_", " ")}
        </div>
      </div>
    </a>
  );
}
