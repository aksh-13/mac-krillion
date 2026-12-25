import { Game } from "@/components/Game";
import { schedule } from "@/lib/content";

export default function Page() {
  // Only the date goes to the browser. Passing `schedule` itself would show every upcoming prompt id.
  return <Game epoch={schedule.epoch} />;
}
