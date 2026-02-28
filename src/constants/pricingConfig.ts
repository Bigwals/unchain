type PlanName = "Forever forever free" | "Growth" | "Pro";

type PlanConfig = {
    monthly: number;
    setupFee: number;
    stripePriceId: string | null;
};

// Central pricing configuration function to dynamically read environment variables at request time.
export const getPricingConfig = (): Record<PlanName, PlanConfig> => {
    return {
        "Forever forever free": { monthly: 0, setupFee: 0, stripePriceId: null },
        "Growth": { monthly: 47, setupFee: 97, stripePriceId: process.env.REACH_ACTIVE || null },
        "Pro": { monthly: 497, setupFee: 497, stripePriceId: process.env.REACH_ACCELERATOR || null },
    };
};

// Backward-compatible aliases to avoid breaking existing clients.
const PLAN_ALIASES: Record<string, PlanName> = {
    "forever forever free": "Forever forever free",
    "foreverforever free": "Forever forever free",
    "forever free": "Forever forever free",
    "growth": "Growth",
    "active": "Growth",
    "pro": "Pro",
    "accelerator": "Pro",
};

export const normalizePlanName = (input?: string): PlanName | null => {
    if (!input) return null;
    const key = input.trim().toLowerCase();
    return PLAN_ALIASES[key] || null;
};

export const isPaidPlan = (planName: PlanName): boolean =>
    getPricingConfig()[planName].monthly > 0;

export const getStripePriceId = (planName: PlanName): string | null =>
    getPricingConfig()[planName].stripePriceId;
