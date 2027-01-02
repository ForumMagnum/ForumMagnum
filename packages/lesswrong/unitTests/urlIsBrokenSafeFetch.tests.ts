import { urlIsBroken } from "@/server/scripts/utils";

describe("urlIsBroken", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("rejects a loopback URL before making a request", async () => {
    const fetchSpy = jest.spyOn(globalThis, "fetch").mockResolvedValue({ status: 200 } as Response);

    await expect(urlIsBroken("http://127.0.0.1/")).resolves.toBe(true);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
