import { z } from 'zod';

export const PaginationSchema = z.object({
  page: z.number().int().positive().default(1),
  limit: z.number().int().positive().max(100).default(20),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

export type Pagination = z.infer<typeof PaginationSchema>;

export const PaginatedResponseSchema = <T extends z.ZodTypeAny>(itemSchema: T) =>
  z.object({
    items: z.array(itemSchema),
    total: z.number().int().nonnegative(),
    page: z.number().int().positive(),
    limit: z.number().int().positive(),
    totalPages: z.number().int().nonnegative(),
    hasNext: z.boolean(),
    hasPrev: z.boolean(),
  });

export type PaginatedResponse<T> = {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
};

export const TimeRangeSchema = z.enum([
  '1h',
  '6h',
  '12h',
  '24h',
  '7d',
  '30d',
  '90d',
  '1y',
]);

export type TimeRange = z.infer<typeof TimeRangeSchema>;

export const MetricDataPointSchema = z.object({
  timestamp: z.number(),
  value: z.number(),
  labels: z.record(z.string()).optional(),
});

export type MetricDataPoint = z.infer<typeof MetricDataPointSchema>;

export const TimeSeriesSchema = z.object({
  metric: z.string(),
  labels: z.record(z.string()),
  values: z.array(MetricDataPointSchema),
});

export type TimeSeries = z.infer<typeof TimeSeriesSchema>;

export const HealthStatusSchema = z.enum(['healthy', 'degraded', 'unhealthy', 'unknown']);

export type HealthStatus = z.infer<typeof HealthStatusSchema>;

export const BaseEntitySchema = z.object({
  id: z.string().uuid(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type BaseEntity = z.infer<typeof BaseEntitySchema>;

export const ErrorResponseSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.record(z.unknown()).optional(),
    timestamp: z.string().datetime(),
    requestId: z.string().uuid(),
  }),
});

export type ErrorResponse = z.infer<typeof ErrorResponseSchema>;

export const SuccessResponseSchema = <T extends z.ZodTypeAny>(dataSchema: T) =>
  z.object({
    success: z.literal(true),
    data: dataSchema,
    meta: z.record(z.unknown()).optional(),
  });

export type SuccessResponse<T> = {
  success: true;
  data: T;
  meta?: Record<string, unknown>;
};

export const ApiResponseSchema = <T extends z.ZodTypeAny>(dataSchema: T) =>
  z.union([SuccessResponseSchema(dataSchema), ErrorResponseSchema]);

export type ApiResponse<T> = SuccessResponse<T> | ErrorResponse;