interface StatusMessageProps {
  message: string;
}

export function LoadingState({ message }: StatusMessageProps) {
  return <div className="status-card">{message}</div>;
}

export function EmptyState({ message }: StatusMessageProps) {
  return <div className="status-card">{message}</div>;
}

export function ErrorState({ message }: StatusMessageProps) {
  return <div className="status-card status-card-error">{message}</div>;
}
