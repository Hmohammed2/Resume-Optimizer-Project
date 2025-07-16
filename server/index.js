const dotenv = require('dotenv')
const express = require("express");
const cors = require("cors");
const mongoSanitize = require('express-mongo-sanitize')
const xss = require('xss-clean');
const hpp = require('hpp');
const cookieParser = require('cookie-parser')
const logger = require('./logger')

// Import and initialize the MongoDB connection
require("./db")

// Load the appropriate .env file
const env = process.env.NODE_ENV || 'development';

const envFile =
  env === 'production' ? '.env.production' :
  env === 'UAT'        ? '.env.UAT'  : '.env.development';

dotenv.config({ path: envFile });
logger.info(`Loaded Environment: ${envFile}`)

const optimizerRoutes = require('./routes/optimizerRoutes')

const corsOptions = {
  origin: [process.env.BACKEND_URL, process.env.FRONTEND_URL],
  allowedHeaders: ['Content-Type', 'Authorization'], // Headers needed by Stripe
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],

}

const port = 7777;
const app = express();

app.use(cors(corsOptions));
app.use(cookieParser())
// app.use(mongoSanitize())
// app.use(xss());
// app.use(hpp());

app.use("/api/optimize", optimizerRoutes);

app.listen(port, () => {
  logger.info(`Server listening at ${port}`);
});