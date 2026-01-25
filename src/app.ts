// // app.ts

// import express from "express";
// import cors from "cors";
// import morgan from "morgan";
// import shareRoutes from "./routes/shareRoutes"; // contains your public route
// import path from "path";
// import routes from "./routes"
// import bodyParser from "body-parser";

// const app = express();
// app.use(
//   "/api/v1/stripe/webhook",
//   bodyParser.raw({ type: "application/json" }),
//   require("./routes/stripeWebhookRoutes").default
// );
// // app.use("/api/v1", stripeWebhookRoutes);
// // ✅ Increase upload size limit
// app.use(express.json({ limit: "50mb" }));
// app.use(express.urlencoded({ limit: "50mb", extended: true }));
// app.use(bodyParser.json({ limit: "50mb" }));
// app.use(bodyParser.urlencoded({ limit: "50mb", extended: true }));

// app.use(cors());
// app.use(morgan("dev"));

// // app.use("/uploads", express.static("uploads"));
// // app.use("/uploads", express.static(path.join(__dirname, "../uploads"))); // old
// // ✅ Serve the same folder you used in uploads.ts
// app.use("/uploads", express.static(path.resolve(process.cwd(), "uploads")));

// app.get("/", (req, res) => {
//     res.send("Welcome to Unchain3D Backend");
// });
// // ✅ Only this one route is public
// app.use("/", shareRoutes);
// app.use("/api/v1", routes)


// export default app;

import express from "express";
import cors from "cors";
import morgan from "morgan";
import bodyParser from "body-parser";
import path from "path";

import routes from "./routes";
import stripeWebhookRoutes from "./routes/stripeWebhookRoutes";
import shareRoutes from "./routes/shareRoutes";

const app = express();

/* =================================================
   🔥 STRIPE WEBHOOK — MUST BE FIRST (RAW BODY)
   ================================================= */
app.use(
  "/api/v1/stripe/webhook",
  bodyParser.raw({ type: "application/json" }),
  stripeWebhookRoutes
);

/* =================================================
   ✅ NORMAL MIDDLEWARE (AFTER WEBHOOK)
   ================================================= */
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));
app.use(cors());
app.use(morgan("dev"));

/* =================================================
   ✅ STATIC FILES
   ================================================= */
app.use("/uploads", express.static(path.resolve(process.cwd(), "uploads")));

/* =================================================
   ✅ ROUTES
   ================================================= */
app.use("/", shareRoutes);
app.use("/api/v1", routes);

/* =================================================
   ✅ HEALTH CHECK
   ================================================= */
app.get("/", (req, res) => {
  res.send("Welcome to Unchain3D Backend");
});

export default app;
