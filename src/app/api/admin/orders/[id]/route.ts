import { z } from "zod";
import { body, everyone, staffRoute } from "@/lib/api";
import { changeStatus } from "@/modules/orders";
import { statusChange } from "@/modules/schemas";

