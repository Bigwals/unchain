import app from "./app";
import dotenv from "dotenv";
import { connectDatabase } from "./config/database";

dotenv.config();

connectDatabase();

const PORT = process.env.PORT || 8000;

app.listen(PORT, () => {
    console.log(`Server is on & running on the port ${PORT}`)
}) 