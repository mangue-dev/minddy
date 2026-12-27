import { HugeiconsIcon } from "@hugeicons/react";
import { Refresh01Icon } from "@hugeicons/core-free-icons";
import { RecoveryScreen } from "@/components/recovery-screen";
import { Button } from "@/components/ui/button";

type ServerUnavailableStateProps = {
  description: string;
  retryLabel: string;
  title: string;
} & (
  | { onRetry: () => void; retryHref?: never }
  | { onRetry?: never; retryHref: string }
);

/** Full-screen recovery state used when the application backend is unreachable. */
export function ServerUnavailableState({
  description,
  onRetry,
  retryHref,
  retryLabel,
  title,
}: ServerUnavailableStateProps) {
  const buttonContent = (
    <>
      <HugeiconsIcon icon={Refresh01Icon} data-icon="inline-start" aria-hidden />
      {retryLabel}
    </>
  );

  return (
    <RecoveryScreen
      placement="screen"
      title={title}
      description={description}
      actions={onRetry ? (
        <Button type="button" onClick={onRetry}>{buttonContent}</Button>
      ) : (
        <Button asChild>
          <a href={retryHref}>{buttonContent}</a>
        </Button>
      )}
    />
  );
}
