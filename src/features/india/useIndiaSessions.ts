import { useQuery } from '@tanstack/react-query';
import { indiaApi } from './api';

/** One shared, slowly refreshed copy of the published NSE schedule. */
export function useIndiaSessions() {
  return useQuery({
    queryKey: ['india', 'sessions'],
    queryFn: indiaApi.sessions,
    staleTime: 30_000,
    refetchInterval: 60_000,
  });
}
