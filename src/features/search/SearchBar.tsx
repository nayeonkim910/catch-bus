import type { SubmitEvent } from 'react';
import { Search } from 'lucide-react';
import { Button } from '@shared/components/ui/Button';

type SearchBarProps = {
  query: string;
  isLoading: boolean;
  resultsId?: string;
  onQueryChange: (query: string) => void;
  onSubmit: () => void;
  onDismiss: () => void;
};

export function SearchBar({
  query,
  isLoading,
  resultsId,
  onQueryChange,
  onSubmit,
  onDismiss,
}: SearchBarProps) {
  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit();
  }

  return (
    <form
      className="flex h-10.5 items-center gap-2 rounded-xl border border-input bg-card px-3 text-foreground shadow-sm focus-within:border-primary focus-within:ring-2 focus-within:ring-ring/20 sm:h-11 sm:px-4 lg:h-12"
      onSubmit={handleSubmit}
      role="search"
    >
      <Search className="size-5 shrink-0" aria-hidden />
      <input
        aria-label="정류장명 또는 버스번호"
        aria-controls={resultsId}
        className="min-w-0 flex-1 bg-transparent text-[13px] text-foreground outline-none placeholder:text-muted-foreground sm:text-base"
        onChange={(event) => onQueryChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') onDismiss();
        }}
        placeholder="정류장명 또는 버스번호"
        type="search"
        value={query}
      />
      <Button
        variant="primary"
        size="sm"
        className="shrink-0"
        disabled={isLoading || !query.trim()}
        type="submit"
      >
        검색
      </Button>
    </form>
  );
}
