import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface PaginationProps {
  page: number;
  pages: number;
  total: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  itemLabel: string;
  pageLabel: string;
  ofLabel: string;
  prevLabel: string;
  nextLabel: string;
}

export function Pagination({
  page,
  pages,
  total,
  pageSize,
  onPageChange,
  itemLabel,
  pageLabel,
  ofLabel,
  prevLabel,
  nextLabel,
}: PaginationProps) {
  if (total === 0) return null;

  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  const canPrev = page > 1;
  const canNext = page < pages;

  const windowSize = 2;
  const numbers: number[] = [];
  for (let index = 1; index <= pages; index += 1) {
    if (index === 1 || index === pages || (index >= page - windowSize && index <= page + windowSize)) {
      numbers.push(index);
    }
  }

  return (
    <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
      <p className="text-sm text-navy-500">
        {from}–{to} {ofLabel} {total} {itemLabel}
      </p>
      <nav className="flex items-center gap-1" aria-label={pageLabel}>
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={!canPrev}
          aria-label={prevLabel}
          className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-surface-300 bg-white text-navy-600 transition-colors hover:border-navy-300 hover:text-navy disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber"
        >
          <ChevronLeft aria-hidden="true" className="h-4 w-4" />
        </button>

        {numbers.map((number, index) => {
          const previous = numbers[index - 1];
          const gap = previous !== undefined && number - previous > 1;
          return (
            <span key={number} className="flex items-center gap-1">
              {gap ? <span className="px-1 text-navy-300">…</span> : null}
              <button
                type="button"
                onClick={() => onPageChange(number)}
                aria-current={number === page ? 'page' : undefined}
                className={[
                  'inline-flex h-9 min-w-9 items-center justify-center rounded-md border px-2 text-sm transition-colors',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber',
                  number === page
                    ? 'border-navy bg-navy text-white'
                    : 'border-surface-300 bg-white text-navy-600 hover:border-navy-300 hover:text-navy',
                ].join(' ')}
              >
                {number}
              </button>
            </span>
          );
        })}

        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={!canNext}
          aria-label={nextLabel}
          className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-surface-300 bg-white text-navy-600 transition-colors hover:border-navy-300 hover:text-navy disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber"
        >
          <ChevronRight aria-hidden="true" className="h-4 w-4" />
        </button>
      </nav>
    </div>
  );
}
