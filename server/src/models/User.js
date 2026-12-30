import mongoose from "mongoose";

const preferencesSchema = new mongoose.Schema(
  {
    saveHistory: { type: Boolean, default: true },
    emailAlerts: { type: Boolean, default: false },
    showEvidenceBadges: { type: Boolean, default: true },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 160,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    organization: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "",
    },
    bio: {
      type: String,
      trim: true,
      maxlength: 280,
      default: "",
    },
    role: {
      type: String,
      enum: ["user"],
      default: "user",
    },
    preferences: {
      type: preferencesSchema,
      default: () => ({}),
    },
    lastLoginAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

userSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: this._id.toString(),
    name: this.name,
    email: this.email,
    organization: this.organization || "",
    bio: this.bio || "",
    role: this.role,
    preferences: {
      saveHistory: Boolean(this.preferences?.saveHistory ?? true),
      emailAlerts: Boolean(this.preferences?.emailAlerts ?? false),
      showEvidenceBadges: Boolean(this.preferences?.showEvidenceBadges ?? true),
    },
    lastLoginAt: this.lastLoginAt,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

export const User = mongoose.model("User", userSchema);
