"use client";

import { useCallback, useEffect, useReducer, useRef } from "react";
import {
  createFilter,
  deleteFilter,
  fetchAllGmailData,
  getGmailClientConfig,
} from "@/lib/gmail/client";
import { GMAIL_SCOPES } from "@/lib/gmail/constants";
import {
  GmailAppError,
  isAbortLikeError,
  isGmailAppError,
  toGmailAppError,
} from "@/lib/gmail/errors";
import type { CreateFilterRequest } from "@/lib/gmail/schemas";
import {
  gmailReducer,
  INITIAL_GMAIL_APP_STATE,
  type ToastItem,
} from "@/lib/state/gmailStore";

const GIS_POLL_INTERVAL_MS = 100;
const GIS_LOAD_TIMEOUT_MS = 8_000;
const TOAST_AUTO_DISMISS_MS = 4_500;

function mapTokenResponseError(
  resp: google.accounts.oauth2.TokenResponse,
): GmailAppError {
  if (resp.error === "access_denied") {
    return new GmailAppError({
      code: "AUTH_DENIED",
      message: "Sign-in was cancelled or permission was denied.",
      detail: resp.error_description || resp.error,
      recoverable: true,
    });
  }
  return new GmailAppError({
    code: "AUTH_DENIED",
    message: "Google sign-in did not complete.",
    detail: resp.error_description || resp.error,
    recoverable: true,
  });
}

function mapClientConfigError(
  err: google.accounts.oauth2.ClientConfigError,
): GmailAppError {
  if (err.type === "popup_closed") {
    return new GmailAppError({
      code: "AUTH_POPUP_CLOSED",
      message: "Google sign-in window was closed before finishing.",
      recoverable: true,
    });
  }
  if (err.type === "popup_failed_to_open") {
    return new GmailAppError({
      code: "AUTH_POPUP_BLOCKED",
      message:
        "The sign-in popup was blocked by your browser. Please allow popups for this site and try again.",
      recoverable: true,
    });
  }
  return new GmailAppError({
    code: "AUTH_DENIED",
    message: "Unable to open Google sign-in.",
    detail: err.message,
    recoverable: true,
  });
}

export function useGmailFilters() {
  const [state, dispatch] = useReducer(gmailReducer, INITIAL_GMAIL_APP_STATE);
  const tokenClientRef = useRef<google.accounts.oauth2.TokenClient | null>(null);
  const syncControllerRef = useRef<AbortController | null>(null);
  const mutationControllersRef = useRef<Set<AbortController>>(new Set());
  const syncCounterRef = useRef(0);
  const toastTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(
    new Map(),
  );
  const authRef = useRef(state.auth);
  authRef.current = state.auth;

  const abortActiveRequests = useCallback(() => {
    if (syncControllerRef.current) {
      syncControllerRef.current.abort();
      syncControllerRef.current = null;
    }
    for (const controller of mutationControllersRef.current) {
      controller.abort();
    }
    mutationControllersRef.current.clear();
  }, []);

  const dismissToast = useCallback((id: string) => {
    const timer = toastTimersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      toastTimersRef.current.delete(id);
    }
    dispatch({ type: "DISMISS_TOAST", id });
  }, []);

  const addToast = useCallback(
    (toast: Omit<ToastItem, "id">) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      dispatch({ type: "ADD_TOAST", toast: { ...toast, id } });
      const timer = setTimeout(() => {
        toastTimersRef.current.delete(id);
        dispatch({ type: "DISMISS_TOAST", id });
      }, TOAST_AUTO_DISMISS_MS);
      toastTimersRef.current.set(id, timer);
    },
    [],
  );

  const handleSessionExpired = useCallback(
    (err?: GmailAppError) => {
      abortActiveRequests();
      const expiredError =
        err ??
        new GmailAppError({
          code: "TOKEN_EXPIRED",
          message: "Your Google session has expired. Please sign in again.",
          recoverable: true,
        });
      dispatch({ type: "AUTH_EXPIRED", error: expiredError });
    },
    [abortActiveRequests],
  );

  const runSync = useCallback(
    async (accessToken: string) => {
      if (syncControllerRef.current) {
        syncControllerRef.current.abort();
      }
      const controller = new AbortController();
      syncControllerRef.current = controller;
      const syncId = ++syncCounterRef.current;

      dispatch({ type: "SYNC_START", syncId });

      try {
        const result = await fetchAllGmailData(accessToken, {
          signal: controller.signal,
        });
        if (controller.signal.aborted) {
          return;
        }
        dispatch({
          type: "SYNC_SUCCESS",
          syncId,
          filters: result.filters,
          categories: result.categories,
          customLabels: result.customLabels,
          forwardingAddresses: result.forwardingAddresses,
          warnings: result.warnings,
          syncedAt: Date.now(),
        });
      } catch (err) {
        if (controller.signal.aborted || isAbortLikeError(err)) {
          return;
        }
        const appError = toGmailAppError(err, "Failed to load Gmail filters.");
        if (appError.code === "TOKEN_EXPIRED") {
          handleSessionExpired(appError);
          return;
        }
        dispatch({ type: "SYNC_FAILURE", syncId, error: appError });
      } finally {
        if (syncControllerRef.current === controller) {
          syncControllerRef.current = null;
        }
      }
    },
    [handleSessionExpired],
  );

  const initializeGis = useCallback(() => {
    const { clientId } = getGmailClientConfig();
    if (!clientId.trim()) {
      dispatch({
        type: "GIS_MISCONFIGURED",
        error: new GmailAppError({
          code: "CONFIG_MISSING",
          message:
            "Google OAuth Client ID is not configured for this build.",
          recoverable: false,
        }),
      });
      return () => {};
    }

    let cancelled = false;

    const tryInitClient = (): boolean => {
      const oauth2 = globalThis.google?.accounts?.oauth2;
      if (!oauth2) {
        return false;
      }

      try {
        tokenClientRef.current = oauth2.initTokenClient({
          client_id: clientId,
          scope: GMAIL_SCOPES.join(" "),
          callback: (resp) => {
            if (cancelled) return;

            if (resp.error) {
              dispatch({
                type: "AUTH_FAILURE",
                error: mapTokenResponseError(resp),
              });
              return;
            }

            if (
              !resp.access_token ||
              !oauth2.hasGrantedAllScopes(
                resp,
                GMAIL_SCOPES[0],
                GMAIL_SCOPES[1],
              )
            ) {
              if (resp.access_token) {
                oauth2.revoke(resp.access_token, () => {});
              }
              dispatch({
                type: "AUTH_FAILURE",
                error: new GmailAppError({
                  code: "INSUFFICIENT_SCOPES",
                  message:
                    "Both Gmail filter settings and label permissions are required to manage your filters.",
                  recoverable: true,
                }),
              });
              return;
            }

            const expiresInSeconds = Number(resp.expires_in);
            const lifetimeMs =
              Number.isFinite(expiresInSeconds) && expiresInSeconds > 0
                ? expiresInSeconds * 1000
                : 3_600_000;
            const expiresAt = Date.now() + lifetimeMs;

            dispatch({
              type: "AUTH_SUCCESS",
              accessToken: resp.access_token,
              expiresAt,
            });
            void runSync(resp.access_token);
          },
          error_callback: (err) => {
            if (cancelled) return;
            dispatch({
              type: "AUTH_FAILURE",
              error: mapClientConfigError(err),
            });
          },
        });
        dispatch({ type: "GIS_READY" });
      } catch (err) {
        dispatch({
          type: "GIS_SCRIPT_ERROR",
          error: toGmailAppError(
            err,
            "Failed to initialize Google Identity Services.",
          ),
        });
      }
      return true;
    };

    if (tryInitClient()) {
      return () => {
        cancelled = true;
      };
    }

    const startedAt = Date.now();
    const intervalId = setInterval(() => {
      if (cancelled) {
        clearInterval(intervalId);
        return;
      }
      if (tryInitClient()) {
        clearInterval(intervalId);
        return;
      }
      if (Date.now() - startedAt >= GIS_LOAD_TIMEOUT_MS) {
        clearInterval(intervalId);
        dispatch({
          type: "GIS_SCRIPT_ERROR",
          error: new GmailAppError({
            code: "GIS_LOAD_FAILED",
            message:
              "Could not load Google Sign-In. Check your network or content blockers and retry.",
            recoverable: true,
          }),
        });
      }
    }, GIS_POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      clearInterval(intervalId);
    };
  }, [runSync]);

  useEffect(() => {
    const cleanupGis = initializeGis();
    const toastTimers = toastTimersRef.current;
    return () => {
      cleanupGis();
      abortActiveRequests();
      for (const timer of toastTimers.values()) {
        clearTimeout(timer);
      }
      toastTimers.clear();
    };
  }, [abortActiveRequests, initializeGis]);

  useEffect(() => {
    if (state.auth.status !== "authenticated") {
      return;
    }
    const remainingMs = Math.max(0, state.auth.expiresAt - Date.now());
    const timer = setTimeout(() => {
      handleSessionExpired();
    }, remainingMs);
    return () => clearTimeout(timer);
  }, [state.auth, handleSessionExpired]);

  const retryGisInit = useCallback(() => {
    dispatch({ type: "GIS_INIT_RETRY" });
    initializeGis();
  }, [initializeGis]);

  const signIn = useCallback(() => {
    const client = tokenClientRef.current;
    if (!client) {
      return;
    }
    const wasExpired = authRef.current.status === "expired";
    dispatch({ type: "AUTH_START" });
    try {
      client.requestAccessToken({ prompt: wasExpired ? "" : "consent" });
    } catch (err) {
      dispatch({
        type: "AUTH_FAILURE",
        error: toGmailAppError(err, "Unable to start Google sign-in."),
      });
    }
  }, []);

  const signOut = useCallback(() => {
    abortActiveRequests();
    const currentAuth = authRef.current;
    if (currentAuth.status === "authenticated") {
      try {
        globalThis.google?.accounts?.oauth2?.revoke(
          currentAuth.accessToken,
          () => {},
        );
      } catch {
        // Ignore revoke errors during client-side sign out
      }
    }
    dispatch({ type: "SIGN_OUT" });
  }, [abortActiveRequests]);

  const refresh = useCallback(() => {
    const currentAuth = authRef.current;
    if (currentAuth.status !== "authenticated") {
      return;
    }
    if (Date.now() >= currentAuth.expiresAt) {
      handleSessionExpired();
      return;
    }
    void runSync(currentAuth.accessToken);
  }, [handleSessionExpired, runSync]);

  const createNewFilter = useCallback(
    async (payload: CreateFilterRequest): Promise<boolean> => {
      const currentAuth = authRef.current;
      if (currentAuth.status !== "authenticated") {
        return false;
      }

      const controller = new AbortController();
      mutationControllersRef.current.add(controller);
      dispatch({ type: "CREATE_START" });

      try {
        const created = await createFilter(currentAuth.accessToken, payload, {
          signal: controller.signal,
        });
        if (controller.signal.aborted) {
          return false;
        }
        dispatch({ type: "CREATE_SUCCESS", filter: created });
        addToast({
          variant: "success",
          title: "Filter created",
          description: "Your new Gmail filter is now active.",
        });
        return true;
      } catch (err) {
        if (controller.signal.aborted || isAbortLikeError(err)) {
          return false;
        }
        const appError = toGmailAppError(err, "Failed to create filter.");
        if (appError.code === "TOKEN_EXPIRED") {
          handleSessionExpired(appError);
          return false;
        }
        dispatch({ type: "CREATE_FAILURE", error: appError });
        return false;
      } finally {
        mutationControllersRef.current.delete(controller);
      }
    },
    [addToast, handleSessionExpired],
  );

  const removeFilter = useCallback(
    async (id: string): Promise<boolean> => {
      const currentAuth = authRef.current;
      if (currentAuth.status !== "authenticated") {
        return false;
      }

      const controller = new AbortController();
      mutationControllersRef.current.add(controller);
      dispatch({ type: "DELETE_START", id });

      try {
        await deleteFilter(currentAuth.accessToken, id, {
          signal: controller.signal,
        });
        if (controller.signal.aborted) {
          return false;
        }
        dispatch({ type: "DELETE_SUCCESS", id });
        addToast({
          variant: "success",
          title: "Filter deleted",
        });
        return true;
      } catch (err) {
        if (controller.signal.aborted || isAbortLikeError(err)) {
          dispatch({ type: "DELETE_FAILURE", id });
          return false;
        }
        const appError = toGmailAppError(err, "Failed to delete filter.");
        if (appError.code === "TOKEN_EXPIRED") {
          handleSessionExpired(appError);
          return false;
        }
        dispatch({ type: "DELETE_FAILURE", id });
        addToast({
          variant: "error",
          title: "Could not delete filter",
          description: isGmailAppError(err) ? err.message : appError.message,
        });
        return false;
      } finally {
        mutationControllersRef.current.delete(controller);
      }
    },
    [addToast, handleSessionExpired],
  );

  const clearCreateError = useCallback(() => {
    dispatch({ type: "CLEAR_CREATE_ERROR" });
  }, []);

  const dismissWarning = useCallback((index: number) => {
    dispatch({ type: "DISMISS_WARNING", index });
  }, []);

  return {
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
  };
}
