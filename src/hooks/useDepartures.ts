import { useQuery } from "@tanstack/react-query";
import { fetchDepartures } from "~/lib/api";

export function useDepartures() {
  return useQuery({
    queryKey: ["departures", "saint-gratien-bnf"],
    queryFn: fetchDepartures,
    refetchInterval: 30000,
    refetchIntervalInBackground: true,
    staleTime: 25000,
    retry: 3,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
  });
}