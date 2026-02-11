/** Demo data for two fictional restaurants. Also provides `createTenant`, used to onboard real ones. */
import { hashPassword, randomToken } from "../lib/crypto";
import type { Db } from "./client";
import { addDemoPhotos } from "./demo-photos";

type Opt = [name: string, price: number, layer: string | null];
type Group = [name: string, min: number, max: number, options: Opt[]];
interface SeedItem {
