import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
    },
    audience: {
      type: String,
      enum: ["all", "students", "tutors"],
      default: "all",
    },
    link: {
      type: String,
      default: "", 
    },
    type: {
      type: String,
      enum: ["announcement", "course_update", "certificate", "system"],
      default: "announcement",
    },
    sentBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    readBy: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
  },
  { timestamps: true },
);

notificationSchema.index({ audience: 1, createdAt: -1 });

export default mongoose.model("Notification", notificationSchema);