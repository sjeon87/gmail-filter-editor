import type { Metadata } from "next";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { GmailFilterEditorApp } from "@/components/GmailFilterEditorApp";

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
  },
};

export default function HomePage() {
  return (
    <ErrorBoundary>
      <GmailFilterEditorApp />
    </ErrorBoundary>
  );
}
