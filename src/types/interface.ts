import { Types, Document } from "mongoose";

/* ==========================
   User
========================== */
export interface IUser extends Document {
    firstName: string;
    lastName: string;
    isActive: boolean;
    email: string;
    phoneNumber: string;
    planAvailed: string;
    planPrice: number;
    status: boolean;
    password: string;
    token: string;
    passwordToken: string;
    passwordTokenExpiresAt: Date;
    refreshToken: String;
    affiliateNumber?: Types.ObjectId;
    otpVerified: boolean;
    otpExpiresAt: Date;
    role: string;
    position: string;
    isPaymentSucceed: boolean;
    isDeleted: boolean;
    stripeCustomerId: String;

}

// // /* ==========================
// //    Card Info
// // ========================== */
// // export interface ICardInfo extends Document {
// //     userId: Types.ObjectId;
// //     cardName: string,
// //     status: string,
// //     // ✅ yourInformation section
// //     yourInformation: {
// //         position: string;
// //         name: string;
// //         email: string;
// //         phone: string;
// //         personalProfile: string;
// //         PaymentLink: string;
// //         calendar: string;
// //         buttons: Record<string, string>[];
// //     };

// //     // ✅ clientServices section
// //     clientServices: {
// //         position: string;
// //         calendlyLink: string;
// //         paymentLink: string;
// //     };

// //     // ✅ style & color section
// //     styleAndColor: {
// //         position: string;
// //         headingColor: string;
// //         paragraphColor: string;
// //         buttonColor: string;
// //         buttonBackground: string;
// //         sectionBgColor: string;
// //         iconColor: string;
// //         iconBgColor: string;
// //         mainHeadingColor: string;
// //     };

// //     // ✅ SEO section
// //     seo: {
// //         position: string;
// //         metaTitle: string;
// //         metaDescription: string;
// //         keywords: string[];
// //     };

// //     isDeleted: boolean;
// // }

// // /* ==========================
// //    Social Media
// // ========================== */
// // export interface ISocialMedia extends Document {
// //     cardId: Types.ObjectId;
// //     title: string;
// //     mediaUrl: string;
// //     icon: string;
// //     position: string;
// //     isDeleted: boolean;
// // }

// // /* ==========================
// //    Testimonials
// // ========================== */
// // export interface ITestimonials extends Document {
// //     cardId: Types.ObjectId;
// //     heading: string;
// //     position: string;
// //     items: Record<string, string>[]
// //     // company: string;
// //     // description: string;
// //     // imageUrl: string;
// //     isDeleted: boolean;
// // }

// // /* ==========================
// //    Upload Media
// // ========================== */
// // export interface IUploadMedia extends Document {
// //     cardId: Types.ObjectId;
// //     position: string;
// //     headShotImageUrl: string;
// //     businessLogoUrl: string;
// //     backgroundImageUrl: string;
// //     isDeleted: boolean;
// // }

// // /* ==========================
// //    Gallery
// // ========================== */
// // export interface IGallery extends Document {
// //     cardId: Types.ObjectId;
// //     // imageUrl: string;
// //     sectionTitle: string,
// //     position: string;
// //     items: Record<string, string>[]
// //     isDeleted: boolean;
// // }

// // /* ==========================
// //    About Section
// // ========================== */
// // export interface IAboutSection extends Document {
// //     cardId: Types.ObjectId;
// //     sectionType: "aboutCompany" | "aboutMe";
// //     heading: string;
// //     position: string;
// //     items: Record<string, string>[];
// //     isDeleted: boolean;
// // }

// // /* ==========================
// //    Accordion
// // ========================== */
// // export interface IAccordion extends Document {
// //     cardId: Types.ObjectId;
// //     heading: string;
// //     position: string;
// //     items: Record<string, string>[];
// //     isDeleted: boolean;
// // }

// // /* ==========================
// //    Job Section
// // ========================== */
// // export interface IJob extends Document {
// //     cardId: Types.ObjectId;
// //     heading: string;
// //     position: string;
// //     items: Record<string, string>[];
// //     isDeleted: boolean;
// // }

// // /* ==========================
// //    Review
// // ========================== */
// // export interface IReview extends Document {
// //     cardId: Types.ObjectId;
// //     name: string;
// //     comment: string;
// //     rating: string;
// //     position: string;
// //     isDeleted: boolean;
// // }

// // /* ==========================
// //    Media Icon
// // ========================== */
// // export interface IMediaIcon extends Document {
// //     cardId: Types.ObjectId;
// //     name: string;
// //     link: string;
// //     iconComponent: string;
// //     position: string;
// // }

// // /* ==========================
// //    User Media (if still used)
// // ========================== */
// // export interface IUserMedia extends Document {
// //     userId: Types.ObjectId;
// //     url: string;
// //     position: string;
// //     isDeleted: boolean;
// // }

// import { Types, Document } from "mongoose";

// /* ==========================
//    User
// ========================== */
// export interface IUser extends Document {
//     firstName: string;
//     lastName: string;
//     email: string;
//     phoneNumber: string;
//     planAvailed: string;
//     status: "active" | "inactive"; // changed from boolean
//     password: string;
//     token?: string;
//     otpVerified: boolean;
//     otpExpiresAt?: Date;
//     role: string;
//     position?: string;
//     isDeleted: boolean;
// }

// /* ==========================
//    Card Info
// ========================== */
// export interface ICardInfo extends Document {
//     userId: Types.ObjectId;
//     cardName: string;
//     status: "active" | "inactive";
//     isDeleted: boolean;

//     yourInformation: {
//         position?: string;
//         name: string;
//         email: string;
//         phone: string;
//         personalProfile?: string;
//         paymentLink?: string; // ✅ fixed to camelCase
//         calendar?: string;
//         buttons?: Record<string, string>[];
//     };

//     clientServices?: {
//         position?: string;
//         calendlyLink?: string;
//         paymentLink?: string;
//     };

//     styleAndColor?: {
//         position?: string;
//         headingColor?: string;
//         paragraphColor?: string;
//         buttonColor?: string;
//         buttonBackground?: string;
//         sectionBgColor?: string;
//         iconColor?: string;
//         iconBgColor?: string;
//         mainHeadingColor?: string;
//     };

//     seo?: {
//         position?: string;
//         metaTitle?: string;
//         metaDescription?: string;
//         keywords?: string[];
//     };
// }

// /* ==========================
//    Social Media
// ========================== */
// export interface ISocialMedia extends Document {
//     cardId: Types.ObjectId;
//     title: string;
//     mediaUrl: string;
//     icon: string;
//     position?: string;
//     isDeleted: boolean;
// }

// /* ==========================
//    Testimonials
// ========================== */
// export interface ITestimonials extends Document {
//     cardId: Types.ObjectId;
//     heading: string;
//     position?: string;
//     items: Record<string, string>[];
//     isDeleted: boolean;
// }

// /* ==========================
//    Upload Media
// ========================== */
// export interface IUploadMedia extends Document {
//     cardId: Types.ObjectId;
//     position?: string;
//     headShotImageUrl?: string;
//     businessLogoUrl?: string;
//     backgroundImageUrl?: string;
//     isDeleted: boolean;
// }

// /* ==========================
//    Gallery
// ========================== */
// export interface IGallery extends Document {
//     cardId: Types.ObjectId;
//     sectionTitle: string;
//     position?: string;
//     items: Record<string, string>[];
//     isDeleted: boolean;
// }

// /* ==========================
//    About Section
// ========================== */
// export interface IAboutSection extends Document {
//     cardId: Types.ObjectId;
//     sectionType: "aboutCompany" | "aboutMe";
//     heading: string;
//     position?: string;
//     items: Record<string, string>[];
//     isDeleted: boolean;
// }

// /* ==========================
//    Accordion
// ========================== */
// export interface IAccordion extends Document {
//     cardId: Types.ObjectId;
//     heading: string;
//     position?: string;
//     items: Record<string, string>[];
//     isDeleted: boolean;
// }

// /* ==========================
//    Job Section
// ========================== */
// export interface IJob extends Document {
//     cardId: Types.ObjectId;
//     heading: string;
//     position?: string;
//     items: Record<string, string>[];
//     isDeleted: boolean;
// }

// /* ==========================
//    Review
// ========================== */
// export interface IReview extends Document {
//     cardId: Types.ObjectId;
//     name: string;
//     comment: string;
//     rating: string;
//     position?: string;
//     isDeleted: boolean;
// }

// /* ==========================
//    Media Icon
// ========================== */
// export interface IMediaIcon extends Document {
//     cardId: Types.ObjectId;
//     name: string;
//     link: string;
//     iconComponent: string;
//     position?: string;
// }

// /* ==========================
//    User Media
// ========================== */
// export interface IUserMedia extends Document {
//     userId: Types.ObjectId;
//     url: string;
//     position?: string;
//     isDeleted: boolean;
// }
