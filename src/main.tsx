import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

createRoot(document.getElementById("root")!).render(<App />);

// Only Vercel serves this endpoint. Keep local and preview builds self-contained.
if (import.meta.env.PROD && window.location.hostname.endsWith("arshchatrath.me")) {
  const analytics = document.createElement("script");
  analytics.src = "/_vercel/insights/script.js";
  analytics.defer = true;
  document.head.append(analytics);
}
