const isProd = process.env.NODE_ENV === "production";

function stamp() {
  return new Date().toISOString();
}

function write(level, args) {
  const prefix = `[${stamp()}] ${level.toUpperCase()}`;
  if (level === "error") console.error(prefix, ...args);
  else if (level === "warn") console.warn(prefix, ...args);
  else console.log(prefix, ...args);
}

export const logger = {
  info: (...a) => write("info", a),
  warn: (...a) => write("warn", a),
  error: (...a) => write("error", a),
  debug: (...a) => {
    if (!isProd) write("debug", a);
  },
};
