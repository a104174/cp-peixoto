const hourInSwitzerland = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  hourCycle: "h23",
  timeZone: "Europe/Zurich",
});

/** Greeting for the time of day where the company works, in two words. */
export function getGreeting(now: Date = new Date()): readonly [string, string] {
  const hour = Number(hourInSwitzerland.format(now));
  if (hour >= 6 && hour < 12) return ["Bom", "dia"];
  if (hour >= 12 && hour < 20) return ["Boa", "tarde"];
  return ["Boa", "noite"];
}
