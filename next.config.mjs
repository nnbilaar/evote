/** @type {import('next').NextConfig} */
const isDev = process.env.NODE_ENV !== "production";

const codespaceHost =
  process.env.CODESPACE_NAME && process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN
    ? `${process.env.CODESPACE_NAME}-3000.${process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN}`
    : null;
const devOrigins = ["localhost:3000", "*.app.github.dev", ...(codespaceHost ? [codespaceHost] : [])];

const nextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ["@libsql/client"],
  ...(isDev && {
    allowedDevOrigins: ["*.app.github.dev"],
    experimental: { serverActions: { allowedOrigins: devOrigins } },
  }),
};
export default nextConfig;
