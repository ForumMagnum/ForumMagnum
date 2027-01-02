import { PassThrough } from "node:stream";
import { v2 as cloudinaryV2, type UploadApiErrorResponse, type UploadApiOptions, type UploadApiResponse } from "cloudinary";
import * as fetchPublicUrlModule from "@/server/utils/fetchPublicUrl";
import { Images } from "@/server/collections/images/collection";
import { convertImagesInHTML, moveImageToCloudinary } from "@/server/scripts/convertImagesToCloudinary";

jest.mock("cloudinary", () => ({
  __esModule: true,
  v2: {
    uploader: {
      upload: jest.fn(),
      upload_stream: jest.fn(),
    },
    url: jest.fn(),
  },
}));

jest.mock("@/server/utils/fetchPublicUrl", () => ({
  ...jest.requireActual<typeof import("@/server/utils/fetchPublicUrl")>("@/server/utils/fetchPublicUrl"),
  fetchPublicUrl: jest.fn(),
}));

const uploadResponse = {
  resource_type: "image",
  public_id: "mirrored-image",
  secure_url: "https://res.cloudinary.com/lesswrong-2-0/image/upload/mirrored-image",
} as UploadApiResponse;

const originalApiKey = process.env.private_cloudinaryApiKey;
const originalApiSecret = process.env.private_cloudinaryApiSecret;

describe("Cloudinary remote URL uploads", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.private_cloudinaryApiKey = "unit-test-api-key";
    process.env.private_cloudinaryApiSecret = "unit-test-api-secret";
    jest.spyOn(Images, "findOne").mockResolvedValue(null);
    jest.spyOn(Images, "rawInsert").mockResolvedValue("image-id");
    (cloudinaryV2.uploader.upload as jest.MockedFunction<typeof cloudinaryV2.uploader.upload>)
      .mockResolvedValue(uploadResponse);
    (cloudinaryV2.url as jest.MockedFunction<typeof cloudinaryV2.url>)
      .mockReturnValue(uploadResponse.secure_url);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    if (originalApiKey === undefined) {
      delete process.env.private_cloudinaryApiKey;
    } else {
      process.env.private_cloudinaryApiKey = originalApiKey;
    }
    if (originalApiSecret === undefined) {
      delete process.env.private_cloudinaryApiSecret;
    } else {
      process.env.private_cloudinaryApiSecret = originalApiSecret;
    }
  });

  it("rejects private network URLs before forwarding them to Cloudinary", async () => {
    await expect(moveImageToCloudinary({
      oldUrl: "http://169.254.169.254/latest/meta-data/",
      originDocumentId: "post-id",
    })).rejects.toThrow("URL hostname is not a public IP address");

    expect(cloudinaryV2.uploader.upload).not.toHaveBeenCalled();
    expect(cloudinaryV2.uploader.upload_stream).not.toHaveBeenCalled();
  });

  it("rejects oversized data URIs before decoding or forwarding them to Cloudinary", async () => {
    const maxEncodedDataLength = Math.ceil(100_000_000 / 3) * 4;
    const oldUrl = `data:image/png;base64,${"A".repeat(maxEncodedDataLength + 4)}`;

    await expect(moveImageToCloudinary({ oldUrl, originDocumentId: "post-id" }))
      .rejects.toThrow("Public media exceeds the 100 MB Cloudinary upload limit");

    expect(cloudinaryV2.uploader.upload).not.toHaveBeenCalled();
    expect(cloudinaryV2.uploader.upload_stream).not.toHaveBeenCalled();
  });

  it("rejects private network video URLs before forwarding them to Cloudinary", async () => {
    const url = "http://169.254.169.254/latest/meta-data/";
    const fetchPublicUrl = fetchPublicUrlModule.fetchPublicUrl as jest.MockedFunction<typeof fetchPublicUrlModule.fetchPublicUrl>;
    fetchPublicUrl.mockImplementation(async (candidateUrl) => {
      fetchPublicUrlModule.parsePublicHttpUrl(candidateUrl);
      return new Response(Buffer.from("video bytes")) as unknown as Awaited<ReturnType<typeof fetchPublicUrlModule.fetchPublicUrl>>;
    });
    jest.spyOn(console, "error").mockImplementation(() => {});

    const result = await convertImagesInHTML(`<video><source src="${url}"></video>`, "post-id");

    expect(result.failedUrls).toContain(url);
    expect(fetchPublicUrl).toHaveBeenCalledWith(url, { signal: expect.any(AbortSignal) });
    expect(cloudinaryV2.uploader.upload).not.toHaveBeenCalled();
    expect(cloudinaryV2.uploader.upload_stream).not.toHaveBeenCalled();
  });

  it("stops a public media stream that exceeds the Cloudinary upload size limit", async () => {
    const url = "https://videos.example.com/large.mp4";
    const maxAllowedUploadBytes = 100_000_000;
    const response = new Response(Buffer.alloc(maxAllowedUploadBytes + 1));
    expect(response.headers.has("content-length")).toBe(false);
    const fetchPublicUrl = fetchPublicUrlModule.fetchPublicUrl as jest.MockedFunction<typeof fetchPublicUrlModule.fetchPublicUrl>;
    fetchPublicUrl.mockResolvedValue(
      response as unknown as Awaited<ReturnType<typeof fetchPublicUrlModule.fetchPublicUrl>>,
    );
    const uploadStream = cloudinaryV2.uploader.upload_stream as jest.Mock;
    uploadStream.mockImplementation(() => new PassThrough());
    jest.spyOn(console, "error").mockImplementation(() => {});

    const result = await convertImagesInHTML(`<video><source src="${url}"></video>`, "post-id");

    expect(result.failedUrls).toContain(url);
    expect(uploadStream).toHaveBeenCalledTimes(1);
    expect(cloudinaryV2.uploader.upload).not.toHaveBeenCalled();
  });

  it("downloads public URLs through the public-only fetcher and uploads the stream", async () => {
    const url = "https://images.example.com/photo.png";
    const fetchPublicUrl = fetchPublicUrlModule.fetchPublicUrl as jest.MockedFunction<typeof fetchPublicUrlModule.fetchPublicUrl>;
    fetchPublicUrl.mockResolvedValue(
      new Response(Buffer.from("image bytes")) as unknown as Awaited<ReturnType<typeof fetchPublicUrlModule.fetchPublicUrl>>,
    );
    const uploadStream = cloudinaryV2.uploader.upload_stream as jest.Mock;
    uploadStream.mockImplementation((_options: UploadApiOptions, callback?: (error?: UploadApiErrorResponse, result?: UploadApiResponse) => void) => {
      const stream = new PassThrough();
      stream.on("finish", () => callback?.(undefined, uploadResponse));
      return stream;
    });

    await expect(moveImageToCloudinary({ oldUrl: url, originDocumentId: "post-id" }))
      .resolves.toBe(uploadResponse.secure_url);

    expect(fetchPublicUrl).toHaveBeenCalledWith(url, { signal: expect.any(AbortSignal) });
    expect(cloudinaryV2.uploader.upload).not.toHaveBeenCalled();
    expect(cloudinaryV2.uploader.upload_stream).toHaveBeenCalledTimes(1);
  });
});
