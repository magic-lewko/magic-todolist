/** How long the bar says "Koniec przerwy" before it goes away. */
const OVER_FOR_MS = 20_000;

/** The rest after a ticked set: counts down, buzzes at the end, then shows the end for a while. */
class RestTimer {
  end = $state<number | null>(null);
  now = $state(Date.now());
  /** The whole rest in seconds, for the progress line. */
  total = $state(0);
  #ticker: ReturnType<typeof setInterval> | undefined;
  #hide: ReturnType<typeof setTimeout> | undefined;

  /** Seconds left, rounded up; 0 once the rest is over. */
  get left(): number {
    return this.end === null ? 0 : Math.max(0, Math.ceil((this.end - this.now) / 1000));
  }

  get on(): boolean {
    return this.end !== null;
  }

  start(seconds: number): void {
    if (!seconds) return;
    this.now = Date.now();
    this.end = this.now + seconds * 1000;
    this.total = seconds;
    this.#run();
  }

  more(seconds: number): void {
    if (this.end === null) return;
    this.end += seconds * 1000;
    this.total += seconds;
  }

  stop(): void {
    this.#clear();
    this.end = null;
  }

  #run(): void {
    this.#clear();
    this.#ticker = setInterval(() => this.#tick(), 250);
  }

  #tick(): void {
    this.now = Date.now();
    if (this.left > 0) return;
    clearInterval(this.#ticker);
    navigator.vibrate?.([200, 100, 200]);
    this.#hide = setTimeout(() => this.stop(), OVER_FOR_MS);
  }

  #clear(): void {
    clearInterval(this.#ticker);
    clearTimeout(this.#hide);
  }
}

export const rest = new RestTimer();
