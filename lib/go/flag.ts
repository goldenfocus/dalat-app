/**
 * GO shell flag. Build-time so the layout stays statically renderable.
 * Preview: set NEXT_PUBLIC_GO_SHELL=1. Graduation: make it the default and delete the old chrome.
 */
export const GO_SHELL = process.env.NEXT_PUBLIC_GO_SHELL === "1";
