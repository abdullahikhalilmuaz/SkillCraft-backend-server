import express from "express";
import {
  getMyNotifications,
  markAsRead,
  markAllAsRead,
  streamNotifications,
} from "../controllers/notificationController.js";
import { protect } from "../middlewares/authMiddleware.js";

const router = express.Router();

router.get("/stream", protect, streamNotifications);

router.use(protect);

router.get("/", getMyNotifications);
router.patch("/read-all", markAllAsRead);
router.patch("/:id/read", markAsRead);

export default router;
