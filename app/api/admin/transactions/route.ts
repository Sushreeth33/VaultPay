import { NextResponse } from "next/server";
import { headers } from "next/headers";
import mongoose from "mongoose";
import crypto from "crypto";
import dbConnect from "@/lib/mongodb";
import Account from "@/models/Accounts";
import Transaction from "@/models/Transactions";
import Ledger from "@/models/Ledger";
import { verifyAuth } from "@/lib/auth";
import { z } from "zod";

const AdminTransactionSchema = z.object({
    action: z.enum(["deposit", "withdrawal"]),
    accountNumber: z.string().trim().min(1, "Account number is required"),
    amount: z.coerce
        .number({ message: "Invalid transfer amount." })
        .positive("Invalid transfer amount.")
        .max(100_000_000, "Amount exceeds limit."),
    memo: z.string().trim().max(200).optional(),
});

export async function POST(req: Request) {
    const decoded = verifyAuth(await headers());
    if (!decoded)
        return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

    const allowedRoles = ["Employee", "Manager", "Admin"];
    if (!allowedRoles.includes(decoded.role)) {
        return NextResponse.json(
            { message: "Forbidden. Insufficient permissions." },
            { status: 403 },
        );
    }

    await dbConnect();

    let rawBody: unknown;
    try {
        rawBody = await req.json();
    } catch {
        return NextResponse.json(
            { message: "Invalid JSON request body." },
            { status: 400 },
        );
    }

    const parseResult = AdminTransactionSchema.safeParse(rawBody);
    if (!parseResult.success) {
        return NextResponse.json(
            { message: parseResult.error.issues[0].message },
            { status: 400 },
        );
    }
    const { action, accountNumber, amount: transactionAmount, memo } =
        parseResult.data;

    const session = await mongoose.startSession();
    session.startTransaction();

    try {

        const account = await Account.findOne({
            accountNumber,
            currentStatus: "Active",
        }).session(session);

        if (!account) {
            throw new Error("Account not found or is currently inactive.");
        }

        if (action === "withdrawal") {
            const currentBalance = parseFloat(account.balance.toString());
            if (currentBalance < transactionAmount) {
                throw new Error(
                    "Insufficient funds. Overdrafting is not allowed.",
                );
            }
        }

        const referenceId = `TXN-${crypto.randomBytes(8).toString("hex").toUpperCase()}`;

        const transactionType = action === "deposit" ? "Deposit" : "Withdrawal";

        const newTransaction = await Transaction.create(
            [
                {
                    referenceId,
                    type: transactionType,
                    currency: account.currency,
                    currentStatus: "Completed",
                    metadata: {
                        initiatedBy: new mongoose.Types.ObjectId(
                            decoded.userId,
                        ),
                    },
                },
            ],
            { session },
        );

        const balanceChange =
            action === "deposit" ? transactionAmount : -transactionAmount;
        const entryType = action === "deposit" ? "Credit" : "Debit";

        const updatedAccount = await Account.findByIdAndUpdate(
            account._id,
            { $inc: { balance: balanceChange } },
            { new: true, session },
        );

        if (!updatedAccount) {
            throw new Error("Failed to update account balance.");
        }

        await Ledger.create(
            [
                {
                    transactionId: newTransaction[0]._id,
                    accountId: account._id,
                    entryType: entryType,
                    amount: mongoose.Types.Decimal128.fromString(
                        transactionAmount.toFixed(2),
                    ),
                    balanceAfter: updatedAccount.balance,
                    memo: memo || `Admin ${action}`,
                },
            ],
            { session },
        );

        await session.commitTransaction();

        return NextResponse.json(
            {
                message: `${transactionType} completed successfully.`,
                referenceId,
                newBalance: parseFloat(updatedAccount.balance.toString()),
                accountNumber,
            },
            { status: 200 },
        );
    } catch (error: unknown) {
        if (session.inTransaction()) {
            await session.abortTransaction();
        }
        const errorMessage =
            error instanceof Error ? error.message : "Unknown error";
        console.error("Admin Transaction Error:", errorMessage);

        const isClientError =
            errorMessage.includes("Account not found") ||
            errorMessage.includes("Insufficient funds") ||
            errorMessage.includes("Invalid action") ||
            errorMessage.includes("Invalid transfer amount");

        const userFriendlyMessage = isClientError
            ? errorMessage
            : "Transaction failed due to an internal error. Please try again.";

        return NextResponse.json(
            { message: userFriendlyMessage },
            { status: 400 },
        );
    } finally {
        session.endSession();
    }
}
