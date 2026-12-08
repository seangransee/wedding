/** Set in localStorage once a guest has opened /program, so the main page's nav always offers a way back to it. */
export const PROGRAM_VISITED_KEY = "program-visited";

export function rememberProgramVisit() {
  try {
    window.localStorage.setItem(PROGRAM_VISITED_KEY, "1");
  } catch {
    // Some private modes refuse localStorage; the card then just follows the clock.
  }
}

export function hasVisitedProgram(): boolean {
  try {
    return window.localStorage.getItem(PROGRAM_VISITED_KEY) === "1";
  } catch {
    return false;
  }
}
