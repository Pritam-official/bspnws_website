import mongoose, { Schema, model, models } from "mongoose";

const ActiveVolunteerSpotlightSchema = new Schema(
    {
        enabled: {
            type: Boolean,
            default: false,
        },
        year: {
            type: Number,
            default: () => new Date().getFullYear(),
        },
        tagline: {
            type: String,
            default: "Active Volunteer 2026",
        },
        userId: {
            type: String,
            default: "",
        },
        email: {
            type: String,
            default: "",
        },
        fullName: {
            type: String,
            default: "",
        },
        profilePic: {
            type: String,
            default: "",
        },
    },
    { timestamps: true }
);

const ActiveVolunteerSpotlight =
    models.ActiveVolunteerSpotlight ||
    model("ActiveVolunteerSpotlight", ActiveVolunteerSpotlightSchema);

export default ActiveVolunteerSpotlight;
