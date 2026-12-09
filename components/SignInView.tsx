"use client";

import { Lock, RefreshCw, ShieldCheck, Smartphone, SlidersHorizontal } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import type { AuthState } from "@/lib/state/gmailStore";

interface SignInViewProps {
  auth: Exclude<AuthState, { status: "authenticated" }>;
  onSignIn: () => void;
  onRetryScript: () => void;
}

export function SignInView({
  auth,
  onSignIn,
  onRetryScript,
}: SignInViewProps) {
  const isInitializing = auth.status === "initializing";
  const isAuthenticating = auth.status === "authenticating";
  const isMisconfigured = auth.status === "misconfigured";
  const isScriptError = auth.status === "script_error";
  const buttonDisabled =
    isInitializing || isAuthenticating || isMisconfigured || isScriptError;

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6 py-6 sm:py-12">
      <div className="rounded-2xl border border-line bg-card p-6 sm:p-8 shadow-sm space-y-6">
        <div className="space-y-2.5 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-brand">
            <SlidersHorizontal className="h-6 w-6" />
          </div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-ink">
            Manage Gmail filters anywhere
          </h1>
          <p className="text-sm text-muted leading-relaxed">
            View, search, duplicate, create, and delete Gmail filter rules on
            mobile or desktop — directly via Google&apos;s official APIs.
          </p>
        </div>

        {auth.status === "misconfigured" && (
          <Alert
            variant="error"
            title="App configuration error"
            description={auth.error.message}
          />
        )}

        {auth.status === "script_error" && (
          <Alert
            variant="error"
            title="Google Sign-In unavailable"
            description={auth.error.message}
            action={
              <Button size="sm" variant="outline" onClick={onRetryScript}>
                <RefreshCw className="h-3.5 w-3.5" />
                Retry loading
              </Button>
            }
          />
        )}

        {auth.status === "expired" && (
          <Alert
            variant="warning"
            title="Session expired"
            description={auth.error.message}
          />
        )}

        {auth.status === "signed_out" && auth.notice && (
          <Alert
            variant="error"
            title="Sign-in did not complete"
            description={auth.notice.message}
          />
        )}

        <div className="flex flex-col items-center gap-3">
          <Button
            variant="primary"
            size="lg"
            className="w-full sm:w-auto sm:min-w-64"
            onClick={onSignIn}
            disabled={buttonDisabled}
            loading={isInitializing || isAuthenticating}
          >
            {isInitializing
              ? "Loading Google Sign-In..."
              : isAuthenticating
                ? "Waiting for Google..."
                : auth.status === "expired"
                  ? "Reconnect Gmail account"
                  : "Sign in with Google"}
          </Button>
          <p className="text-xs text-muted text-center">
            Requests permission only for Gmail filter settings and labels.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 border-t border-line pt-5 sm:grid-cols-3">
          <div className="flex items-start gap-2.5 sm:flex-col sm:gap-1.5">
            <Smartphone className="h-4 w-4 text-brand shrink-0 mt-0.5 sm:mt-0" />
            <div>
              <p className="text-xs font-medium text-ink">Mobile-first UI</p>
              <p className="text-xs text-muted">
                Edit filters where Gmail&apos;s app lacks settings.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-2.5 sm:flex-col sm:gap-1.5">
            <Lock className="h-4 w-4 text-brand shrink-0 mt-0.5 sm:mt-0" />
            <div>
              <p className="text-xs font-medium text-ink">Memory-only</p>
              <p className="text-xs text-muted">
                Zero server storage; cleared as soon as you leave.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-2.5 sm:flex-col sm:gap-1.5">
            <ShieldCheck className="h-4 w-4 text-brand shrink-0 mt-0.5 sm:mt-0" />
            <div>
              <p className="text-xs font-medium text-ink">Minimal scopes</p>
              <p className="text-xs text-muted">
                Never reads or sends your email messages.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
