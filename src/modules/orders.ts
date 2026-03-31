import { withTenant, type Db } from "@/db/client";
import { AppError, notFound } from "@/lib/errors";
import { randomToken } from "@/lib/crypto";
import { clock } from "@/lib/clock";
import { publish } from "./events";
import { openStatus } from "./hours";
import { readMenu } from "./menu";
import { canTransition } from "./order-state";
