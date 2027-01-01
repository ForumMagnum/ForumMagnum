import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Link } from "../lib/reactRouterWrapper";

jest.mock("../lib/analyticsEvents", () => ({
  useTracking: () => ({ captureEvent: () => undefined }),
}));

jest.mock("../lib/routeUtil", () => ({
  useLocation: () => ({ pathname: "/", query: {}, hash: "" }),
  useNavigate: () => () => undefined,
  usePrefetchRoute: () => () => undefined,
}));

describe("Link destination validation", () => {
  it.each([
    "http://",
    "https://",
    "HTTP://",
    "HTTPS://",
  ])("does not render a link for malformed HTTP URL %s", (to) => {
    const markup = renderToStaticMarkup(<Link to={to}>Destination</Link>);

    expect(markup).toBe("<span>Broken Link</span>");
  });

  it("keeps valid offsite HTTP URLs as links", () => {
    const markup = renderToStaticMarkup(<Link to="https://localhost/path">Destination</Link>);

    expect(markup).toBe('<a href="https://localhost/path">Destination</a>');
  });
});
