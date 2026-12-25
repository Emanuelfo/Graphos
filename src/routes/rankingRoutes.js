import { Router } from "express";
import { controladorRanking } from "../controllers/rankingController.js";

export function rotasRanking({ config, repo }) {
  const r = Router();
  r.get("/", controladorRanking({ config, repo }).listar);
  return r;
}
