import express from "express";
import cors from "cors";
import morgan from "morgan";
import { viewCard } from "../src/controllers/cardController";

import routes from "./routes"

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

app.use("/uploads", express.static("uploads"));

app.get("/", (req, res) => {
    res.send("Welcome to Unchain3D Backend");
});
app.get("/card/view-card", viewCard)

app.use("/api/v1", routes)

export default app;