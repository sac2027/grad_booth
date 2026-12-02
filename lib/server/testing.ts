import "server-only";
/** Test-only helpers. Routes using this return 404 in production unless ENABLE_TEST_ROUTES=1. */
export const testRoutesEnabled = () => process.env.NODE_ENV !== "production" || process.env.ENABLE_TEST_ROUTES === "1";
const g = globalThis as unknown as { __gxLastPhoto?: string };
export const rememberLastPhoto = (id: string) => { if (testRoutesEnabled()) g.__gxLastPhoto = id; };
export const lastPhoto = () => g.__gxLastPhoto ?? null;
