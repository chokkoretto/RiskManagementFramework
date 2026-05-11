import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

// Patch fetch to include credentials for /api requests
const originalFetch = window.fetch;
window.fetch = async (input, init) => {
  if (typeof input === 'string' && input.startsWith('/api')) {
    init = init || {};
    init.credentials = 'include';
  } else if (input instanceof URL && input.pathname.startsWith('/api')) {
    init = init || {};
    init.credentials = 'include';
  } else if (input instanceof Request && new URL(input.url).pathname.startsWith('/api')) {
    // Note: Request objects are immutable, so we'd need a new Request or just pass credentials if we can.
    // For Orval it typically passes string + init, so the above branch usually catches it.
    init = init || {};
    init.credentials = 'include';
  }
  return originalFetch(input, init);
};

createRoot(document.getElementById("root")!).render(<App />);
