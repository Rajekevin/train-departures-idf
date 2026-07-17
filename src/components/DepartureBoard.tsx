import { useState, useEffect } from "react";
import { useDepartures } from "~/hooks/useDepartures";
import { useCountdown } from "~/hooks/useCountdown";
import { formatTime, getLeaveHomeMinutes, getLeaveHomeTime } from "~/lib/api";
import { Train, Clock, MapPin, AlertTriangle, Wifi, WifiOff, Maximize2, Footprints } from "lucide-react";
import { cn } from "~/lib/utils";
import { Link } from "@tanstack/react-router";

const WALK_TIME = 8;
const MARGIN = 2;

function StatusBadge({ status, delay }: { status: string; delay: number }) {
  const styles = {
    onTime: "text-board-success",
    delayed: "text-board-accent",
    cancelled: "text-board-alert",
    early: "text-board-success",
    missed: "text-board-alert",
  };

  const labels = {
    onTime: "À l'heure",
    delayed: delay > 0 ? `+${delay} min` : "Retard",
    cancelled: "Supprimé",
    early: "En avance",
    missed: "Parti",
  };

  return (
    <span className={cn("font-mono font-bold", styles[status as keyof typeof styles] || "text-white")}>
      {labels[status as keyof typeof labels] || status}
    </span>
  );
}

function NextTrainCard({ departure }: { departure: any }) {
  const minutes = useCountdown(departure.expectedDepartureTime);
  const leaveMinutes = getLeaveHomeMinutes(departure.expectedDepartureTime, WALK_TIME, MARGIN);

  return (
    <div className="mb-6 sm:mb-8 p-4 sm:p-6 border-2 border-board-accent rounded-lg bg-zinc-900/50">
      <div className="flex items-center gap-2 sm:gap-3 mb-3 sm:mb-4">
        <Train className="w-6 h-6 sm:w-8 sm:h-8 text-board-accent" />
        <span className="text-board-accent font-mono text-base sm:text-lg font-bold tracking-wider">
          PROCHAIN TRAIN
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
        <div className="text-center md:text-left">
          <div className="text-5xl sm:text-6xl md:text-7xl font-mono font-bold text-white tabular-nums">
            {formatTime(departure.expectedDepartureTime)}
          </div>
          <div className="text-board-accent text-lg sm:text-xl mt-2 font-mono">
            Départ dans {minutes} min
          </div>
        </div>

        <div className="flex flex-col justify-center items-center text-center">
          <div className="text-3xl sm:text-4xl font-mono font-bold text-white">
            Voie {departure.platform || "-"}
          </div>
          <div className="text-board-dim text-base sm:text-lg mt-1 font-mono">
            {departure.destination}
          </div>
        </div>

        <div className="flex flex-col justify-center items-center md:items-end">
          <StatusBadge status={departure.status} delay={departure.delay} />
          {departure.isRealTime && (
            <div className="text-board-success text-sm mt-2 font-mono flex items-center gap-1">
              <Wifi className="w-4 h-4" /> Temps réel
            </div>
          )}
        </div>
      </div>

      <div className="mt-4 sm:mt-6 pt-4 border-t border-zinc-800">
        <div className="flex items-start sm:items-center gap-2 text-white">
          <Footprints className="w-5 h-5 text-board-accent shrink-0 mt-0.5 sm:mt-0" />
          <span className="font-mono text-base sm:text-lg">
            Quittez votre domicile dans {leaveMinutes} minutes
          </span>
        </div>
        <div className="text-board-dim text-xs sm:text-sm mt-1 font-mono sm:ml-7">
          Temps de marche : {WALK_TIME} min · Marge : {MARGIN} min · Départ conseillé : {getLeaveHomeTime(departure.expectedDepartureTime, WALK_TIME, MARGIN)}
        </div>
      </div>
    </div>
  );
}

function DeparturesTable({ departures }: { departures: any[] }) {
  return (
    <>
      {/* Mobile: stacked cards, no horizontal scroll */}
      <div className="flex flex-col gap-2 md:hidden">
        {departures.map((departure, index) => (
          <div
            key={departure.id}
            className={cn(
              "flex items-center justify-between gap-3 py-3 px-4 rounded-lg border border-zinc-800",
              index === 0 && "bg-zinc-900/30"
            )}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-board-accent font-mono text-xl font-bold tabular-nums shrink-0">
                {formatTime(departure.expectedDepartureTime)}
              </span>
              {departure.delay > 0 && (
                <span className="text-board-dim font-mono text-xs line-through shrink-0">
                  {formatTime(departure.aimedDepartureTime)}
                </span>
              )}
              <span className="text-white font-mono text-sm truncate">
                {departure.destination}
              </span>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <span className="text-white font-mono text-lg font-bold">
                {departure.platform || "-"}
              </span>
              <StatusBadge status={departure.status} delay={departure.delay} />
            </div>
          </div>
        ))}
      </div>

      {/* Desktop: full table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b-2 border-zinc-700">
              <th className="text-left py-4 px-4 text-board-dim font-mono text-sm uppercase tracking-wider">
                Heure
              </th>
              <th className="text-left py-4 px-4 text-board-dim font-mono text-sm uppercase tracking-wider">
                Destination
              </th>
              <th className="text-center py-4 px-4 text-board-dim font-mono text-sm uppercase tracking-wider">
                Voie
              </th>
              <th className="text-right py-4 px-4 text-board-dim font-mono text-sm uppercase tracking-wider">
                État
              </th>
            </tr>
          </thead>
          <tbody>
            {departures.map((departure, index) => (
              <tr
                key={departure.id}
                className={cn(
                  "border-b border-zinc-800 transition-all duration-300 hover:bg-zinc-900/50",
                  index === 0 && "bg-zinc-900/30"
                )}
              >
                <td className="py-4 px-4">
                  <div className="flex items-center gap-2">
                    <span className="text-board-accent font-mono text-2xl font-bold tabular-nums">
                      {formatTime(departure.expectedDepartureTime)}
                    </span>
                    {departure.delay > 0 && (
                      <span className="text-board-dim font-mono text-sm line-through">
                        {formatTime(departure.aimedDepartureTime)}
                      </span>
                    )}
                  </div>
                </td>
                <td className="py-4 px-4">
                  <span className="text-white font-mono text-lg">
                    {departure.destination}
                  </span>
                </td>
                <td className="py-4 px-4 text-center">
                  <span className="text-white font-mono text-2xl font-bold">
                    {departure.platform || "-"}
                  </span>
                </td>
                <td className="py-4 px-4 text-right">
                  <StatusBadge status={departure.status} delay={departure.delay} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export function DepartureBoard() {
  const { data: departures, isLoading, isError, error, isFetching } = useDepartures();
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-board-bg flex items-center justify-center">
        <div className="text-center">
          <Train className="w-16 h-16 text-board-accent animate-pulse mx-auto mb-4" />
          <p className="text-white font-mono text-xl">Chargement des départs...</p>
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="min-h-screen bg-board-bg flex items-center justify-center p-4">
        <div className="text-center max-w-md">
          <AlertTriangle className="w-16 h-16 text-board-alert mx-auto mb-4" />
          <h2 className="text-white font-mono text-2xl font-bold mb-2">Erreur de connexion</h2>
          <p className="text-board-dim font-mono mb-4">
            {error instanceof Error ? error.message : "Impossible de récupérer les données"}
          </p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-3 bg-board-accent text-black font-mono font-bold rounded hover:bg-yellow-400 transition-colors"
          >
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  const nextDeparture = departures?.[0];
  const otherDepartures = departures?.slice(1) || [];

  return (
    <div className="min-h-screen bg-board-bg text-white p-4 md:p-8">
      <div className="max-w-5xl mx-auto">
        <header className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <MapPin className="w-6 h-6 text-board-accent" />
              <h1 className="text-3xl md:text-4xl font-mono font-bold text-white">
                Saint-Gratien
              </h1>
            </div>
            <p className="text-board-dim font-mono text-lg flex items-center gap-2">
              <Train className="w-5 h-5" />
              Direction Bibliothèque François-Mitterrand
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-3xl font-mono font-bold text-white tabular-nums">
                {currentTime.toLocaleTimeString("fr-FR", { hour12: false })}
              </div>
              <div className="text-board-dim text-sm font-mono">
                {currentTime.toLocaleDateString("fr-FR", { 
                  weekday: "long", 
                  day: "numeric", 
                  month: "long" 
                })}
              </div>
            </div>
            <Link
              to="/screen"
              className="p-3 bg-zinc-800 rounded-lg hover:bg-zinc-700 transition-colors"
              title="Mode écran de gare"
            >
              <Maximize2 className="w-6 h-6 text-board-accent" />
            </Link>
          </div>
        </header>

        <div className="flex items-center gap-2 mb-4 text-sm font-mono">
          {isFetching ? (
            <span className="text-board-accent flex items-center gap-1">
              <Clock className="w-4 h-4 animate-spin" /> Actualisation...
            </span>
          ) : (
            <span className="text-board-success flex items-center gap-1">
              <Wifi className="w-4 h-4" /> Données temps réel
            </span>
          )}
          <span className="text-board-dim">· Mise à jour toutes les 30s</span>
        </div>

        {nextDeparture && <NextTrainCard departure={nextDeparture} />}

        <div className="mt-8">
          <h2 className="text-board-dim font-mono text-sm uppercase tracking-wider mb-4">
            Départs suivants
          </h2>
          {otherDepartures.length > 0 ? (
            <DeparturesTable departures={otherDepartures} />
          ) : (
            <p className="text-board-dim font-mono text-center py-8">
              Aucun autre départ prévu
            </p>
          )}
        </div>

        <footer className="mt-12 pt-6 border-t border-zinc-800 text-center text-board-dim text-sm font-mono">
          <p>Données fournies par Île-de-France Mobilités (PRIM)</p>
          <p className="mt-1">Actualisation automatique · {new Date().getFullYear()}</p>
        </footer>
      </div>
    </div>
  );
}