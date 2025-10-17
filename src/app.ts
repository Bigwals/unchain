import express from "express";
import cors from "cors";
import morgan from "morgan";
import shareRoutes from "./routes/shareRoutes"; // contains your public route
import path from "path";
import routes from "./routes"

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// app.use("/uploads", express.static("uploads"));
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

app.get("/", (req, res) => {
    res.send("Welcome to Unchain3D Backend");
});
// ✅ Only this one route is public
app.use("/", shareRoutes);
app.use("/api/v1", routes)

export default app;