import { useState, useEffect } from "react";

export function useCountdown(targetDate: string): number {
  const [minutes, setMinutes] = useState(() => {
    const now = new Date();
    const target = new Date(targetDate);
    return Math.max(0, Math.ceil((target.getTime() - now.getTime()) / 60000));
  });

  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      const target = new Date(targetDate);
      const diff = target.getTime() - now.getTime();
      setMinutes(Math.max(0, Math.ceil(diff / 60000)));
    }, 1000);

    return () => clearInterval(interval);
  }, [targetDate]);

  return minutes;
}