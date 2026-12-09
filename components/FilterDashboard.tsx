"use client";

import { useMemo, useState } from "react";
import { Plus, RefreshCw, Search, SlidersHorizontal, X } from "lucide-react";
import { DeleteFilterModal } from "@/components/DeleteFilterModal";
import { FilterCard } from "@/components/FilterCard";
import { FilterEditorModal } from "@/components/FilterEditorModal";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import type { GmailAppError } from "@/lib/gmail/errors";
import type { CreateFilterRequest, GmailFilter } from "@/lib/gmail/schemas";
import {
  DEFAULT_FILTER_FORM_VALUES,
  filterToFormValues,
  matchesSearchQuery,
  type FilterFormValues,
} from "@/lib/gmail/transform";
import type { DataState, MutationState } from "@/lib/state/gmailStore";
import { cn } from "@/lib/utils";

interface FilterDashboardProps {
  data: DataState;
  mutations: MutationState;
  onRefresh: () => void;
  onCreateFilter: (payload: CreateFilterRequest) => Promise<boolean>;
  onDeleteFilter: (id: string) => Promise<boolean>;
  onClearCreateError: () => void;
  onDismissWarning: (index: number) => void;
}

function formatSyncTime(timestamp: number | null): string | null {
  if (!timestamp) return null;
  try {
    return new Intl.DateTimeFormat(undefined, {
      hour: "numeric",
      minute: "2-digit",
    }).format(timestamp);
  } catch {
    return null;
  }
}

export function FilterDashboard({
  data,
  mutations,
  onRefresh,
  onCreateFilter,
  onDeleteFilter,
  onClearCreateError,
  onDismissWarning,
}: FilterDashboardProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [editorState, setEditorState] = useState<{
    open: boolean;
    mode: "create" | "duplicate";
    initialValues: FilterFormValues | null;
  }>({
    open: false,
    mode: "create",
    initialValues: null,
  });
  const [deleteTarget, setDeleteTarget] = useState<GmailFilter | null>(null);

  const labelMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const label of data.customLabels) {
      map.set(label.id, label.name);
    }
    return map;
  }, [data.customLabels]);

  const filteredFilters = useMemo(() => {
    return data.filters.filter((filter) =>
      matchesSearchQuery(filter, searchQuery, labelMap),
    );
  }, [data.filters, searchQuery, labelMap]);

  const isLoadingInitial =
    data.loadStatus === "idle" || data.loadStatus === "loading";
  const isRefreshing = data.loadStatus === "refreshing";
  const syncedLabel = formatSyncTime(data.lastSyncedAt);

  const openCreateModal = () => {
    setEditorState({
      open: true,
      mode: "create",
      initialValues: DEFAULT_FILTER_FORM_VALUES,
    });
  };

  const openDuplicateModal = (filter: GmailFilter) => {
    setEditorState({
      open: true,
      mode: "duplicate",
      initialValues: filterToFormValues(filter),
    });
  };

  const closeEditorModal = () => {
    setEditorState((prev) => ({ ...prev, open: false }));
  };

  const handleConfirmDelete = async (id: string) => {
    const deleted = await onDeleteFilter(id);
    if (deleted) {
      setDeleteTarget(null);
    }
  };

  return (
    <div className="mx-auto w-full max-w-3xl space-y-5 py-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-ink">
            Your Gmail filters
          </h1>
          <p className="text-xs text-muted">
            {isLoadingInitial
              ? "Syncing with Gmail..."
              : `${data.filters.length} ${data.filters.length === 1 ? "filter" : "filters"}`}
            {syncedLabel ? ` · Updated ${syncedLabel}` : ""}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="md"
            onClick={onRefresh}
            disabled={isLoadingInitial || isRefreshing}
          >
            <RefreshCw
              className={cn("h-4 w-4", (isLoadingInitial || isRefreshing) && "animate-spin")}
            />
            <span>Refresh</span>
          </Button>
          <Button
            variant="primary"
            size="md"
            onClick={openCreateModal}
            disabled={isLoadingInitial}
          >
            <Plus className="h-4 w-4" />
            <span>New filter</span>
          </Button>
        </div>
      </div>

      {data.error && (
        <Alert
          variant="error"
          title="Could not sync with Gmail"
          description={data.error.message}
          action={
            <Button size="sm" variant="outline" onClick={onRefresh}>
              <RefreshCw className="h-3.5 w-3.5" />
              Try again
            </Button>
          }
        />
      )}

      {data.warnings.map((warning: GmailAppError, index: number) => (
        <Alert
          key={`${warning.code}-${index}`}
          variant="warning"
          title="Partial sync warning"
          description={warning.message}
          onDismiss={() => onDismissWarning(index)}
        />
      ))}

      {!isLoadingInitial && data.filters.length > 0 && (
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by sender, subject, label, or action..."
            aria-label="Search filters"
            className="h-10 w-full rounded-xl border border-line bg-card pl-10 pr-9 text-sm text-ink placeholder:text-muted/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted hover:bg-subtle hover:text-ink cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}

      {isLoadingInitial ? (
        <div className="space-y-3" aria-label="Loading filters">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="h-36 animate-pulse rounded-2xl border border-line bg-card/70 p-5"
            >
              <div className="h-3 w-24 rounded bg-subtle" />
              <div className="mt-4 h-3 w-2/3 rounded bg-subtle" />
              <div className="mt-2 h-3 w-1/2 rounded bg-subtle" />
            </div>
          ))}
        </div>
      ) : data.filters.length === 0 && !data.error ? (
        <div className="rounded-2xl border border-dashed border-line bg-card/60 px-6 py-12 text-center space-y-3">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-subtle text-muted">
            <SlidersHorizontal className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-ink">
              No Gmail filters yet
            </h2>
            <p className="text-xs text-muted">
              Create your first rule to automatically label, archive, or star incoming mail.
            </p>
          </div>
          <Button variant="primary" size="md" onClick={openCreateModal}>
            <Plus className="h-4 w-4" />
            Create your first filter
          </Button>
        </div>
      ) : filteredFilters.length === 0 && searchQuery ? (
        <div className="rounded-2xl border border-line bg-card px-6 py-10 text-center space-y-2">
          <p className="text-sm font-medium text-ink">
            No filters match &ldquo;{searchQuery}&rdquo;
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSearchQuery("")}
          >
            Clear search
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredFilters.map((filter) => (
            <FilterCard
              key={filter.id}
              filter={filter}
              labelMap={labelMap}
              isDeleting={Boolean(mutations.deletingIds[filter.id])}
              onDuplicate={openDuplicateModal}
              onRequestDelete={setDeleteTarget}
            />
          ))}
        </div>
      )}

      <FilterEditorModal
        open={editorState.open}
        mode={editorState.mode}
        initialValues={editorState.initialValues}
        categories={data.categories}
        customLabels={data.customLabels}
        forwardingAddresses={data.forwardingAddresses}
        isSaving={mutations.creating}
        saveError={mutations.createError}
        onClearError={onClearCreateError}
        onClose={closeEditorModal}
        onSubmitFilter={onCreateFilter}
      />

      <DeleteFilterModal
        filter={deleteTarget}
        isDeleting={
          deleteTarget ? Boolean(mutations.deletingIds[deleteTarget.id]) : false
        }
        onCancel={() => setDeleteTarget(null)}
        onConfirm={(id) => void handleConfirmDelete(id)}
      />
    </div>
  );
}
