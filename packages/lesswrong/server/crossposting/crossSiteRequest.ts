import type { ForumTypeString } from "@/lib/instanceSettings";
import { ZodType, z } from "zod"
import { FMCrosspostRoute } from "@/lib/fmCrosspost/routes"
import { combineUrls } from "@/lib/vulcan-lib/utils.ts";
import { fmCrosspostBaseUrlSetting, fmCrosspostSiteNameSetting } from "@/lib/instanceSettings";
import { crosspostUserAgent } from "@/lib/apollo/constants";
import { fmCrosspostTimeoutMs } from "../databaseSettings";
import {
  ApiError,
  TOS_NOT_ACCEPTED_ERROR,
  TOS_NOT_ACCEPTED_REMOTE_ERROR,
} from "@/server/fmCrosspost/errors";

/**
 * The other site's crosspost routes always respond with JSON, including when
 * they fail. Anything else was produced by something in front of them (e.g. a
 * firewall challenge or an error page from the host), so report it as a failure
 * of the cross-site request rather than as a JSON parse error.
 */
const parseCrossSiteResponseBody = async (
  response: Response,
  onErrorMessage: string,
  forumType: ForumTypeString,
) => {
  const responseText = await response.text();
  try {
    return JSON.parse(responseText);
  } catch {
    // eslint-disable-next-line no-console
    console.error("Cross-site request returned a non-JSON response:", {
      url: response.url,
      status: response.status,
      body: responseText.slice(0, 500),
    });
    const siteName = fmCrosspostSiteNameSetting.get(forumType);
    throw new ApiError(500, `${onErrorMessage}: ${siteName} returned an unexpected response (HTTP ${response.status})`);
  }
}

export const makeV2CrossSiteRequest = async <
  RequestSchema extends ZodType,
  ResponseSchema extends ZodType,
  RequestData extends z.infer<RequestSchema>,
>(
  route: FMCrosspostRoute<RequestSchema, ResponseSchema, RequestData>,
  body: RequestData,
  onErrorMessage: string,
  forumType: ForumTypeString,
) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(
    () => controller.abort(),
    fmCrosspostTimeoutMs,
  );

  const url = combineUrls(fmCrosspostBaseUrlSetting.get(forumType) ?? "", route.getPath());

  let result: Response;
  try {
    result = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": crosspostUserAgent,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (e) {
    clearTimeout(timeoutId);

    if (e.name === "AbortError") {
      throw new ApiError(500, "Crosspost request timed out");
    }

    if (e.cause?.code === "ECONNREFUSED" && e.cause?.port === 4000) {
      // We're testing locally, and the x-post server isn't running
      // eslint-disable-next-line no-console
      console.warn("Dev crosspost server is not running");
      return {} as z.infer<ResponseSchema>;
    } else {
      throw new Error("Failed to make cross-site request", {cause: e});
    }
  }

  clearTimeout(timeoutId);

  const rawBody = await parseCrossSiteResponseBody(result, onErrorMessage, forumType);
  const parsedBody = route.getResponseSchema().safeParse(rawBody);
  if (!parsedBody.success || parsedBody.error) {
    // eslint-disable-next-line no-console
    console.error("Cross-site request failed:", rawBody);
    const errorMessage =
      "error" in rawBody && rawBody.error === TOS_NOT_ACCEPTED_ERROR
        ? TOS_NOT_ACCEPTED_REMOTE_ERROR
        : onErrorMessage;
    throw new ApiError(500, errorMessage);
  }
  return parsedBody.data;
}
