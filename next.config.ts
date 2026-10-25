import type { NextConfig } from "next";
const config: NextConfig = {
  output: "export",
  trailingSlash: true,
  allowedDevOrigins: ["*.trycloudflare.com"],
};
export default config;
