import { SubmitButton } from "./submit-button";
import { portalBlock, portalStateLabel, type PortalState } from "../portal-visibility";
import { setPortalVisibility } from "../server/portal-action";
import type { EditionItem } from "../types";

const help: Record<PortalState, string> = {
  visible: "Los clientes pueden verlo. Se ocultará solo al terminar su mes. Si lo ocultas antes, se conservan las inscripciones.",
  programado: "Aparecerá solo cuando el portal cambie a su mes.",
  pasado: "Se ocultó solo al terminar su mes. Las inscripciones se conservan.",
  oculto: "Los clientes no pueden verlo ni inscribirse. Revisa fechas y precios antes de mostrarlo.",
};

export function PortalVisibility({ edition, state, failed }: { edition: EditionItem; state: PortalState; failed: boolean }) {
  const block = portalBlock(edition);
  const on = state === "visible" || state === "programado";
  return (
    <section className="panel space-y-2" aria-labelledby="portal-title">
      <h2 id="portal-title">Portal de clientes</h2>
      <p className="font-medium">{portalStateLabel[state]}</p>
      <p className="text-sm text-muted-foreground">{state === "oculto" && block ? block : help[state]}</p>
      {failed && <p role="alert" className="notice notice-error">No se pudo cambiar. Recarga la página y vuelve a intentarlo.</p>}
      {(on || (state === "oculto" && !block)) && (
        <form action={setPortalVisibility.bind(null, edition.id, !on)}>
          <SubmitButton variant={on ? "outline" : undefined}>
            {state === "visible" ? "Ocultar del portal" : on ? "No mostrar en el portal" : "Mostrar en el portal"}
          </SubmitButton>
        </form>
      )}
    </section>
  );
}
