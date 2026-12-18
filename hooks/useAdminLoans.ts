import { useState, useEffect, useCallback } from "react";
import { useAuthContext } from "@/components/AuthProvider";
import toast from "react-hot-toast";

type DecimalLike = number | { $numberDecimal: string };

interface RawAdminLoan {
    _id: string;
    loanReference?: string;
    loanType: string;
    tenureMonths: number;
    currentStatus: string;
    loanReason?: string;
    loanDescription?: string;
    createdAt?: string;
    principalAmount?: DecimalLike;
    emiAmount?: DecimalLike;
    interestRate?: DecimalLike;
    userId?: {
        _id?: string;
        name?: string;
        firstName?: string;
        lastName?: string;
        email?: string;
        customerId?: string;
    };
    accountId?: {
        accountNumber?: string;
        balance?: number;
    };
}

export interface AdminLoan extends Omit<
    RawAdminLoan,
    "principalAmount" | "emiAmount" | "interestRate"
> {
    principalAmount: number;
    emiAmount: number;
    interestRate: number;
}

const parseDecimal = (val?: DecimalLike): number => {
    if (typeof val === "object" && val !== null && "$numberDecimal" in val) {
        return Number(val.$numberDecimal);
    }
    return Number(val || 0);
};

export const useAdminLoans = () => {
    const { apiFetch } = useAuthContext();
    const [pendingLoans, setPendingLoans] = useState<AdminLoan[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [reviewLoan, setReviewLoan] = useState<AdminLoan | null>(null);

    const fetchPending = useCallback(async () => {
        setIsLoading(true);
        try {
            const res = await apiFetch("/api/admin/loans");
            if (res.ok) {
                const data = await res.json();

                const sanitized: AdminLoan[] = (
                    (data.loans || []) as RawAdminLoan[]
                ).map((loan) => ({
                    ...loan,
                    principalAmount: parseDecimal(loan.principalAmount),
                    emiAmount: parseDecimal(loan.emiAmount),
                    interestRate: parseDecimal(loan.interestRate),
                }));

                setPendingLoans(sanitized);
            }
        } catch (err) {
            console.error("Failed to load admin loans", err);
        } finally {
            setIsLoading(false);
        }
    }, [apiFetch]);

    useEffect(() => {
        void fetchPending();
    }, [fetchPending]);

    const handleAction = async (
        loanId: string,
        status: "Approved" | "Rejected",
    ) => {
        try {
            const res = await apiFetch("/api/admin/loans", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ loanId, status }),
            });

            if (res.ok) {
                fetchPending();
                setReviewLoan(null);
                toast.success(`Loan ${status} successfully!`);
            } else {
                toast.error("Failed to process loan.");
            }
        } catch {
            toast.error("Action failed.");
        }
    };

    return {
        pendingLoans,
        isLoading,
        reviewLoan,
        setReviewLoan,
        handleAction,
        fetchPending,
    };
};
