import { config } from "../config/env.js";
import { localStorageDriver } from "./local.js";
import { supabaseStorageDriver } from "./supabase.js";

export const storage = config.STORAGE_DRIVER === "supabase" ? supabaseStorageDriver : localStorageDriver;
