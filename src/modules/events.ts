/** Order events travel through Postgres NOTIFY so every server instance can push them to its own SSE clients. */
import { getDriver, type Db } from "@/db/client";
