import { NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Notification from "@/models/Notifications";
import { headers } from "next/headers";
import { verifyAuth } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rateLimit";

export async function GET(request: Request) {
    try {
        const reqHeaders = await headers();
        const ip =
            reqHeaders.get("x-forwarded-for") ??
            reqHeaders.get("x-real-ip") ??
            "unknown";
        if (!checkRateLimit(ip, "notifications-get", 100, 15 * 60 * 1000)) {
            return NextResponse.json(
                { message: "Too many requests" },
                { status: 429 },
            );
        }
        const user = verifyAuth(reqHeaders);
        if (!user)
            return NextResponse.json(
                { message: "Unauthorized" },
                { status: 401 },
            );

        await dbConnect();

        const notifications = await Notification.find({ userId: user.userId })
            .sort({ createdAt: -1 })
            .limit(50);

        return NextResponse.json({ notifications }, { status: 200 });
    } catch (error: unknown) {
        console.error("Notifications Error:", error);
        return NextResponse.json(
            { message: "Internal server error." },
            { status: 500 },
        );
    }
}

export async function PATCH(request: Request) {
    try {
        const reqHeaders = await headers();
        const ip =
            reqHeaders.get("x-forwarded-for") ??
            reqHeaders.get("x-real-ip") ??
            "unknown";
        if (!checkRateLimit(ip, "notifications-patch", 20, 15 * 60 * 1000)) {
            return NextResponse.json(
                { message: "Too many requests" },
                { status: 429 },
            );
        }
        const user = verifyAuth(reqHeaders);
        if (!user)
            return NextResponse.json(
                { message: "Unauthorized" },
                { status: 401 },
            );

        await dbConnect();
        const body = await request.json();

        if (body.markAll) {
            await Notification.updateMany(
                { userId: user.userId, isRead: false },
                { $set: { isRead: true, readAt: new Date() } },
            );
            return NextResponse.json(
                { message: "All notifications marked as read." },
                { status: 200 },
            );
        }

        if (!body.notificationId) {
            return NextResponse.json(
                { message: "Notification ID required." },
                { status: 400 },
            );
        }

        const notif = await Notification.findOneAndUpdate(
            { _id: body.notificationId, userId: user.userId },
            { $set: { isRead: true, readAt: new Date() } },
            { new: true },
        );

        if (!notif)
            return NextResponse.json(
                { message: "Not found." },
                { status: 404 },
            );

        return NextResponse.json(
            { message: "Marked as read.", notification: notif },
            { status: 200 },
        );
    } catch (error: unknown) {
        console.error("Notifications Error:", error);
        return NextResponse.json(
            { message: "Internal server error." },
            { status: 500 },
        );
    }
}
