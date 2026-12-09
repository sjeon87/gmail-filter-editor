"use client";

import { LogOut } from "lucide-react";
import { AppFooter } from "@/components/AppFooter";
import { AppHeader } from "@/components/AppHeader";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { FilterDashboard } from "@/components/FilterDashboard";
import { SignInView } from "@/components/SignInView";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ToastViewport } from "@/components/ui/ToastViewport";
import { useGmailFilters } from "@/hooks/useGmailFilters";

function GmailFilterEditorApp() {
  const {
    state,
    signIn,
    signOut,
    refresh,
    createNewFilter,
    removeFilter,
    clearCreateError,
    dismissWarning,
    dismissToast,
    retryGisInit,
  } = useGmailFilters();

  const isAuthenticated = state.auth.status === "authenticated";

  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader
        rightSlot={
          isAuthenticated ? (
            <>
              <Badge variant="emerald" className="hidden sm:inline-flex">
                Connected
              </Badge>
              <Button
                variant="outline"
                size="sm"
                onClick={signOut}
                aria-label="Sign out"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign out</span>
              </Button>
            </>
          ) : (
            <a
              href="/help"
              className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted hover:bg-subtle hover:text-ink transition-colors"
            >
              Help
            </a>
          )
        }
      />

      <main className="flex-1 px-4">
        {state.auth.status === "authenticated" ? (
          <FilterDashboard
            data={state.data}
            mutations={state.mutations}
            onRefresh={refresh}
            onCreateFilter={createNewFilter}
            onDeleteFilter={removeFilter}
            onClearCreateError={clearCreateError}
            onDismissWarning={dismissWarning}
          />
        ) : (
          <SignInView
            auth={state.auth}
            onSignIn={signIn}
            onRetryScript={retryGisInit}
          />
        )}
      </main>

      <AppFooter />
      <ToastViewport toasts={state.toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default function HomePage() {
  return (
    <ErrorBoundary>
      <GmailFilterEditorApp />
    </ErrorBoundary>
  );
}
