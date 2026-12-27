import type { RecordStatus } from "../types/domain.ts";

export const STATUS_LABEL: Record<RecordStatus, string> = {
  completed: "Completed",
  missed: "Missed",
  exempt: "Exempt",
};

export const STATUS_BADGE: Record<RecordStatus, string> = {
  completed: "bg-[#E5F4EA] text-[#145C38] dark:bg-[#1A3A2C] dark:text-[#B7E2C8]",
  missed: "bg-[#F8E8E4] text-[#8C2F2F] dark:bg-[#3A2222] dark:text-[#F0C2C2]",
  exempt: "bg-[#E8EDF4] text-[#33496B] dark:bg-[#222C3A] dark:text-[#BCCBE4]",
};
