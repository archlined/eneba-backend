import { SQL } from "bun";

export const db = new SQL(Bun.env.DB_CONNECTION_URL);
