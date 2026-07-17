const API_BASE = "https://prim.iledefrance-mobilites.fr/marketplace";
const API_KEY = import.meta.env.VITE_PRIM_API_KEY || "";

// Saint-Gratien vers Bibliothèque François-Mitterrand (RER C)
const STOP_ID = import.meta.env.VITE_STOP_ID || "STIF:StopArea:SP:65305:";
const LINE_ID = import.meta.env.VITE_LINE_ID || "STIF:Line::C01727:";

export interface Departure {
  id: string;
  aimedDepartureTime: string;
  expectedDepartureTime: string;
  destination: string;
  platform: string | null;
  status: "onTime" | "delayed" | "cancelled" | "early" | "missed";
  delay: number;
  line: string;
  isRealTime: boolean;
}

export interface SIRIStopVisit {
  MonitoredVehicleJourney: {
    LineRef: string;
    DirectionRef?: string;
    PublishedLineName?: string;
    DestinationRef?: string;
    DestinationName?: string;
    MonitoredCall: {
      AimedDepartureTime: string;
      ExpectedDepartureTime?: string;
      DepartureStatus?: string;
      ArrivalPlatformName?: string;
      DeparturePlatformName?: string;
    };
  };
}

export interface SIRIResponse {
  Siri: {
    ServiceDelivery: {
      ResponseTimestamp: string;
      StopMonitoringDelivery: Array<{
        MonitoredStopVisit: SIRIStopVisit[];
      }>;
    };
  };
}

function parseSIRIResponse(data: SIRIResponse): Departure[] {
  const visits =
    data.Siri?.ServiceDelivery?.StopMonitoringDelivery?.[0]?.MonitoredStopVisit || [];

  return visits
    .map((visit, index): Departure => {
      const journey = visit.MonitoredVehicleJourney;
      const call = journey.MonitoredCall;

      const aimed = new Date(call.AimedDepartureTime);
      const expected = call.ExpectedDepartureTime
        ? new Date(call.ExpectedDepartureTime)
        : aimed;

      const delayMs = expected.getTime() - aimed.getTime();
      const delay = Math.round(delayMs / 60000);

      let status: Departure["status"] = "onTime";
      if (call.DepartureStatus === "cancelled") status = "cancelled";
      else if (call.DepartureStatus === "missed") status = "missed";
      else if (delay > 2) status = "delayed";
      else if (delay < -1) status = "early";

      return {
        id: `${journey.LineRef}-${index}-${call.AimedDepartureTime}`,
        aimedDepartureTime: call.AimedDepartureTime,
        expectedDepartureTime: call.ExpectedDepartureTime || call.AimedDepartureTime,
        destination: journey.DestinationName || "BnF",
        platform: call.DeparturePlatformName || call.ArrivalPlatformName || null,
        status,
        delay,
        line: journey.PublishedLineName || "C14",
        isRealTime: !!call.ExpectedDepartureTime,
      };
    })
    .filter((d) => d.destination.toLowerCase().includes("bibliothèque") || 
                   d.destination.toLowerCase().includes("françois-mitterrand") ||
                   d.destination.toLowerCase().includes("bnf"))
    .sort((a, b) => new Date(a.expectedDepartureTime).getTime() - new Date(b.expectedDepartureTime).getTime());
}

export async function fetchDepartures(): Promise<Departure[]> {
  const url = new URL(`${API_BASE}/stop-monitoring`);
  url.searchParams.set("MonitoringRef", STOP_ID);
  url.searchParams.set("LineRef", LINE_ID);

  const response = await fetch(url.toString(), {
    headers: {
      apiKey: API_KEY,
      Accept: "application/json",
    },
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) {
    throw new Error(`Erreur API: ${response.status} ${response.statusText}`);
  }

  const data: SIRIResponse = await response.json();
  return parseSIRIResponse(data);
}

export function formatTime(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleTimeString("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export function getMinutesUntil(dateStr: string): number {
  const now = new Date();
  const departure = new Date(dateStr);
  const diff = departure.getTime() - now.getTime();
  return Math.max(0, Math.ceil(diff / 60000));
}

export function getLeaveHomeTime(departureTime: string, walkTime: number = 8, margin: number = 2): string {
  const departure = new Date(departureTime);
  const leaveTime = new Date(departure.getTime() - (walkTime + margin) * 60000);
  return leaveTime.toLocaleTimeString("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export function getLeaveHomeMinutes(departureTime: string, walkTime: number = 8, margin: number = 2): number {
  const departure = new Date(departureTime);
  const now = new Date();
  const leaveTime = new Date(departure.getTime() - (walkTime + margin) * 60000);
  const diff = leaveTime.getTime() - now.getTime();
  return Math.max(0, Math.ceil(diff / 60000));
}