import { mkdirSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";

/** Minimal query surface shared by the embedded (PGlite) and server (pg) drivers. */
