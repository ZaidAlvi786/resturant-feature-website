import { z } from "zod";
import { body, floor, staffRoute } from "@/lib/api";
import { listReservations, setReservationStatus } from "@/modules/reservations";

