import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
];

/**
 * The preview frame runs generated code. `sandbox` without allow-same-origin
 * gives it an opaque origin even if opened directly, and it cannot make
 * requests or submit forms. 'unsafe-eval' is how the compiled component runs.
 */
const previewPolicy = [
  "sandbox allow-scripts",
  "default-src 'none'",
  "script-src 'self' 'unsafe-eval'",
  "style-src 'unsafe-inline'",
  "img-src data: https:",
  "connect-src 'none'",
  "form-action 'none'",
  "base-uri 'none'",
  "frame-ancestors 'self'",
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // The dev server otherwise prints Server Action arguments, passwords included.
  logging: { serverFunctions: false },
  // The quality checks read this at run time to type-check components.
  outputFileTracingIncludes: {
    "/app/components/\\[id\\]": ["./src/generated/type-bundle.json"],
  },
  // Contact is a drawer now; old links open it on the home page.
  async redirects() {
    return [{ source: "/contact", destination: "/#contact", permanent: false }];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Later entries win, so this replaces the policy above for the frame.
      {
        source: "/preview/:path*",
        headers: [{ key: "Content-Security-Policy", value: previewPolicy }],
      },
    ];
  },
};

export default nextConfig;
