import { Types, Document } from "mongoose";

export interface IUser extends Document {
    firstName: string;
    lastName: string;
    isActive: boolean;
    email: string;
    phoneNumber: string;
    planAvailed: string;
    password: string;
    // otp: number;
    token: string;
    otpVerified: boolean;
    otpExpiresAt: Date;
    role: string;
    isDeleted: boolean
}

export interface ICardInfo extends Document {
    userId: Types.ObjectId;
    profileInfo: object,
    colors: Record<string, string>[];
    aboutCompanyInfo: object,
    aboutMeInfo: object,
    seo: object,
    clientServices: object
    isDeleted: boolean
}

export interface ISocialMedia extends Document {
    cardId: Types.ObjectId;
    title: string,
    url: string,
    icon: string,
    isDeleted: boolean
}

export interface ITestimonials extends Document {
    cardId: Types.ObjectId;
    name: string,
    company: string,
    description: string,
    imageUrl: string,
    isDeleted: boolean
}

export interface IUploadMedia extends Document {
    cardId: Types.ObjectId,
    headShotImageUrl: string
    businessLogoUrl: string
    backgroundImageUrl: string
    isDeleted: boolean
}

export interface IGallery extends Document {
    cardId: Types.ObjectId,
    imageUrl: string,
    isDeleted: boolean
}

export interface IUserMedia extends Document {
    userId: Types.ObjectId,
    url: string,
    isDeleted: boolean
}