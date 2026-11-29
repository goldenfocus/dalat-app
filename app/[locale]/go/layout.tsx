import type { Metadata } from "next";

// Preview prototype routes: never indexed. Chrome comes from the locale layout (GO_SHELL).
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function GoLayout({ children }: { children: React.ReactNode }) {
  return children;
}
