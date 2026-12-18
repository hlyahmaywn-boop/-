import { useEffect, useState } from "react";
import { resume, useSnap } from "./game/store";
import { Game } from "./screens/Game";
import { Home } from "./screens/Home";
import { Lobby } from "./screens/Lobby";
import { Library } from "./screens/Library";

export default function App() {
  const snap = useSnap();
  const [lib, setLib] = useState(false);

  // بازیابی وضعیت و اتصال پس از بارگذاری مجدد
  useEffect(() => {
    resume();
  }, []);

  if (lib) return <Library onBack={() => setLib(false)} />;
  if (snap.session.role === "none") return <Home onLibrary={() => setLib(true)} />;
  if (snap.app.game && snap.app.lobby) return <Game onLibrary={() => setLib(true)} />;
  return <Lobby />;
}
