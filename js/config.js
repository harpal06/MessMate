/**
 * MessMate Runtime Configuration
 *
 * For local development, requests default to http://localhost:5000/api.
 * For production (e.g. GitHub Pages), set PRODUCTION_API_BASE_URL below
 * or define <meta name="messmate-api-url" content="https://your-backend.onrender.com/api"> in index.html.
 */
(function () {
  const PRODUCTION_API_BASE_URL = "https://messmate-backend-4znz.onrender.com/api";

  const metaTag = document.querySelector('meta[name="messmate-api-url"]');
  const metaUrl = metaTag && metaTag.getAttribute("content") ? metaTag.getAttribute("content").trim() : "";

  const isLocalHost =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1" ||
    window.location.protocol === "file:";

  const defaultUrl = isLocalHost ? "http://localhost:5000/api" : PRODUCTION_API_BASE_URL;

  window.MESSMATE_CONFIG = {
    API_BASE_URL: (window.MESSMATE_API_URL || metaUrl || defaultUrl).replace(/\/+$/, "")
  };
})();
