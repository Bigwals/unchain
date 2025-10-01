// import { ObjectId, Schema } from "mongoose";
// import { CardInfo } from "../models/cardInfoModel";

// export const userCards = async (userId: ObjectId) => {
//     const cards = await CardInfo.aggregate([
//         {
//             $match: {
//                 userId: new Schema.Types.ObjectId(userId) // ensure it's ObjectId
//             }
//         },

//         // Join Social Media Links
//         {
//             $lookup: {
//                 from: "socialMediaLinks",
//                 localField: "_id",
//                 foreignField: "cardId",
//                 as: "socialMediaLinks"
//             }
//         },

//         // Join Testimonials
//         {
//             $lookup: {
//                 from: "testimonials",
//                 localField: "_id",
//                 foreignField: "cardId",
//                 as: "testimonials"
//             }
//         },

//         // Join Gallery
//         {
//             $lookup: {
//                 from: "galleries",
//                 localField: "_id",
//                 foreignField: "cardId",
//                 as: "gallery"
//             }
//         }
//     ]);

//     return cards;
// };


// queries/index.ts
import { CardInfo } from "../models/cardInfoModel";
import { ObjectId } from "mongoose";

export const userCards = async (userId: ObjectId) => {
    const cards = await CardInfo.find({ userId })
        .populate("socialMediaLinks")
        .populate("testimonials")
        .populate("gallery")
        .populate("uploadMedia");

    return cards;
};

