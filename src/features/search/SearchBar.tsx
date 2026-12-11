import { useRef, type SubmitEvent } from 'react';
import { Link } from 'react-router';
import { BusFront, Search, X } from 'lucide-react';
import { Button } from '@shared/components/ui/Button';
import { buttonVariants } from '@shared/components/ui/button.styles';
import { Tooltip } from '@shared/components/ui/Tooltip';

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
  const inputRef = useRef<HTMLInputElement>(null);

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isLoading && query.trim()) onSubmit();
  }

  return (
    <form
      className="group/search [--primary:var(--search-action)] [--primary-foreground:var(--search-action-foreground)] [--primary-hover:var(--search-action-hover)] [--ring:var(--search-ring)] flex items-center gap-1.5 rounded-search-bar border border-search-border bg-search-surface p-1.5 text-search-foreground shadow-search-bar transition-[border-color,box-shadow] duration-[120ms] ease-out focus-within:border-2 focus-within:border-search-border-selected focus-within:p-1.25 focus-within:shadow-search-focus focus-within:ring-2 focus-within:ring-search-halo"
      onSubmit={handleSubmit}
      role="search"
    >
      <Tooltip content="홈으로 이동" align="start">
        <Link
          to="/"
          aria-label="Catch Bus 홈"
          className={buttonVariants({ variant: 'brand', size: 'icon-sm' })}
          onClick={onDismiss}
        >
          <BusFront size={17} aria-hidden />
        </Link>
      </Tooltip>
      <input
        className="min-w-0 flex-1 text-[13px] leading-[19px] font-medium caret-search-action outline-none placeholder:text-search-muted-foreground [&::-webkit-search-cancel-button]:appearance-none"
        ref={inputRef}
        aria-label="정류장명 또는 버스번호"
        aria-controls={resultsId}
        onChange={(event) => onQueryChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
          if (event.key === 'Escape') {
            event.preventDefault();
            onDismiss();
          }
        }}
        placeholder="정류장명 또는 버스 번호 검색"
        type="search"
        value={query}
      />
      {query && (
        <Button
          variant="tertiary"
          size="icon-xs"
          className="hidden text-search-muted-foreground hover:bg-search-clear-hover hover:text-search-foreground group-focus-within/search:inline-flex"
          type="button"
          aria-label="검색어 지우기"
          onClick={() => {
            onQueryChange('');
            inputRef.current?.focus();
          }}
        >
          <X size={16} aria-hidden />
        </Button>
      )}
      <Tooltip content="검색" shortcut="Enter">
        <Button
          variant="primary"
          size="icon-sm"
          type="submit"
          aria-label="검색"
          disabled={isLoading || !query.trim()}
          className="enabled:active:bg-search-action-pressed enabled:hover:ring-2 enabled:hover:ring-brand-accent/50"
        >
          <Search size={18} aria-hidden />
        </Button>
      </Tooltip>
    </form>
  );
}
