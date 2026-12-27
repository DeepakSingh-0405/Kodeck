import * as React from "react"

const MOBILE_BREAKPOINT = 768

const query = "(max-width: " + (MOBILE_BREAKPOINT - 1) + "px)"
function subscribe(update: () => void) {
  const media = window.matchMedia(query)
  media.addEventListener("change", update)
  return () => media.removeEventListener("change", update)
}

export function useIsMobile() {
  return React.useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false)
}
