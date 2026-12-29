const THREE_CLOCK_DEPRECATION = "THREE.Clock: This module has been deprecated.";
const FILTERED = Symbol("three-clock-warning-filter");

type FilteredWarn = ((...args: unknown[]) => void) & { [FILTERED]?: boolean };
type WarnTarget = { warn: FilteredWarn };

/**
 * @react-three/fiber 9.8.2 constructs a THREE.Clock for every Canvas mount, and
 * three r183+ warns on construction that Clock is deprecated in favor of
 * THREE.Timer. Keep every other warning, but drop that single upstream notice
 * until the fiber release we use migrates to THREE.Timer.
 */
export function silenceThreeClockWarning(target: WarnTarget = console): void {
  if (target.warn[FILTERED]) return;
  const originalWarn = target.warn.bind(target);
  const filtered: FilteredWarn = (...args: unknown[]) => {
    if (typeof args[0] === "string" && args[0].startsWith(THREE_CLOCK_DEPRECATION)) return;
    originalWarn(...args);
  };
  filtered[FILTERED] = true;
  target.warn = filtered;
}
