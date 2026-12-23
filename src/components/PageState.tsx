import { AlertCircle, LoaderCircle } from 'lucide-react';

export function PageState({ title, message, error = false, onRetry }: {
  title: string;
  message: string;
  error?: boolean;
  onRetry?: () => void;
}) {
  return (
    <div className="page-state">
      {error ? <AlertCircle size={28} strokeWidth={1.5} /> : <LoaderCircle className="spin" size={28} strokeWidth={1.5} />}
      <h1>{title}</h1>
      <p>{message}</p>
      {onRetry && <button className="button" onClick={onRetry}>Tekrar dene</button>}
    </div>
  );
}
