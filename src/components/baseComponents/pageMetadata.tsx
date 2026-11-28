import { CustomSvgIcon } from "../lib/icons";
import ManUserIcon from "@/data/icons/man-user.svg";
import WomenUserIcon from "@/data/icons/woman-user.svg";
import { UpdatedBy } from "@/types/domain-entities";

function formatDeterministicDate(dateInput: string): string {
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return dateInput;
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function UpdatedByWithIcon({
  label = "Updated By:",
  updatedBy,
  className = "",
}: Readonly<{
  label?: string;
  updatedBy: UpdatedBy;
  className?: string;
}>) {
  return (
    <div className={className}>
      <CustomSvgIcon
        sx={{
          fontSize: "2rem",
        }}
      >
        {updatedBy.gender === "F" ? <WomenUserIcon /> : <ManUserIcon />}
      </CustomSvgIcon>
      <div className="flex flex-col text-left">
        <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
          {label}
        </span>
        <span className="text-xs text-slate-600 dark:text-slate-300">
          {updatedBy.name}
        </span>
      </div>
    </div>
  );
}

export function UpdatedAt({
  label = "Last Updated At:",
  updatedAt,
  className = "",
}: Readonly<{ label?: string; updatedAt: string; className?: string }>) {
  return (
    <div className={className}>
      <span className="text-right text-xs font-semibold text-slate-800 dark:text-slate-100">
        {label}
      </span>
      <time
        dateTime={updatedAt}
        className="text-right text-xs text-slate-600 dark:text-slate-300"
      >
        {formatDeterministicDate(updatedAt)}
      </time>
    </div>
  );
}

export function PageMetadata({
  updatedBy,
  updatedAt,
}: Readonly<{ updatedBy: UpdatedBy; updatedAt: string }>) {
  return (
    <div className="flex w-full flex-row justify-between gap-4">
      <UpdatedByWithIcon
        updatedBy={updatedBy}
        className="flex flex-row items-center gap-2"
      />
      <UpdatedAt
        updatedAt={updatedAt}
        className="flex flex-col justify-center"
      />
    </div>
  );
}
