import type { Metadata } from "next";
import GameProgression from "@/components/GameProgression";
import LogoutButton from "@/components/LogoutButton";

export const metadata: Metadata = {
  title: "Jogo | ELLP",
};

export default function GamePage() {
  return (
    <main className="relative flex flex-1 items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-amber-50 px-4 py-8">
      <div className="absolute right-4 top-4">
        <LogoutButton />
      </div>
      <GameProgression />
    </main>
  );
}
