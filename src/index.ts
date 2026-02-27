import { Elysia, t } from "elysia";
import { cors } from "@elysiajs/cors";
import { db } from "./db";

async function get_products(opts: {
  query?: string;
  limit: number;
  offset: number;
}) {
  if (opts.query) {
    return await db`
            WITH total AS (
                SELECT count(*) AS total_rows FROM products WHERE name <-> ${opts.query} < 0.9
            )
            
            SELECT
                *,
                name <-> ${opts.query} AS distance,
                (SELECT total_rows FROM total) AS row_count
            FROM products
            WHERE name <-> ${opts.query} < 0.9
            ORDER BY distance
            LIMIT ${opts.limit}
            OFFSET ${opts.offset}
        `;
  }

  return await db`
        WITH total AS (
            SELECT count(*) AS total_rows FROM products
        )
        
        SELECT
            *,
            (SELECT total_rows FROM total) AS row_count
        FROM products
        LIMIT ${opts.limit}
        OFFSET ${opts.offset}
    `;
}

const QueryParamSchema = t.Object({
  search: t.Optional(t.String()),
  page: t.Numeric({ default: 1, minimum: 1 }), // 'default' makes this optional.
  limit: t.Numeric({ default: 8, minimum: 1, maximum: 16 }), // 'default' makes this optional.
});

export default new Elysia()
  .use(cors())
  .get(
    "/list",
    async ({ query }) => {
      const rows = await get_products({
        query: query.search,
        limit: query.limit,
        offset: query.limit * (query.page - 1),
      });

      return {
        products: rows,
        total: rows[0]?.row_count ?? 0,
        page: query.page,
        limit: query.limit,
      };
    },
    {
      query: QueryParamSchema,
      transform({ query }) {
        if (query.search === "") query.search = undefined;
      },
    },
  )
  .listen(3000);
