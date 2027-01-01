import type { ReactNode } from "react";
import type { TropeTag } from "../server/draw";

/** How to draw without a browser. Only the entry that servers load fills this in, so browsers don't download it. */
export const server: {
  html?: (tag: TropeTag, props: Record<string, unknown>, options: { id: string; locale?: string }) => string;
  shell?: (props: Record<string, unknown>, id: string, actions: ReactNode, children: ReactNode) => ReactNode;
} = {};

export const onServer = () => typeof document === "undefined";
