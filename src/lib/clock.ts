/** One source of "now" for business rules, so tests can pin it. */
export const clock = { now: () => new Date() };
