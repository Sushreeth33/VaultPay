import { NextResponse } from "next/server";
import { headers } from "next/headers";
import mongoose from "mongoose";
import crypto from "crypto";
import dbConnect from "@/lib/mongodb";
import Loan from "@/models/Loans";
import Account from "@/models/Accounts";
import { verifyAuth } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rateLimit";
import { z } from "zod";

const CreateLoanSchema = z.object({
    loanType: z
        .enum(["Personal", "Home", "Auto", "Education", "Business"])
        .default("Personal"),
    principalAmount: z
        .number({ message: "Principal amount must be a number" })
        .positive("Principal amount must be positive")
        .max(10_000_000, "Principal amount exceeds limit"),
    tenureMonths: z
        .number({ message: "Tenure must be a number" })
        .int("Tenure must be a whole number of months")
        .min(1, "Tenure must be at least 1 month")
        .max(360, "Tenure exceeds maximum allowed"),
    accountId: z.string().min(1, "Account ID is required"),
    loanReason: z.string().max(100).optional(),
    loanDescription: z.string().max(1000).optional(),
});

export async function GET(req: Request) {
    try {
        const reqHeaders = await headers();
        const ip =
            reqHeaders.get("x-forwarded-for") ??
            reqHeaders.get("x-real-ip") ??
            "unknown";
        if (!checkRateLimit(ip, "loans-get", 100, 15 * 60 * 1000)) {
            return NextResponse.json(
                {
                    message:
                        "Too many requests. Please try again in 15 minutes.",
                },
                { status: 429 },
            );
        }

        const decoded = verifyAuth(reqHeaders);
        if (!decoded) {
            return NextResponse.json(
                { message: "Unauthorized" },
                { status: 401 },
            );
        }

        await dbConnect();

        const url = new URL(req.url);
        const page = Math.max(1, parseInt(url.searchParams.get("page") || "1"));
        const limit = Math.min(
            50,
            Math.max(1, parseInt(url.searchParams.get("limit") || "10")),
        );
        const skip = (page - 1) * limit;

        const [loans, total] = await Promise.all([
            Loan.find({ userId: decoded.userId })
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),
            Loan.countDocuments({ userId: decoded.userId }),
        ]);

        const formattedLoans = loans.map((loan) => ({
            ...loan,
            principalAmount: loan.principalAmount
                ? parseFloat(loan.principalAmount.toString())
                : 0,
            remainingAmount: loan.remainingAmount
                ? parseFloat(loan.remainingAmount.toString())
                : 0,
            emiAmount: loan.emiAmount
                ? parseFloat(loan.emiAmount.toString())
                : 0,
            interestRate: loan.interestRate
                ? parseFloat(loan.interestRate.toString())
                : 0,
        }));

        return NextResponse.json(
            {
                loans: formattedLoans,
                pagination: {
                    page,
                    limit,
                    total,
                    totalPages: Math.ceil(total / limit),
                    hasNextPage: page * limit < total,
                    hasPrevPage: page > 1,
                },
            },
            { status: 200 },
        );
    } catch (error: unknown) {
        console.error("Loans Fetch Error:", error);
        return NextResponse.json(
            { message: "Internal Server Error" },
            { status: 500 },
        );
    }
}

export async function POST(req: Request) {
    try {
        const reqHeaders = await headers();
        const ip =
            reqHeaders.get("x-forwarded-for") ??
            reqHeaders.get("x-real-ip") ??
            "unknown";
        if (!checkRateLimit(ip, "loans-post", 5, 15 * 60 * 1000)) {
            return NextResponse.json(
                {
                    message:
                        "Too many loan applications. Please try again later.",
                },
                { status: 429 },
            );
        }

        const decoded = verifyAuth(reqHeaders);
        if (!decoded) {
            return NextResponse.json(
                { message: "Unauthorized" },
                { status: 401 },
            );
        }

        await dbConnect();

        const rawBody = await req.json();
        const parseResult = CreateLoanSchema.safeParse(rawBody);
        if (!parseResult.success) {
            return NextResponse.json(
                { message: parseResult.error.issues[0].message },
                { status: 400 },
            );
        }

        const {
            loanType,
            principalAmount,
            tenureMonths,
            accountId,
            loanReason,
            loanDescription,
        } = parseResult.data;

        if (!mongoose.Types.ObjectId.isValid(accountId)) {
            return NextResponse.json(
                { message: "Invalid account ID." },
                { status: 400 },
            );
        }

        const ownedAccount = await Account.findOne({
            _id: accountId,
            userId: decoded.userId,
            currentStatus: "Active",
        });
        if (!ownedAccount) {
            return NextResponse.json(
                { message: "Active linked account not found or access denied." },
                { status: 403 },
            );
        }

        const annualInterestRate = 9.5;
        const monthlyRate = annualInterestRate / 12 / 100;
        const computedEmi = Math.round(
            (principalAmount *
                monthlyRate *
                Math.pow(1 + monthlyRate, tenureMonths)) /
                (Math.pow(1 + monthlyRate, tenureMonths) - 1),
        );

        const referenceCode = `LN-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

        const newLoan = await Loan.create({
            loanReference: referenceCode,
            userId: decoded.userId,
            accountId: ownedAccount._id,
            loanType,
            loanReason,
            loanDescription,
            principalAmount,
            interestRate: annualInterestRate,
            tenureMonths,
            emiAmount: computedEmi,
            remainingAmount: principalAmount,
            currentStatus: "Applied",
        });

        return NextResponse.json(
            { success: true, loan: newLoan },
            { status: 201 },
        );
    } catch (error: unknown) {
        console.error("Loan Creation Error:", error);
        return NextResponse.json(
            { message: "Failed to submit loan application." },
            { status: 500 },
        );
    }
}
