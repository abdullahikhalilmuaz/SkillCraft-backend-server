import Notification from "../models/Notification.js";

// ✅ SSE: Keep track of all connected clients in memory
let clients = [];

const audiencesFor = (role) => {
  if (role === "student") return ["all", "students"];
  if (role === "tutor") return ["all", "tutors"];
  if (role === "admin") return ["all", "students", "tutors"];
  return ["all"];
};

// ==========================================
// SSE STREAM (Keep connection open)
// ==========================================
export const streamNotifications = (req, res) => {
  // Set SSE headers
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no"); // Prevents Render/Nginx from buffering the stream
  res.flushHeaders(); // Send headers immediately

  const clientId = Date.now();
  const newClient = {
    id: clientId,
    userId: req.user._id.toString(),
    role: req.user.role,
    res,
  };

  clients.push(newClient);

  // Send an initial heartbeat so the frontend knows it connected successfully
  res.write(`data: ${JSON.stringify({ type: "connected" })}\n\n`);

  // Remove client when they close the tab/logout
  req.on("close", () => {
    clients = clients.filter((c) => c.id !== clientId);
  });
};

// Helper function to broadcast from the Admin Controller
export const broadcastNotification = (notification) => {
  clients.forEach((client) => {
    const allowed = audiencesFor(client.role);
    if (allowed.includes(notification.audience)) {
      // Write the new notification to the client's stream
      client.res.write(
        `data: ${JSON.stringify({ type: "new_notification", notification })}\n\n`,
      );
    }
  });
};

// ==========================================
// GET USER NOTIFICATIONS
// ==========================================
export const getMyNotifications = async (req, res) => {
  try {
    const audiences = audiencesFor(req.user.role);
    const userId = req.user._id.toString();

    const notifications = await Notification.find({
      audience: { $in: audiences },
    })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    const withReadState = notifications.map((n) => ({
      ...n,
      isRead: (n.readBy || []).some((id) => id.toString() === userId),
      readBy: undefined,
    }));

    const unreadCount = withReadState.filter((n) => !n.isRead).length;

    res.json({ success: true, notifications: withReadState, unreadCount });
  } catch (error) {
    console.error("Get notifications error:", error);
    res
      .status(500)
      .json({ success: false, message: "Failed to fetch notifications" });
  }
};

// ==========================================
// MARK SINGLE AS READ
// ==========================================
export const markAsRead = async (req, res) => {
  try {
    const updated = await Notification.findByIdAndUpdate(
      req.params.id,
      { $addToSet: { readBy: req.user._id } },
      { new: true },
    );
    if (!updated) {
      return res
        .status(404)
        .json({ success: false, message: "Notification not found" });
    }
    res.json({ success: true });
  } catch (error) {
    console.error("Mark as read error:", error);
    res.status(500).json({ success: false, message: "Failed to mark as read" });
  }
};

// ==========================================
// MARK ALL AS READ
// ==========================================
export const markAllAsRead = async (req, res) => {
  try {
    const audiences = audiencesFor(req.user.role);
    await Notification.updateMany(
      { audience: { $in: audiences }, readBy: { $ne: req.user._id } },
      { $addToSet: { readBy: req.user._id } },
    );
    res.json({ success: true });
  } catch (error) {
    console.error("Mark all as read error:", error);
    res
      .status(500)
      .json({ success: false, message: "Failed to mark all as read" });
  }
};
