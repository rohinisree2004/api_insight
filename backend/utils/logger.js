function formatTimestamp() {
  return new Date().toISOString();
}

export const logger = {
  info(message) {
    console.log(`[${formatTimestamp()}] [INFO] ${message}`);
  },
  warn(message) {
    console.warn(`[${formatTimestamp()}] [WARN] ${message}`);
  },
  error(message) {
    console.error(`[${formatTimestamp()}] [ERROR] ${message}`);
  },
};
