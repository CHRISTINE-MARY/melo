import { Button } from "./Button";

export function ErrorMessage({
  error,
  onRetry,
  title = "Something went wrong",
  compact = false,
}: {
  error: unknown;
  onRetry?: () => void;
  title?: string;
  compact?: boolean;
}) {
  const message = error instanceof Error ? error.message : typeof error === "string" ? error : "Unexpected error.";
  return (
    <div
      role="alert"
      className={`flex flex-wrap items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 text-red-800 ${compact ? "px-3 py-2 text-sm" : "px-4 py-3"}`}
    >
      <div className="min-w-0">
        {!compact && <p className="font-medium">{title}</p>}
        <p className={compact ? "" : "mt-0.5 text-sm"}>{message}</p>
      </div>
      {onRetry && (
        <Button variant="danger" size="sm" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}
