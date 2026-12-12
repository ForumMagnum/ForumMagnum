const mockNone = jest.fn(async () => undefined);
const mockGetAnalyticsConnection = jest.fn();
const mockInsertAndCache = jest.fn(async (..._args: unknown[]) => undefined);
const mockConstructQuery = jest.fn((...args: unknown[]) => args[0]);
const pendingTasks: Promise<unknown>[] = [];

jest.mock("../server/analytics/postgresConnection", () => ({
  getAnalyticsConnection: () => mockGetAnalyticsConnection(),
  getPgPromiseLib: () => ({
    helpers: {
      insert: jest.fn((values: unknown) => values),
    },
  }),
}));

jest.mock("@/server/perfMetricsWriter/perfMetricsWriter", () => ({
  insertAndCacheNormalizedDataInBatch: (...args: unknown[]) => mockInsertAndCache(...args),
  constructPerfMetricBatchInsertQuery: (...args: unknown[]) => mockConstructQuery(...args),
  perfMetricsColumnSet: {},
}));

jest.mock("../server/utils/backgroundTask", () => ({
  backgroundTask: (p: Promise<unknown>) => {
    pendingTasks.push(p);
    return p;
  },
}));

import { performanceMetricLoggingBatchSize } from "@/lib/instanceSettings";
import { queuePerfMetric } from "../server/perfMetricsQueue";

const makeMetric = (n: number): PerfMetric => ({
  trace_id: `trace-${n}`,
  op_type: "request",
  op_name: "test",
  started_at: new Date(0),
  ended_at: new Date(1),
});

describe("perfMetricsQueue", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    pendingTasks.length = 0;
  });

  it("drops metrics instead of accumulating indefinitely when analytics connection is unavailable", async () => {
    const batchSize = performanceMetricLoggingBatchSize.get("LessWrong");
    mockGetAnalyticsConnection.mockReturnValue(null);

    for (let i = 0; i < batchSize + 5; i++) {
      queuePerfMetric(makeMetric(i), "LessWrong");
    }
    await Promise.all(pendingTasks.splice(0));
    expect(mockInsertAndCache).not.toHaveBeenCalled();

    mockGetAnalyticsConnection.mockReturnValue({ none: mockNone });
    for (let i = 0; i < batchSize; i++) {
      queuePerfMetric(makeMetric(1000 + i), "LessWrong");
    }
    await Promise.all(pendingTasks.splice(0));

    expect(mockInsertAndCache).toHaveBeenCalledTimes(1);
    expect((mockInsertAndCache.mock.calls[0] as unknown[])[0]).toHaveLength(batchSize);
  });
});
