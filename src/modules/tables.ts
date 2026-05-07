import { platformQuery, withTenant, type Db } from "@/db/client";
import { AppError, notFound } from "@/lib/errors";
import { randomToken } from "@/lib/crypto";
import { audit } from "./settings";
