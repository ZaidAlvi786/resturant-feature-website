import next from "eslint-config-next/core-web-vitals";
import typescript from "eslint-config-next/typescript";

const config = [...next, ...typescript, {
  // Flags the ordinary "load on mount" effects (fetch, localStorage) that must run after hydration.
  rules: { "react-hooks/set-state-in-effect": "off" },
}, { ignores: [".next/**", ".data/**", "next-env.d.ts"] }];
export default config;
