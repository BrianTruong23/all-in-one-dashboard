import type { NextConfig } from "next";
import { networkInterfaces } from "node:os";

const networkHosts = Object.values(networkInterfaces()).flatMap((addresses) =>
  (addresses || [])
    .filter((address) => !address.internal && address.family === "IPv4")
    .map((address) => address.address),
);
const extraHosts = (process.env.ALLOWED_DEV_ORIGINS || "")
  .split(",")
  .map((host) => host.trim())
  .filter(Boolean);

const config: NextConfig = {
  // Explicit local interface addresses, not a blanket wildcard. Only used by next dev.
  allowedDevOrigins: [
    ...new Set(["127.0.0.1", ...networkHosts, ...extraHosts]),
  ],
  devIndicators: false,
};
export default config;
