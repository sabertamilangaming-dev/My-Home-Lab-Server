export interface PromQueryRangeParams {
  query: string;
  start: string;
  end: string;
  step: string;
}

export interface PromQueryRangeResponse {
  status: 'success' | 'error';
  data: {
    resultType: 'matrix';
    result: PrometheusResult[];
  };
  error?: string;
}

interface PrometheusResult {
  metric: Record<string, string>;
  values: [number, string][];
}

function promTimestamp(date: Date | string | number): number {
  const d = typeof date === 'string' || typeof date === 'number' ? new Date(date) : date;
  return Math.floor(d.getTime() / 1000);
}

function buildLabelSelectors(selectors: Record<string, string>): string {
  const entries = Object.entries(selectors);
  if (entries.length === 0) return '';
  return '{' + entries.map(([k, v]) => `${k}="${v}"`).join(',') + '}';
}

export function buildCPUQuery(instance?: string, mode?: string): string {
  if (mode) {
    const sel = buildLabelSelectors({ ...(instance && { instance }), mode });
    return `rate(node_cpu_seconds_total${sel}[5m]) * 100`;
  }
  const sel = buildLabelSelectors({ ...(instance && { instance }), mode: 'idle' });
  const by = instance ? '' : ' by(instance)';
  return `100 - (avg${by}(rate(node_cpu_seconds_total${sel}[5m])) * 100)`;
}

export function buildMemoryQuery(instance?: string): string {
  const sel = buildLabelSelectors({ ...(instance && { instance }) });
  return `(1 - node_memory_MemAvailable_bytes${sel} / node_memory_MemTotal_bytes${sel}) * 100`;
}

export function buildDiskQuery(instance?: string, mountpoint?: string): string {
  const sel = buildLabelSelectors({
    ...(instance && { instance }),
    ...(mountpoint && { mountpoint }),
  });
  const selSize = buildLabelSelectors({
    ...(instance && { instance }),
    ...(mountpoint && { mountpoint }),
  });
  return `(1 - node_filesystem_avail_bytes${sel} / node_filesystem_size_bytes${selSize}) * 100`;
}

export function buildNetworkQuery(instance?: string, interfaceName?: string, direction: 'receive' | 'transmit' = 'receive'): string {
  const sel = buildLabelSelectors({
    ...(instance && { instance }),
    ...(interfaceName && { device: interfaceName }),
  });
  const rateDir = direction === 'receive' ? 'receive' : 'transmit';
  return `rate(node_network_${rateDir}_bytes_total${sel}[5m]) * 8`;
}

export function buildQueryRange(params: PromQueryRangeParams): string {
  const { query, start, end, step } = params;
  const s = promTimestamp(start);
  const e = promTimestamp(end);
  return `/api/v1/query_range?query=${encodeURIComponent(query)}&start=${s}&end=${e}&step=${step}`;
}

export function parseQueryRangeResponse(response: PromQueryRangeResponse): { timestamp: number; value: number }[] {
  if (response.status !== 'success' || !response.data?.result?.length) {
    return [];
  }
  const results: { timestamp: number; value: number }[] = [];
  for (const result of response.data.result) {
    for (const [timestamp, value] of result.values) {
      results.push({ timestamp, value: parseFloat(value) });
    }
  }
  results.sort((a, b) => a.timestamp - b.timestamp);
  return results;
}
