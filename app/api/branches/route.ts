import { NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Branch from "@/models/Branches";

export async function GET() {
    try {
        await dbConnect();
        const branches = await Branch.find(
            {
                currentStatus: "Active",
                "location.coordinates": { $exists: true },
            },
            {
                branchName: 1,
                branchCode: 1,
                location: 1,
                address: 1,
                contactInfo: 1,
            },
        );

        return NextResponse.json({ branches }, { status: 200 });
    } catch (error: unknown) {
        const message =
            error instanceof Error ? error.message : "Internal server error.";
        return NextResponse.json({ message }, { status: 500 });
    }
}
