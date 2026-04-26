import { withTenant, type Db } from "@/db/client";
import { notFound } from "@/lib/errors";
import type { Settings } from "./types";

const columns = `name, tagline, story, chef_note as "chefNote", address, phone, email, currency, timezone,
  tax_bps as "taxBps", service_bps as "serviceBps", delivery_fee as "deliveryFee",
