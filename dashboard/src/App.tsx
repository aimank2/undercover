import { useSyncExternalStore } from "react";
import { ClaimView } from "./ClaimView";
import { Instructions } from "./Instructions";
import { Models } from "./Models";
import { Queue } from "./Queue";

function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => {
    window.removeEventListener("hashchange", onChange);
  };
}

function Screen({ route }: Readonly<{ route: string }>) {
  if (route === "#/instructions") return <Instructions />;
  if (route === "#/models") return <Models />;
  const claimId = /^#\/claims\/([\w-]+)$/.exec(route)?.[1];
  if (claimId) return <ClaimView key={claimId} claimId={claimId} />;
  return <Queue />;
}

export function App() {
  const route = useSyncExternalStore(subscribe, () => window.location.hash);

  return (
    <>
      <header className="mx-auto flex max-w-6xl items-baseline justify-between px-6 py-4">
        <a className="font-bold text-foreground" href="#/">
          UnderCover
        </a>
        <nav className="flex gap-6">
          <a href="#/">Queue</a>
          <a href="#/models">Models</a>
          <a href="#/instructions">Instructions</a>
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-6 pb-8">
        <Screen route={route} />
      </main>
    </>
  );
}
