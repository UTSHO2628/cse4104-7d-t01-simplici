// Validates req.body, req.query or req.params with a Zod schema and stores the clean data in req.valid.
export const validate = (schema, source = "body") => (req, res, next) => {
  const input = req[source] ?? {};
  const result = schema.safeParse(input);
  if (!result.success) return next(result.error);
  req.valid = { ...(req.valid || {}), [source]: result.data };
  next();
};
