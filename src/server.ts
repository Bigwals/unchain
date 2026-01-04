// import app from "./app";
// import dotenv from "dotenv";
// import { connectDatabase } from "./config/database";

// dotenv.config();

// connectDatabase();

// const PORT = process.env.PORT || 8000;

// app.listen(PORT, () => {
//     console.log(`Server is on & running on the port ${PORT}`)
// }) 

// server.ts
import app from "./app";
import dotenv from "dotenv";
import { connectDatabase } from "./config/database";

dotenv.config();

const PORT = process.env.PORT || 8000;

const startServer = async () => {
  await connectDatabase(); // ✅ WAIT HERE

  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
};

startServer();
