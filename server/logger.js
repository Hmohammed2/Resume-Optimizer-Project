const winston = require('winston');
const DailyRotateFile = require('winston-daily-rotate-file');
const moment = require('moment-timezone');

const customLevels = {
  levels: {
    fatal: 0,
    error: 1,
    warn: 2,
    info: 3,
    debug: 4,
  },
  colors: {
    fatal: 'magenta',
    error: 'red',
    warn: 'yellow',
    info: 'green',
    debug: 'blue',
  }
};
winston.addColors(customLevels.colors);

// Determine the current environment
typeof process.env.NODE_ENV === 'undefined' && (process.env.NODE_ENV = 'development');
const env = process.env.NODE_ENV;

// Set default log levels per environment
const consoleLevel = env === 'production' ? 'info' : 'debug';
const fileLevel = env === 'production' ? 'info' : 'debug';

const consoleTransport = new winston.transports.Console({
  level: consoleLevel,
  format: winston.format.combine(
    winston.format.colorize(),
    winston.format.printf(({ level, message }) => {
      const timestamp = moment().tz('Europe/London').format('YYYY-MM-DD HH:mm:ss');
      return `${timestamp} [${level}]: ${message}`;
    })
  )
});

const rotateFileTransport = new DailyRotateFile({
  level: fileLevel,
  dirname: 'logs',
  filename: 'app-%DATE%.log',
  datePattern: 'YYYY-MM-DD',
  zippedArchive: true,
  maxSize: '20m',
  maxFiles: '14d',
});

const logger = winston.createLogger({
  levels: customLevels.levels,
  transports: [
    consoleTransport,
    rotateFileTransport
  ],
});

// Optional: disable debug logs completely in production
if (env === 'production') {
  logger.debug = () => {};
}

module.exports = logger;
