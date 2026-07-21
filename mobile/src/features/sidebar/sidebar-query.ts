import { useQuery } from '@tanstack/react-query';
import { fetchSidebar } from '@/api/sidebar';

export const sidebarQueryKey = ['sidebar'] as const;

export function useSidebar(enabled: boolean) {
  return useQuery({
    queryKey: sidebarQueryKey,
    queryFn: ({ signal }) => fetchSidebar(signal),
    enabled,
    staleTime: 5 * 60_000,
  });
}
