import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dashboardRoutes from "./routes/dashboard.routes.js";
import dataRoutes from "./routes/data.routes.js";
import employeeRoutes from "./routes/employee.routes.js";
import podRoutes from "./routes/pod.routes.js";
import brandRoutes from "./routes/brand.routes.js";
import processRoutes from "./routes/process.routes.js";
import assignmentRoutes from "./routes/assignment.routes.js";
import holidayRoutes from "./routes/holiday.routes.js";
import leaveRoutes from "./routes/leave.routes.js";
import schedulingRoutes from "./routes/scheduling.routes.js";
import availabilityRoutes from "./routes/availability.routes.js";
import eligibilityRoutes from "./routes/eligibility.routes.js";
import rosterRoutes from "./routes/roster.routes.js";


const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({
  path: path.resolve(__dirname, '../.env')
});

const app = express();

app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:5173",
  credentials: true
}));
app.use(express.json());

app.use("/api/dashboard", dashboardRoutes);
app.use("/api/employees", employeeRoutes);
app.use("/api/pods", podRoutes);
app.use("/api/brands", brandRoutes);
app.use("/api/processes", processRoutes);
app.use("/api/assignments", assignmentRoutes);
app.use("/api/holidays", holidayRoutes);
app.use("/api/leaves", leaveRoutes);
app.use("/api/scheduling", schedulingRoutes);
app.use("/api/scheduling/availability", availabilityRoutes);
app.use("/api/scheduling/eligibility", eligibilityRoutes);
app.use("/api/rosters", rosterRoutes);
app.use("/api", dataRoutes);

app.use((err, req, res, next) => {
  console.error(err);

  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
});

app.get("/", (_req, res) => {
  res.json({
    success: true,
    message: "RosterFlow API is running",
    application: "Smart Roster Management System",
  });
});

app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    status: "healthy",
    timestamp: new Date().toISOString(),
    db: mongoose.connection.readyState === 1
  });
});


const startServer = async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error('MONGO_URI is missing. Check server/.env');
    }

    await mongoose.connect(process.env.MONGO_URI);

    console.log('MongoDB connected successfully');

    const port = process.env.PORT || 5000;

    app.listen(port, () => {
      console.log(`API running on http://localhost:${port}`);
    });
  } catch (error) {
    console.error('Backend startup error:', error.message);
    process.exit(1);
  }
};

startServer();
