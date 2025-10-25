import { Plan } from "../models/planModel";

export const saveUserPlan = async (
    name: string,
    email: string,
    phone: string,
    affiliateNumber: string,
    productPurchased: string,
    pricePaid: string,
    date: string,
) => {
    const plan = new Plan({
        name,
        email,
        phone,
        affiliateNumber,
        productPurchased,
        pricePaid,
        date
    });
    if (plan)
        return await plan.save();
}