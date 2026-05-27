import { computeStatsData } from '../utils/stats/computeStatsData'

self.onmessage = (event) => {
  const { trades, initialCapital } = event.data ?? {}
  const stats = computeStatsData(trades ?? [], initialCapital ?? 0)
  self.postMessage(stats)
}
