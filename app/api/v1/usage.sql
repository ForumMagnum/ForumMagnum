WITH calls AS (
  SELECT timestamp, environment, event->>'forumType' AS site, event->>'transport' AS transport,
         event->>'agent' AS label, event->>'userId' AS verified_user, event->>'clientId' AS oauth_client,
         event->>'operation' AS operation, event->>'runId' AS run, event->>'requestId' AS request,
         (event->>'items')::int AS items, (event->>'completed')::int AS successes,
         (event->>'retryAttempt')::int AS retry, (event->>'bytes')::int AS bytes,
         (event->>'elapsedMs')::int AS elapsed_ms, event->'outcomes' AS outcomes, event->'modes' AS modes,
         (event#>>'{backendWork,sql,ms}')::int AS sql_ms, (event#>>'{backendWork,vector,ms}')::int AS vector_ms,
         (event#>>'{backendWork,elastic,ms}')::int AS elastic_ms, (event#>>'{backendWork,embedding,ms}')::int AS embedding_ms
  FROM raw
  WHERE event_type = 'researchApiCall' AND timestamp >= :'start_at'::timestamptz AND timestamp < :'end_at'::timestamptz
)
SELECT environment, site, transport, label, verified_user, oauth_client, operation,
       CASE WHEN :'detail' IN ('run', 'request') THEN run END AS run_id,
       CASE WHEN :'detail' = 'request' THEN request END AS request_id,
       min(timestamp) AS first_seen, max(timestamp) AS last_seen,
       count(*) AS requests, sum(items) AS requested, sum(successes) AS succeeded,
       count(*) FILTER (WHERE retry > 0) AS retries,
       count(*) FILTER (WHERE modes::jsonb ? 'semantic') AS semantic_requests,
       count(*) FILTER (WHERE modes::jsonb ? 'hybrid') AS hybrid_requests,
       count(*) FILTER (WHERE outcomes::jsonb ? 'error') AS failed_requests,
       count(*) FILTER (WHERE outcomes::jsonb ? 'timeout') AS timed_out_requests,
       count(*) FILTER (WHERE outcomes::jsonb ? 'deferred') AS deferred_requests,
       count(*) FILTER (WHERE items = 0) AS rejected_requests,
       sum(bytes) AS bytes, max(elapsed_ms) AS slowest_ms, sum(sql_ms) AS sql_ms, sum(vector_ms) AS vector_ms,
       sum(elastic_ms) AS elastic_ms, sum(embedding_ms) AS embedding_ms,
       sum(coalesce(sql_ms, 0) + coalesce(vector_ms, 0) + coalesce(elastic_ms, 0) + coalesce(embedding_ms, 0)) AS backend_ms
FROM calls
GROUP BY 1,2,3,4,5,6,7,8,9
ORDER BY backend_ms DESC, requested DESC;
