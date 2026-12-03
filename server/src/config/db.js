
import mongoose from "mongoose";

const connectDB = async () => {
   if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is missing from server/.env");
  }

  try {
    const connection = await mongoose.connect(
      process.env.MONGO_URI
    );

    console.log(
      `MongoDB Connected: ${connection.connection.host}`
    );
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    // process.exit(1);
    throw error; // Rethrow the error to be handled by the caller
  }
};

export default connectDB;
