import { NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Complaint from "@/models/Complaints";
import ComplaintMessage from "@/models/ComplaintMessage";
import mongoose from "mongoose";
import { verifyAuth } from "@/lib/auth";
import { headers } from "next/headers";
import { createAuditLog } from "@/lib/audit";
import { checkRateLimit } from "@/lib/rateLimit";
import { z } from "zod";

const CreateTicketSchema = z.object({
    subject: z.string().trim().min(1, "Subject is required").max(200),
    category: z.enum(["Transaction", "Loan", "Account", "KYC", "Card", "Other"]),
    description: z.string().trim().min(1, "Description is required").max(5000),
});

export async function GET(req: Request) {
    try {
        const reqHeaders = await headers();
        const ip =
            reqHeaders.get("x-forwarded-for") ??
            reqHeaders.get("x-real-ip") ??
            "unknown";
        if (!checkRateLimit(ip, "support-get", 100, 15 * 60 * 1000)) {
            return NextResponse.json(
                { error: "Too many requests. Please try again in 15 minutes." },
                { status: 429 },
            );
        }

        await dbConnect();
        const decoded = verifyAuth(reqHeaders);

        if (!decoded) {
            return NextResponse.json(
                { error: "Unauthorized" },
                { status: 401 },
            );
        }
        const { userId } = decoded;

        const tickets = await Complaint.find({ userId: userId }).sort({
            lastMessageAt: -1,
        });
        return NextResponse.json({ tickets }, { status: 200 });
    } catch (error) {
        console.error(error);
        return NextResponse.json(
            { error: "Internal Server Error" },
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
        if (!checkRateLimit(ip, "support-post", 10, 15 * 60 * 1000)) {
            return NextResponse.json(
                { error: "Too many support requests. Please try again later." },
                { status: 429 },
            );
        }

        await dbConnect();
        const decoded = verifyAuth(reqHeaders);

        if (!decoded) {
            return NextResponse.json(
                { error: "Unauthorized" },
                { status: 401 },
            );
        }
        const { userId } = decoded;

        const rawBody = await req.json();
        const parseResult = CreateTicketSchema.safeParse(rawBody);
        if (!parseResult.success) {
            return NextResponse.json(
                { error: parseResult.error.issues[0].message },
                { status: 400 },
            );
        }
        const { subject, category, description } = parseResult.data;

        const ticketId = `TKT-${Math.floor(100000 + Math.random() * 900000)}`;

        const newTicket = await Complaint.create({
            ticketId,
            userId,
            category,
            subject,
            description,
            currentStatus: "Open",
            statusHistory: [{ state: "Open", updatedAt: new Date() }],
            lastMessageAt: new Date(),
        });

        await ComplaintMessage.create({
            complaintId: newTicket._id,
            senderId: userId,
            senderRole: "Customer",
            message: description,
        });

        await createAuditLog({
            userId: decoded.userId,
            userRole: decoded.role,
            actionType: "SUPPORT_TICKET_CREATED",
            category: "Operational",
            severity: "Low",
            resource: "Complaint",
            resourceId: String(newTicket._id),
            description: `New support ticket created: ${subject}`,
            currentStatus: "Success",
            payload: {
                newState: {
                    ticketId: newTicket.ticketId,
                    category,
                    subject,
                },
            },
        });

        return NextResponse.json(
            { success: true, ticket: newTicket },
            { status: 201 },
        );
    } catch (error) {
        console.error(error);
        return NextResponse.json(
            { error: "Failed to create ticket" },
            { status: 500 },
        );
    }
}
