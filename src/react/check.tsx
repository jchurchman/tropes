// Checked by `npm run typecheck`, never run or shipped.
import { createRef } from "react";
import type { TropeTableElement } from "../table/index";
import { defineTable } from "../table/index";
import { TropeListDetail, TropeShell, TropeTable } from "./index";

const config = defineTable({ name: { singular: "item" }, id: "id", fields: [{ key: "id" }] });
const ref = createRef<TropeTableElement>();

export const elements = [
  <trope-table ref={ref} className="wide" config={config} items={undefined} query={{ text: "x", page: 2 }} error={undefined} />,
  <trope-shell current="/items">
    <p>Any children</p>
  </trope-shell>,
  <trope-list-detail openId={null} query={undefined} />,
  // @ts-expect-error a misspelled prop
  <trope-table confg={config} />,
  // @ts-expect-error a prop of another element
  <trope-form items={[]} />,
  // @ts-expect-error the wrong type
  <trope-detail error={5} />,
  <TropeTable ref={ref} className="wide" config={config} items={[]} query={{ page: 2 }} locale="en-GB" />,
  <TropeShell config={{ brand: { label: "Site", href: "/" }, nav: [] }} current="/" actions={<button>Out</button>}>
    <p>Page</p>
  </TropeShell>,
  // @ts-expect-error a config is needed
  <TropeListDetail items={[]} />,
  // @ts-expect-error a misspelled prop
  <TropeTable config={config} itms={[]} />,
  // @ts-expect-error a table draws its own children
  <TropeTable config={config}>x</TropeTable>,
];
