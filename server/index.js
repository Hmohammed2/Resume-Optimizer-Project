const dotenv = require('dotenv')
const express = require("express");
const cors = require("cors");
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

const resumeRoutes = require('./routes/resumeRoutes')
const authRoutes = require('./routes/authRoutes')
const paymentRoutes = require('./routes/paymentRoutes')
const userRoutes = require('./routes/userRoutes')
const gamificationRoutes = require('./routes/gamificationRoutes')
const applicationRoutes = require('./routes/applicationRoutes')

const corsOptions = {
  origin: [process.env.BACKEND_URL, process.env.FRONTEND_URL],
  allowedHeaders: ['Content-Type', 'Authorization'], // Headers needed by Stripe
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],

}

const port = 7777;
const app = express();

app.set("trust proxy", true); // Trust Cloudflare / reverse proxy headers
app.use(cors(corsOptions));
app.use(cookieParser())

app.use("/api/resume", resumeRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/user", userRoutes);
app.use("/api/gamification", gamificationRoutes);
app.use("/api/applications", applicationRoutes);

app.listen(port, () => {
  logger.info(`Server listening at ${port}`);
});