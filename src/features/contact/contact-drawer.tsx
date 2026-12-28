"use client";

import { useSyncExternalStore } from "react";
import { Drawer } from "@/components/drawer";
import { ContactForm } from "./contact-form";

const HASH = "#contact";

const subscribe = (change: () => void) => {
  window.addEventListener("hashchange", change);
  return () => window.removeEventListener("hashchange", change);
};

/**
 * Opens whenever the address ends in #contact, so any plain
 * `<a href="#contact">` opens it and the link can be shared. (`next/link` does
 * not raise `hashchange`.)
 */
export function ContactDrawer() {
  const open = useSyncExternalStore(
    subscribe,
    () => window.location.hash === HASH,
    () => false,
  );

  function close() {
    window.history.replaceState(
      null,
      "",
      window.location.pathname + window.location.search,
    );
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  }

  return (
    <Drawer
      open={open}
      onOpenChange={(next) => !next && close()}
      title="Contact"
      description="Questions, feedback or a data request."
    >
      <ContactForm />
    </Drawer>
  );
}
