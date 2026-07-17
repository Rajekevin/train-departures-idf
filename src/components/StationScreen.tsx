import { useDepartures } from "~/hooks/useDepartures";
import { useCountdown } from "~/hooks/useCountdown";
import { formatTime, getMinutesUntil } from "~/lib/api";
import { Train, AlertTriangle, Wifi, ArrowLeft } from "lucide-react";
import { cn } from "~/lib/utils";
import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";

function BigCountdown({ time }: { time: string }) {
  const minutes = useCountdown(time);

  return (
    <span className={cn(
      "tabular-nums",
      minutes <= 5 ? "text-board-alert" : "text-board-accent"
    )}>
      {minutes}
    </span>
  );
}

export function StationScreen() {
  const { data: departures, isLoading, isError } = useDepartures();
  const [blink, setBlink] = useState(true);

  useEffect(() => {
    const interval = setInterval(() => setBlink((b) => !b), 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const enterFullscreen = () => {
      if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
    };
    enterFullscreen();

    return () => {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    };
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-board-bg flex items-center justify-center">
        <Train className="w-32 h-32 text-board-accent animate-pulse" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="min-h-screen bg-board-bg flex items-center justify-center flex-col gap-4">
        <AlertTriangle className="w-24 h-24 text-board-alert" />
        <p className="text-4xl font-mono text-white">Erreur de connexion</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-board-bg text-white p-8 md:p-16 flex flex-col">
      <div className="flex items-center justify-between mb-12">
        <div className="flex items-center gap-6">
          <Link to="/" className="p-4 bg-zinc-800 rounded-lg hover:bg-zinc-700 transition-colors">
            <ArrowLeft className="w-8 h-8 text-board-accent" />
          </Link>
          <div>
            <h1 className="text-4xl md:text-6xl font-mono font-bold text-white">
              Saint-Gratien
            </h1>
            <p className="text-2xl md:text-3xl font-mono text-board-dim mt-2">
              → Bibliothèque François-Mitterrand
            </p>
          </div>
        </div>
        <div className="text-right">
          <div className="text-4xl md:text-6xl font-mono font-bold text-white tabular-nums">
            {new Date().toLocaleTimeString("fr-FR", { hour12: false })}
          </div>
          <div className="flex items-center justify-end gap-2 mt-2">
            <Wifi className="w-6 h-6 text-board-success" />
            <span className="text-xl font-mono text-board-dim">Temps réel</span>
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col justify-center gap-8">
        {departures?.slice(0, 4).map((departure, index) => (
          <div
            key={departure.id}
            className={cn(
              "flex items-center justify-between p-8 rounded-2xl border-2 transition-all",
              index === 0 
                ? "border-board-accent bg-zinc-900/50" 
                : "border-zinc-700 bg-zinc-900/20"
            )}
          >
            <div className="flex items-center gap-8">
              <div className={cn(
                "w-4 h-4 rounded-full",
                index === 0 && blink ? "bg-board-accent" : "bg-zinc-600"
              )} />
              <div>
                <div className="text-6xl md:text-8xl font-mono font-bold text-board-accent tabular-nums">
                  {formatTime(departure.expectedDepartureTime)}
                </div>
                {departure.delay > 0 && (
                  <div className="text-2xl md:text-3xl font-mono text-board-dim line-through mt-1">
                    {formatTime(departure.aimedDepartureTime)}
                  </div>
                )}
              </div>
            </div>

            <div className="text-center">
              <div className="text-4xl md:text-6xl font-mono font-bold text-white">
                {departure.destination}
              </div>
              <div className="text-2xl md:text-3xl font-mono text-board-dim mt-2">
                Voie {departure.platform || "-"}
              </div>
            </div>

            <div className="text-right">
              {index === 0 ? (
                <div className="text-6xl md:text-8xl font-mono font-bold">
                  <BigCountdown time={departure.expectedDepartureTime} />
                  <span className="text-3xl md:text-4xl text-board-dim ml-2">min</span>
                </div>
              ) : (
                <div className="text-4xl md:text-6xl font-mono font-bold text-white">
                  {getMinutesUntil(departure.expectedDepartureTime)} min
                </div>
              )}
              <div className={cn(
                "text-2xl md:text-3xl font-mono font-bold mt-2",
                departure.status === "onTime" && "text-board-success",
                departure.status === "delayed" && "text-board-accent",
                departure.status === "cancelled" && "text-board-alert"
              )}>
                {departure.status === "onTime" && "À l'heure"}
                {departure.status === "delayed" && `+${departure.delay} min`}
                {departure.status === "cancelled" && "SUPPRIMÉ"}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 text-center">
        <p className="text-2xl font-mono text-board-dim">
          Données Île-de-France Mobilités · Actualisation temps réel
        </p>
      </div>
    </div>
  );
}