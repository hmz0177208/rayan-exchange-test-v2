/* Rayyap WebMCP: public read-only page context only. */
(() => {
  "use strict";

  const register = async () => {
    const modelContext = document.modelContext;
    if (!modelContext || typeof modelContext.registerTool !== "function") return;

    try {
      await modelContext.registerTool({
        name: "read_current_public_page",
        description: "Read the visible public information on the current Rayyap page. This tool does not submit forms, access form field values, create bookings, send money, or change account data.",
        inputSchema: {
          type: "object",
          properties: {
            maxCharacters: {
              type: "integer",
              minimum: 500,
              maximum: 12000,
              description: "Maximum number of visible page-text characters to return."
            }
          },
          additionalProperties: false
        },
        annotations: {
          readOnlyHint: true,
          destructiveHint: false,
          openWorldHint: false
        },
        execute: async ({ maxCharacters = 8000 } = {}) => {
          const limit = Math.max(500, Math.min(12000, Number(maxCharacters) || 8000));
          const main = document.querySelector("main, [role='main'], .main-page-wrapper, article") || document.body;
          const text = (main.innerText || main.textContent || "").replace(/\s+/g, " ").trim();
          const description = document.querySelector('meta[name="description"]')?.content || "";
          const canonical = document.querySelector('link[rel="canonical"]')?.href || window.location.href;
          const result = {
            title: document.title,
            url: canonical,
            language: document.documentElement.lang || "unknown",
            description,
            visibleText: text.slice(0, limit),
            truncated: text.length > limit
          };
          return JSON.stringify(result);
        }
      });
    } catch (error) {
      // The API is experimental; unsupported browsers safely skip registration.
      console.debug("Rayyap WebMCP registration was skipped:", error);
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", register, { once: true });
  } else {
    register();
  }
})();
