import { GmailAppError } from "@/lib/gmail/errors";
import type {
  ForwardingAddress,
  GmailFilter,
  GmailLabel,
} from "@/lib/gmail/schemas";

export type AuthState =
  | { status: "initializing" }
  | { status: "misconfigured"; error: GmailAppError }
  | { status: "script_error"; error: GmailAppError }
  | { status: "signed_out"; notice?: GmailAppError }
  | { status: "authenticating" }
  | { status: "authenticated"; accessToken: string; expiresAt: number }
  | { status: "expired"; error: GmailAppError };

export interface DataState {
  loadStatus: "idle" | "loading" | "refreshing" | "ready" | "error";
  filters: GmailFilter[];
  categories: GmailLabel[];
  customLabels: GmailLabel[];
  forwardingAddresses: ForwardingAddress[];
  lastSyncedAt: number | null;
  warnings: GmailAppError[];
  error: GmailAppError | null;
  activeSyncId: number;
}

export interface MutationState {
  creating: boolean;
  createError: GmailAppError | null;
  deletingIds: Record<string, true>;
}

export interface ToastItem {
  id: string;
  variant: "success" | "error" | "info";
  title: string;
  description?: string;
}

export interface GmailAppState {
  auth: AuthState;
  data: DataState;
  mutations: MutationState;
  toasts: ToastItem[];
}

export const INITIAL_DATA_STATE: DataState = {
  loadStatus: "idle",
  filters: [],
  categories: [],
  customLabels: [],
  forwardingAddresses: [],
  lastSyncedAt: null,
  warnings: [],
  error: null,
  activeSyncId: 0,
};

export const INITIAL_MUTATION_STATE: MutationState = {
  creating: false,
  createError: null,
  deletingIds: {},
};

export const INITIAL_GMAIL_APP_STATE: GmailAppState = {
  auth: { status: "initializing" },
  data: INITIAL_DATA_STATE,
  mutations: INITIAL_MUTATION_STATE,
  toasts: [],
};

export type GmailAction =
  | { type: "GIS_INIT_RETRY" }
  | { type: "GIS_READY" }
  | { type: "GIS_MISCONFIGURED"; error: GmailAppError }
  | { type: "GIS_SCRIPT_ERROR"; error: GmailAppError }
  | { type: "AUTH_START" }
  | { type: "AUTH_SUCCESS"; accessToken: string; expiresAt: number }
  | { type: "AUTH_FAILURE"; error: GmailAppError }
  | { type: "AUTH_EXPIRED"; error: GmailAppError }
  | { type: "SIGN_OUT" }
  | { type: "SYNC_START"; syncId: number }
  | {
      type: "SYNC_SUCCESS";
      syncId: number;
      filters: GmailFilter[];
      categories: GmailLabel[];
      customLabels: GmailLabel[];
      forwardingAddresses: ForwardingAddress[];
      warnings: GmailAppError[];
      syncedAt: number;
    }
  | { type: "SYNC_FAILURE"; syncId: number; error: GmailAppError }
  | { type: "DISMISS_WARNING"; index: number }
  | { type: "CLEAR_CREATE_ERROR" }
  | { type: "CREATE_START" }
  | { type: "CREATE_SUCCESS"; filter: GmailFilter }
  | { type: "CREATE_FAILURE"; error: GmailAppError }
  | { type: "DELETE_START"; id: string }
  | { type: "DELETE_SUCCESS"; id: string }
  | { type: "DELETE_FAILURE"; id: string }
  | { type: "ADD_TOAST"; toast: ToastItem }
  | { type: "DISMISS_TOAST"; id: string };

function resetProtectedData(activeSyncId: number): DataState {
  return {
    ...INITIAL_DATA_STATE,
    activeSyncId,
  };
}

export function gmailReducer(
  state: GmailAppState,
  action: GmailAction,
): GmailAppState {
  switch (action.type) {
    case "GIS_INIT_RETRY":
      return {
        ...state,
        auth: { status: "initializing" },
      };

    case "GIS_READY":
      return {
        ...state,
        auth: { status: "signed_out" },
      };

    case "GIS_MISCONFIGURED":
      return {
        ...state,
        auth: { status: "misconfigured", error: action.error },
      };

    case "GIS_SCRIPT_ERROR":
      return {
        ...state,
        auth: { status: "script_error", error: action.error },
      };

    case "AUTH_START":
      return {
        ...state,
        auth: { status: "authenticating" },
      };

    case "AUTH_SUCCESS":
      return {
        ...state,
        auth: {
          status: "authenticated",
          accessToken: action.accessToken,
          expiresAt: action.expiresAt,
        },
        data: {
          ...state.data,
          error: null,
        },
      };

    case "AUTH_FAILURE":
      return {
        ...state,
        auth: { status: "signed_out", notice: action.error },
      };

    case "AUTH_EXPIRED":
      return {
        ...state,
        auth: { status: "expired", error: action.error },
        data: resetProtectedData(state.data.activeSyncId + 1),
        mutations: INITIAL_MUTATION_STATE,
      };

    case "SIGN_OUT":
      return {
        ...state,
        auth: { status: "signed_out" },
        data: resetProtectedData(state.data.activeSyncId + 1),
        mutations: INITIAL_MUTATION_STATE,
      };

    case "SYNC_START": {
      if (state.auth.status !== "authenticated") {
        return state;
      }
      const hasExistingData =
        state.data.loadStatus === "ready" || state.data.lastSyncedAt !== null;
      return {
        ...state,
        data: {
          ...state.data,
          loadStatus: hasExistingData ? "refreshing" : "loading",
          error: null,
          activeSyncId: action.syncId,
        },
      };
    }

    case "SYNC_SUCCESS": {
      if (
        state.auth.status !== "authenticated" ||
        action.syncId !== state.data.activeSyncId
      ) {
        return state;
      }
      return {
        ...state,
        data: {
          ...state.data,
          loadStatus: "ready",
          filters: action.filters,
          categories: action.categories,
          customLabels: action.customLabels,
          forwardingAddresses: action.forwardingAddresses,
          warnings: action.warnings,
          lastSyncedAt: action.syncedAt,
          error: null,
        },
      };
    }

    case "SYNC_FAILURE": {
      if (
        state.auth.status !== "authenticated" ||
        action.syncId !== state.data.activeSyncId
      ) {
        return state;
      }
      const hasExistingData = state.data.lastSyncedAt !== null;
      return {
        ...state,
        data: {
          ...state.data,
          loadStatus: hasExistingData ? "ready" : "error",
          error: action.error,
        },
      };
    }

    case "DISMISS_WARNING":
      return {
        ...state,
        data: {
          ...state.data,
          warnings: state.data.warnings.filter((_, i) => i !== action.index),
        },
      };

    case "CLEAR_CREATE_ERROR":
      return {
        ...state,
        mutations: {
          ...state.mutations,
          createError: null,
        },
      };

    case "CREATE_START":
      return {
        ...state,
        mutations: {
          ...state.mutations,
          creating: true,
          createError: null,
        },
      };

    case "CREATE_SUCCESS":
      return {
        ...state,
        data: {
          ...state.data,
          filters: [action.filter, ...state.data.filters],
        },
        mutations: {
          ...state.mutations,
          creating: false,
          createError: null,
        },
      };

    case "CREATE_FAILURE":
      return {
        ...state,
        mutations: {
          ...state.mutations,
          creating: false,
          createError: action.error,
        },
      };

    case "DELETE_START":
      return {
        ...state,
        mutations: {
          ...state.mutations,
          deletingIds: {
            ...state.mutations.deletingIds,
            [action.id]: true,
          },
        },
      };

    case "DELETE_SUCCESS": {
      const nextDeletingIds = { ...state.mutations.deletingIds };
      delete nextDeletingIds[action.id];
      return {
        ...state,
        data: {
          ...state.data,
          filters: state.data.filters.filter((f) => f.id !== action.id),
        },
        mutations: {
          ...state.mutations,
          deletingIds: nextDeletingIds,
        },
      };
    }

    case "DELETE_FAILURE": {
      const nextDeletingIds = { ...state.mutations.deletingIds };
      delete nextDeletingIds[action.id];
      return {
        ...state,
        mutations: {
          ...state.mutations,
          deletingIds: nextDeletingIds,
        },
      };
    }

    case "ADD_TOAST":
      return {
        ...state,
        toasts: [...state.toasts.slice(-3), action.toast],
      };

    case "DISMISS_TOAST":
      return {
        ...state,
        toasts: state.toasts.filter((t) => t.id !== action.id),
      };

    default:
      return state;
  }
}
