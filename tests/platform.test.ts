import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { platformQuery, withTenant } from "@/db/client";
import { signIn, staffFromToken } from "@/modules/auth";
import { clock } from "@/lib/clock";
import { getAnalytics } from "@/modules/business";
import { isOpenAt, nextOpening, slotsOn, summarise, zoned, type Schedule } from "@/modules/hours";
import { createReservation, getAvailability, peakGuests, setReservationStatus } from "@/modules/reservations";
import { getMenu } from "@/modules/menu";
