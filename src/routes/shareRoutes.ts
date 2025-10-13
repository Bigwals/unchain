// shareRoutes.ts
import { Router } from "express";
import { viewCard } from "../controllers/cardController";

const router = Router();

router.get("/card/view-card", viewCard);

export default router;
