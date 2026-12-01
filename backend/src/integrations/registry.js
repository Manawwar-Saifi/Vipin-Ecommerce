/**
 * Provider registry — pluggable adapter system.
 *
 * Each provider module self-registers on import via `registerProvider({...})`.
 * The registry is what the admin UI reads to know which providers exist and
 * what fields each one needs.
 *
 * Adapter contract:
 * {
 *   id: string,          // unique provider id ("cloudinary", "smtp", ...)
 *   label: string,       // human label shown in UI
 *   category: string,    // "media" | "email" | "payment" | "checkout" | "analytics"
 *   fields: [{           // dynamic form schema
 *     key: string,
 *     label: string,
 *     type: "text" | "password" | "number" | "boolean",
 *     required: boolean,
 *     placeholder?: string,
 *     helpText?: string,
 *   }],
 *   secretFields: string[],  // field keys that must be masked in GET responses
 *   fromEnv: () => object | null,     // fallback creds from env.js (null if not set)
 *   validate: (creds) => string | null, // returns error message or null
 *   buildClient: (creds) => any,      // build the SDK client instance
 *   test: async (creds) => { ok: boolean, message: string }, // run a no-op probe
 * }
 */

const providers = new Map();

export function registerProvider(adapter) {
  if (!adapter?.id) throw new Error('Provider adapter must have an id');
  providers.set(adapter.id, adapter);
}

export function getProvider(id) {
  return providers.get(id) || null;
}

export function listProviders() {
  return Array.from(providers.values());
}

/**
 * Return the public-safe shape of a provider (fields metadata, no logic).
 * Used by the admin UI to render forms.
 */
export function serializeProvider(adapter) {
  return {
    id: adapter.id,
    label: adapter.label,
    category: adapter.category,
    fields: adapter.fields,
    secretFields: adapter.secretFields || [],
  };
}
