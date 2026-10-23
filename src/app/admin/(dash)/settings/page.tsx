"use client";
import { useState } from "react";
import { HoursEditor } from "@/components/admin/HoursEditor";
import { Loading, Title, useAction, useAdmin, useAdminData } from "@/components/admin/Shell";
import { api } from "@/lib/client";
import type { Settings } from "@/modules/types";
