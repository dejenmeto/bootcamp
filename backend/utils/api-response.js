export function sendSuccess(res, { status = 200, data = null, meta } = {}) {
  const body = { data };
  if (meta) body.meta = meta;
  return res.status(status).json(body);
}

export function sendNoContent(res) {
  return res.status(204).send();
}
