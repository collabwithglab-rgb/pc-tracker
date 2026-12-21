import type { MetricValue } from '../types';

/**
 * Pure type-guard checking whether a telemetry metric value is available and populated.
 */
export function isMetricAvailable<T>(
  metric?: MetricValue<T> | null
): metric is MetricValue<T> & { value: T } {
  return (
    metric !== null &&
    metric !== undefined &&
    metric.availability === 'available' &&
    metric.value !== null &&
    metric.value !== undefined
  );
}
