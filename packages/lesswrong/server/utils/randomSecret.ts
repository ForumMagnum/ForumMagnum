import { randomBytes } from "crypto";

/**
 * A 30 digit (15 byte) random hexadecimal string, generated from a CSPRNG.
 */
export const randomSecret = () => randomBytes(15).toString("hex");
