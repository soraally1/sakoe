import Image from "next/image";
import avatarUserImg from "@/image/AvatarUser.png";

interface ReceiverBadgeProps {
  username: string;
  id: string;
  className?: string;
}

export function ReceiverBadge({
  username,
  id,
  className = "",
}: ReceiverBadgeProps) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`.trim()}>
      <Image
        src={avatarUserImg}
        alt=""
        aria-hidden="true"
        className="h-12 w-[58px] shrink-0 object-contain select-none"
      />
      <div className="min-w-0">
        <p className="truncate text-[14px] leading-tight font-extrabold text-[#0B43E6]">
          #{username}
        </p>
        <p className="text-[10.5px] leading-tight font-medium text-[#0B43E6]">
          Id : {id}
        </p>
      </div>
    </div>
  );
}
