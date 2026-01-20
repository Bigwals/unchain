import { Schema, model } from "mongoose";
// import { IJob } from "../types/interface";

// const jobSchema = new Schema<IJob>({
const affiliateMembersEarningSchema = new Schema({
    userId: {
        type: Schema.Types.ObjectId,
        ref: "User"
    },
    percentage: { type: Number },
    earnedFrom: {
        type: Schema.Types.ObjectId,
        ref: "User"
    },

    isDeleted: { type: Boolean, default: false }
}, { timestamps: true });


export const AffiliateMembersEarning = model("AffiliateMembersEarning", affiliateMembersEarningSchema);
