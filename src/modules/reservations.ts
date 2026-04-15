import { withTenant, type Db } from "@/db/client";
import { clock } from "@/lib/clock";
import { AppError, notFound } from "@/lib/errors";
import { publish } from "./events";
import { addDays, slotsOn, toMinutes, zoned } from "./hours";
import { audit, readSettings } from "./settings";
import type { Settings } from "./types";

