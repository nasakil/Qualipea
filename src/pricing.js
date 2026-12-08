/**
 * Modular, optional reference market pricing module.
 *
 * Investigation summary:
 * - DA Bantay Presyo does not provide a public REST API and rarely tracks peanuts.
 * - PSA OpenSTAT PXWeb v1 provides periodic/historical statistical tables rather than
 *   a reliable real-time Spanish peanut kernel farmgate API with class-specific grades.
 *
 * Per project requirements, pricing functionality is disabled by default so no
 * hardcoded fallback prices or unsupported attributions are displayed.
 */

export const PRICING_ENABLED = false;

export const PRICING_UNAVAILABLE_REASON =
  'Live reference market pricing is currently unavailable for Spanish peanut kernels.';

export async function fetchReferenceMarketPrice() {
  if (!PRICING_ENABLED) {
    return {
      enabled: false,
      available: false,
      reason: PRICING_UNAVAILABLE_REASON,
    };
  }
  return {
    enabled: true,
    available: false,
    reason: PRICING_UNAVAILABLE_REASON,
  };
}
