import { useSyncExternalStore } from "react";
import { ClaimView } from "./ClaimView";
import { Instructions } from "./Instructions";
import { Queue } from "./Queue";

function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => {
    window.removeEventListener("hashchange", onChange);
  };
}

function Screen({ route }: Readonly<{ route: string }>) {
  if (route === "#/instructions") return <Instructions />;
  const claimId = /^#\/claims\/([\w-]+)$/.exec(route)?.[1];
  if (claimId) return <ClaimView key={claimId} claimId={claimId} />;
  return <Queue />;
}

export function App() {
  const route = useSyncExternalStore(subscribe, () => window.location.hash);

  return (
    <>
      <header>
        <a className="brand" href="#/">
          UnderCover
        </a>
        <nav>
          <a href="#/">Queue</a>
          <a href="#/instructions">Instructions</a>
        </nav>
      </header>
      <main>
        <Screen route={route} />
      </main>
    </>
  );
}
