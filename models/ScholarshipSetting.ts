import mongoose, { Schema, model, models } from "mongoose";

const ScholarshipSettingSchema = new Schema(
    {
        isOpen: {
            type: Boolean,
            default: false,
        },
        endDate: {
            type: Date,
            required: false,
        },
        announcementMessage: {
            type: String,
            default: "",
        },
        schools: {
            type: [String],
            default: [],
        },
        statusCheckEnabled: {
            type: Boolean,
            default: true,
        },
    },
    { timestamps: true }
);

if (models && models.ScholarshipSetting) {
    const paths = models.ScholarshipSetting.schema.paths;
    if (!paths.schools || !paths.statusCheckEnabled) {
        delete (models as any).ScholarshipSetting;
    }
}

const ScholarshipSetting = models.ScholarshipSetting || model("ScholarshipSetting", ScholarshipSettingSchema);

export default ScholarshipSetting;
