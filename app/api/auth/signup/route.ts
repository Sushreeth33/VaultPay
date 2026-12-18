import { NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import User from "@/models/User";
import bcrypt from "bcryptjs";
import { backfillMissingCustomerIds } from "@/lib/customerId";
import { headers } from "next/headers";
import { z } from "zod";
import { checkRateLimit } from "@/lib/rateLimit";

const SignupSchema = z.object({
    name: z.string().trim().min(1, "Name is required").max(100),
    email: z.string().trim().email("Valid email is required").toLowerCase(),
    password: z
        .string()
        .min(8, "Password must be at least 8 characters")
        .regex(
            /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/,
            "Password must include uppercase, lowercase, number, and special character.",
        ),
});

export async function POST(req: Request) {
    try {
        const reqHeaders = await headers();
        const ip =
            reqHeaders.get("x-forwarded-for") ??
            reqHeaders.get("x-real-ip") ??
            "unknown";
        if (!checkRateLimit(ip, "signup", 5, 60 * 60 * 1000)) {
            return NextResponse.json(
                {
                    message:
                        "Too many signup attempts. Please try again in an hour.",
                },
                { status: 429 },
            );
        }

        await dbConnect();
        await backfillMissingCustomerIds();
        const rawBody = await req.json();
        const parseResult = SignupSchema.safeParse(rawBody);
        if (!parseResult.success) {
            return NextResponse.json(
                { message: parseResult.error.issues[0].message },
                { status: 400 },
            );
        }
        const { name, email, password } = parseResult.data;

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return NextResponse.json(
                { message: "An account with this email already exists." },
                { status: 409 },
            );
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const nameParts = name.trim().split(" ");
        const firstName = nameParts[0];
        const lastName = nameParts.slice(1).join(" ") || "";

        const createdUser = await User.create({
            firstName,
            lastName,
            email,
            passwords: [{ hash: hashedPassword }],
            isEmailVerified: true
        });

        return NextResponse.json(
            {
                message:
                    "Account created successfully. Please log in to continue.",
                customerId: createdUser.customerId,
            },
            { status: 201 },
        );
    } catch (error: unknown) {
        console.error("Signup Error:", error);
        return NextResponse.json(
            { message: "Internal server error." },
            { status: 500 },
        );
    }
}
