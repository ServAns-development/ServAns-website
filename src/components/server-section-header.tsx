import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export function ServerSectionHeader({
  serverId,
  serverName,
  title,
  description,
  icon: Icon,
}: {
  serverId: string;
  serverName: string;
  title: string;
  description: string;
  icon: typeof ArrowLeft;
}) {
  return (
    <div>
      <Link
        href={`/dashboard/servers/${serverId}`}
        className="mb-5 inline-flex items-center gap-1.5 text-sm text-ink-400 hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" /> {serverName}
      </Link>
      <div className="flex items-start gap-2.5">
        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/[0.04]">
          <Icon className="h-4 w-4 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">{title}</h1>
          <p className="mt-0.5 text-sm text-ink-400">{description}</p>
        </div>
      </div>
    </div>
  );
}
