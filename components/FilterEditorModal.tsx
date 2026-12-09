"use client";

import { useEffect, useId, useState } from "react";
import { Controller, useForm, type FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { CATEGORY_ID_NAMES, SIZE_UNITS } from "@/lib/gmail/constants";
import type { GmailAppError } from "@/lib/gmail/errors";
import type {
  CreateFilterRequest,
  ForwardingAddress,
  GmailLabel,
} from "@/lib/gmail/schemas";
import {
  countActiveActions,
  countActiveCriteria,
  DEFAULT_FILTER_FORM_VALUES,
  FilterFormSchema,
  serializeFilterPayload,
  type FilterFormValues,
} from "@/lib/gmail/transform";
import { cn } from "@/lib/utils";

interface FilterEditorModalProps {
  open: boolean;
  mode: "create" | "duplicate";
  initialValues?: FilterFormValues | null;
  categories: GmailLabel[];
  customLabels: GmailLabel[];
  forwardingAddresses: ForwardingAddress[];
  isSaving: boolean;
  saveError: GmailAppError | null;
  onClearError: () => void;
  onClose: () => void;
  onSubmitFilter: (payload: CreateFilterRequest) => Promise<boolean>;
}

type EditorTab = "criteria" | "actions";

const CRITERIA_ERROR_FIELDS: (keyof FilterFormValues)[] = [
  "from",
  "to",
  "subject",
  "query",
  "negatedQuery",
  "hasAttachment",
  "excludeChats",
  "sizeComparison",
  "sizeValue",
  "sizeUnit",
];

const ACTION_ERROR_FIELDS: (keyof FilterFormValues)[] = [
  "inboxAction",
  "markAsRead",
  "star",
  "notSpam",
  "importance",
  "addLabel",
  "labelId",
  "categorize",
  "categoryId",
  "toForward",
  "forwardEmail",
];

const INPUT_CLASS =
  "h-10 w-full rounded-xl border border-line bg-card px-3 text-sm text-ink placeholder:text-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:cursor-not-allowed disabled:opacity-50";

const SELECT_CLASS =
  "h-10 w-full rounded-xl border border-line bg-card px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:cursor-not-allowed disabled:opacity-50";

export function FilterEditorModal({
  open,
  mode,
  initialValues,
  categories,
  customLabels,
  forwardingAddresses,
  isSaving,
  saveError,
  onClearError,
  onClose,
  onSubmitFilter,
}: FilterEditorModalProps) {
  const formId = useId();
  const [activeTab, setActiveTab] = useState<EditorTab>("criteria");

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<FilterFormValues>({
    resolver: zodResolver(FilterFormSchema),
    defaultValues: DEFAULT_FILTER_FORM_VALUES,
  });

  useEffect(() => {
    if (open) {
      reset(initialValues ?? DEFAULT_FILTER_FORM_VALUES);
      setActiveTab("criteria");
      onClearError();
    }
  }, [open, initialValues, reset, onClearError]);

  const values = watch();
  const criteriaCount = countActiveCriteria(values);
  const actionsCount = countActiveActions(values);

  const hasCriteriaErrors = CRITERIA_ERROR_FIELDS.some((key) =>
    Boolean(errors[key]),
  );
  const hasActionErrors = ACTION_ERROR_FIELDS.some((key) =>
    Boolean(errors[key]),
  );

  const handleValidSubmit = async (validValues: FilterFormValues) => {
    onClearError();
    const payload = serializeFilterPayload(validValues);
    const ok = await onSubmitFilter(payload);
    if (ok) {
      onClose();
    }
  };

  const handleInvalidSubmit = (fieldErrors: FieldErrors<FilterFormValues>) => {
    const firstIsCriteria = CRITERIA_ERROR_FIELDS.some((key) =>
      Boolean(fieldErrors[key]),
    );
    const firstIsActions = ACTION_ERROR_FIELDS.some((key) =>
      Boolean(fieldErrors[key]),
    );
    if (activeTab === "criteria" && !firstIsCriteria && firstIsActions) {
      setActiveTab("actions");
    } else if (activeTab === "actions" && !firstIsActions && firstIsCriteria) {
      setActiveTab("criteria");
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={mode === "duplicate" ? "Duplicate filter" : "New Gmail filter"}
      subtitle="Define matching rules and the actions Gmail should apply automatically."
      footer={
        <>
          <Button
            variant="ghost"
            onClick={onClose}
            disabled={isSaving}
          >
            Cancel
          </Button>
          {activeTab === "criteria" && (
            <Button
              variant="secondary"
              onClick={() => setActiveTab("actions")}
              disabled={isSaving}
            >
              Next: Actions
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          )}
          <Button
            type="submit"
            form={formId}
            variant="primary"
            loading={isSaving}
          >
            Create filter
          </Button>
        </>
      }
    >
      <form
        id={formId}
        onSubmit={handleSubmit(handleValidSubmit, handleInvalidSubmit)}
        className="space-y-4"
        noValidate
      >
        {saveError && (
          <Alert
            variant="error"
            title="Could not create filter"
            description={saveError.message}
            onDismiss={onClearError}
          />
        )}

        <div
          role="tablist"
          aria-label="Filter sections"
          className="grid grid-cols-2 gap-1 rounded-xl bg-subtle p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "criteria"}
            onClick={() => setActiveTab("criteria")}
            className={cn(
              "flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors cursor-pointer",
              activeTab === "criteria"
                ? "bg-card text-ink shadow-xs"
                : "text-muted hover:text-ink",
            )}
          >
            <span>Criteria</span>
            <span
              className={cn(
                "rounded-full px-1.5 py-0.5 text-[11px] leading-none",
                hasCriteriaErrors
                  ? "bg-danger-soft text-danger"
                  : "bg-subtle text-muted",
              )}
            >
              {criteriaCount}
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "actions"}
            onClick={() => setActiveTab("actions")}
            className={cn(
              "flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors cursor-pointer",
              activeTab === "actions"
                ? "bg-card text-ink shadow-xs"
                : "text-muted hover:text-ink",
            )}
          >
            <span>Actions</span>
            <span
              className={cn(
                "rounded-full px-1.5 py-0.5 text-[11px] leading-none",
                hasActionErrors
                  ? "bg-danger-soft text-danger"
                  : "bg-subtle text-muted",
              )}
            >
              {actionsCount}
            </span>
          </button>
        </div>

        <div className={cn("space-y-3.5", activeTab !== "criteria" && "hidden")}>
          {errors.from?.message && (
            <Alert variant="error" title={errors.from.message} />
          )}

          <div className="space-y-1.5">
            <label htmlFor={`${formId}-from`} className="block text-xs font-medium text-ink">
              From
            </label>
            <input
              id={`${formId}-from`}
              type="text"
              placeholder="e.g. notifications@github.com"
              className={INPUT_CLASS}
              {...register("from")}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor={`${formId}-to`} className="block text-xs font-medium text-ink">
              To
            </label>
            <input
              id={`${formId}-to`}
              type="text"
              placeholder="e.g. you+work@gmail.com"
              className={INPUT_CLASS}
              {...register("to")}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor={`${formId}-subject`} className="block text-xs font-medium text-ink">
              Subject
            </label>
            <input
              id={`${formId}-subject`}
              type="text"
              placeholder="e.g. Weekly digest"
              className={INPUT_CLASS}
              {...register("subject")}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor={`${formId}-query`} className="block text-xs font-medium text-ink">
              Has the words
            </label>
            <input
              id={`${formId}-query`}
              type="text"
              placeholder="e.g. invoice OR receipt"
              className={INPUT_CLASS}
              {...register("query")}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor={`${formId}-negated`} className="block text-xs font-medium text-ink">
              Doesn&apos;t have
            </label>
            <input
              id={`${formId}-negated`}
              type="text"
              placeholder="e.g. newsletter"
              className={INPUT_CLASS}
              {...register("negatedQuery")}
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-ink">Size</label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <select
                aria-label="Size comparison"
                className={SELECT_CLASS}
                {...register("sizeComparison")}
              >
                <option value="unspecified">No size limit</option>
                <option value="larger">Greater than</option>
                <option value="smaller">Less than</option>
              </select>
              <input
                type="text"
                inputMode="decimal"
                aria-label="Size value"
                placeholder="Amount"
                disabled={values.sizeComparison === "unspecified"}
                className={INPUT_CLASS}
                {...register("sizeValue")}
              />
              <select
                aria-label="Size unit"
                disabled={values.sizeComparison === "unspecified"}
                className={SELECT_CLASS}
                {...register("sizeUnit")}
              >
                {SIZE_UNITS.map((unit) => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
              </select>
            </div>
            {errors.sizeValue?.message && (
              <p className="text-xs text-danger">{errors.sizeValue.message}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2">
            <label className="flex items-center gap-2.5 rounded-xl border border-line bg-surface/60 px-3 py-2.5 text-sm cursor-pointer">
              <input
                type="checkbox"
                className="h-4 w-4 accent-brand rounded"
                {...register("hasAttachment")}
              />
              <span>Has attachment</span>
            </label>
            <label className="flex items-center gap-2.5 rounded-xl border border-line bg-surface/60 px-3 py-2.5 text-sm cursor-pointer">
              <input
                type="checkbox"
                className="h-4 w-4 accent-brand rounded"
                {...register("excludeChats")}
              />
              <span>Don&apos;t include chats</span>
            </label>
          </div>
        </div>

        <div className={cn("space-y-4", activeTab !== "actions" && "hidden")}>
          {errors.inboxAction?.message && (
            <Alert variant="error" title={errors.inboxAction.message} />
          )}

          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-ink">
              Inbox handling
            </span>
            <Controller
              control={control}
              name="inboxAction"
              render={({ field }) => (
                <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-subtle p-1">
                  {[
                    { value: "none", label: "Keep in Inbox" },
                    { value: "skipInbox", label: "Archive" },
                    { value: "deleteIt", label: "Delete" },
                  ].map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => field.onChange(option.value)}
                      className={cn(
                        "rounded-lg px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer",
                        field.value === option.value
                          ? "bg-card text-ink shadow-xs"
                          : "text-muted hover:text-ink",
                      )}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              )}
            />
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <label className="flex items-center gap-2.5 rounded-xl border border-line bg-surface/60 px-3 py-2.5 text-sm cursor-pointer">
              <input
                type="checkbox"
                className="h-4 w-4 accent-brand rounded"
                {...register("markAsRead")}
              />
              <span>Mark as read</span>
            </label>
            <label className="flex items-center gap-2.5 rounded-xl border border-line bg-surface/60 px-3 py-2.5 text-sm cursor-pointer">
              <input
                type="checkbox"
                className="h-4 w-4 accent-brand rounded"
                {...register("star")}
              />
              <span>Star it</span>
            </label>
            <label className="flex items-center gap-2.5 rounded-xl border border-line bg-surface/60 px-3 py-2.5 text-sm cursor-pointer">
              <input
                type="checkbox"
                className="h-4 w-4 accent-brand rounded"
                {...register("notSpam")}
              />
              <span>Never Spam</span>
            </label>
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-ink">
              Importance
            </span>
            <Controller
              control={control}
              name="importance"
              render={({ field }) => (
                <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-subtle p-1">
                  {[
                    { value: "none", label: "Default" },
                    { value: "important", label: "Always" },
                    { value: "notImportant", label: "Never" },
                  ].map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => field.onChange(option.value)}
                      className={cn(
                        "rounded-lg px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer",
                        field.value === option.value
                          ? "bg-card text-ink shadow-xs"
                          : "text-muted hover:text-ink",
                      )}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              )}
            />
          </div>

          <div className="space-y-3 border-t border-line pt-3">
            <div className="space-y-1.5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <label className="flex items-center gap-2.5 text-sm sm:w-44 shrink-0 cursor-pointer">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-brand rounded"
                    disabled={customLabels.length === 0}
                    {...register("addLabel")}
                  />
                  <span className={cn(customLabels.length === 0 && "text-muted")}>
                    Apply label
                  </span>
                </label>
                <select
                  aria-label="Choose label"
                  disabled={!values.addLabel || customLabels.length === 0}
                  className={SELECT_CLASS}
                  {...register("labelId")}
                >
                  <option value="">
                    {customLabels.length === 0
                      ? "No custom labels found"
                      : "Select a label..."}
                  </option>
                  {customLabels.map((label) => (
                    <option key={label.id} value={label.id}>
                      {label.name}
                    </option>
                  ))}
                </select>
              </div>
              {errors.labelId?.message && (
                <p className="text-xs text-danger">{errors.labelId.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <label className="flex items-center gap-2.5 text-sm sm:w-44 shrink-0 cursor-pointer">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-brand rounded"
                    disabled={categories.length === 0}
                    {...register("categorize")}
                  />
                  <span className={cn(categories.length === 0 && "text-muted")}>
                    Categorize as
                  </span>
                </label>
                <select
                  aria-label="Choose category"
                  disabled={!values.categorize || categories.length === 0}
                  className={SELECT_CLASS}
                  {...register("categoryId")}
                >
                  <option value="">Select a category...</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {CATEGORY_ID_NAMES[
                        cat.id as keyof typeof CATEGORY_ID_NAMES
                      ] ?? cat.name}
                    </option>
                  ))}
                </select>
              </div>
              {errors.categoryId?.message && (
                <p className="text-xs text-danger">
                  {errors.categoryId.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <label className="flex items-center gap-2.5 text-sm sm:w-44 shrink-0 cursor-pointer">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-brand rounded"
                    disabled={forwardingAddresses.length === 0}
                    {...register("toForward")}
                  />
                  <span
                    className={cn(
                      forwardingAddresses.length === 0 && "text-muted",
                    )}
                  >
                    Forward to
                  </span>
                </label>
                <select
                  aria-label="Choose forwarding address"
                  disabled={
                    !values.toForward || forwardingAddresses.length === 0
                  }
                  className={SELECT_CLASS}
                  {...register("forwardEmail")}
                >
                  <option value="">
                    {forwardingAddresses.length === 0
                      ? "No verified forwarding addresses"
                      : "Select an address..."}
                  </option>
                  {forwardingAddresses.map((item) => (
                    <option
                      key={item.forwardingEmail}
                      value={item.forwardingEmail}
                    >
                      {item.forwardingEmail}
                    </option>
                  ))}
                </select>
              </div>
              {errors.forwardEmail?.message && (
                <p className="text-xs text-danger">
                  {errors.forwardEmail.message}
                </p>
              )}
            </div>
          </div>
        </div>
      </form>
    </Modal>
  );
}
