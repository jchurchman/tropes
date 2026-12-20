import { defineTabsElement, type TropeTabsElement } from "../src/tabs";

defineTabsElement();
document.querySelector<TropeTabsElement>("#project")!.config = { label: "About this project" };
document.querySelector<TropeTabsElement>("#settings")!.config = { label: "Settings", orientation: "vertical", activation: "manual" };
