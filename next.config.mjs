/** @type {import('next').NextConfig} */
const runtimeTraceExcludes = [
  "./docs/**/*",
  "./experiments/**/*",
  "./game-assets/candidates/**/*",
  "./game-assets/characters/gba-v2/**/*",
  "./game-assets/characters/gba-v2-c/**/*",
  "./game-assets/cinematics/**/*",
  "./game-assets/library/**/*",
  "./game-assets/masters/**/*",
  "./game-assets/vendor/**/*",
  "./game-assets/yz-farm-life/**/*",
  "./tests/**/*",
  "./tmp/**/*",
  "./tools/**/*",
];

const nextConfig = {
  output: "standalone",
  outputFileTracingExcludes: {
    "/*": runtimeTraceExcludes,
    "next-server": runtimeTraceExcludes,
  },
  // The editor-only Bible endpoint builds drafts from authored profile files
  // through runtime filesystem reads, so keep this small data set in its trace.
  outputFileTracingIncludes: {
    "/api/game/character-bible/[id]": [
      "./game-assets/characters/profiles/**/*.json",
    ],
  },
};

export default nextConfig;
