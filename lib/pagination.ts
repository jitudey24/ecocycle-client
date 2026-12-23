"use client";

import { useEffect, useState } from "react";

export const FIXED_PAGE_LIMIT = 10;

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export const INITIAL_PAGINATION: PaginationMeta = {
  page: 1,
  limit: FIXED_PAGE_LIMIT,
  total: 0,
  totalPages: 1,
};

export function useDebouncedValue<T>(value: T, delayMs = 350): T {
  const [debounced, setDebounced] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebounced(value);
    }, delayMs);

    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
