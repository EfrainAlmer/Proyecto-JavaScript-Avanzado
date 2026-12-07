// Solo se importa desde Server Components o Route Handlers (como next/lib/backend.js del Lab 16).
export const apiBase = () => process.env.API_BASE_URL || 'http://127.0.0.1:3001';
