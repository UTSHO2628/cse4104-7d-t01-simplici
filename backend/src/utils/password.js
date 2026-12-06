import bcrypt from "bcrypt";
import { config } from "../config/env.js";

export const hashPassword = (plain) => bcrypt.hash(plain, config.BCRYPT_ROUNDS);
export const verifyPassword = (plain, hash) => bcrypt.compare(plain, hash);

// A fixed hash used when the email is unknown, so that login takes about the same time either way.
export const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", config.BCRYPT_ROUNDS);
