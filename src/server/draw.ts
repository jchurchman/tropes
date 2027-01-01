import type { AuthConfig } from "../auth/config";
import { authForm } from "../auth/form";
import { mountAuth } from "../auth/view";
import { createBoardController, type BoardConfig } from "../board/core";
import { htmlRenderer as boardRenderer, type BoardRenderer } from "../board/html-renderer";
import type { DetailConfig } from "../detail/config";
import { createDetailController } from "../detail/core";
import { htmlRenderer as detailRenderer } from "../detail/html-renderer";
import type { DetailRenderer } from "../detail/renderer";
import type { FormConfig } from "../form/config";
import { createFormController } from "../form/core";
import { htmlRenderer as formRenderer, type FormRenderer } from "../form/html-renderer";
import type { ListDetailConfig } from "../list-detail/config";
import { createListDetailController } from "../list-detail/core";
import { htmlRenderer as listDetailRenderer } from "../list-detail/html-renderer";
import type { ListDetailRenderer } from "../list-detail/renderer";
import { drawing } from "../shared/drawing";
import type { TableQuery } from "../shared/held-query";
import type { Query } from "../shared/query";
import { ACTIONS, MAIN, SERVER } from "../shared/server-markup";
import { startItems, type ItemsProps } from "../shared/start";
import type { ShellConfig } from "../shell/config";
import { htmlRenderer as shellRenderer, type ShellRenderer } from "../shell/html-renderer";
import type { TableConfig } from "../table/config";
import { createTableController } from "../table/core";
import { htmlRenderer as tableRenderer, type TableRenderer } from "../table/html-renderer";
import { createWizardController, type WizardConfig } from "../wizard/core";
import { htmlRenderer as wizardRenderer, type WizardRenderer } from "../wizard/html-renderer";
import { serverDocument, type ServerElement, type ServerNode } from "./dom";

/** What each element can be given on a server: the properties it has in a browser. */
export interface ServerProps {
  "trope-auth": { config: AuthConfig; renderer?: FormRenderer };
  "trope-board": { config: BoardConfig<any, string>; items?: readonly any[]; query?: Query; error?: string; renderer?: BoardRenderer };
  /** `item`: null shows that it doesn't exist, and undefined that it's loading. */
  "trope-detail": { config: DetailConfig<any, string>; item?: unknown; error?: string; renderer?: DetailRenderer };
  "trope-form": { config: FormConfig; renderer?: FormRenderer };
  "trope-list-detail": {
    config: ListDetailConfig<any, string>;
    items?: readonly any[];
    openId?: string | null;
    query?: Query;
    error?: string;
    renderer?: ListDetailRenderer;
  };
  /** `current` is the page's URL or path. A server has no address bar to read it from. */
  "trope-shell": { config: ShellConfig; current: string; renderer?: ShellRenderer };
  "trope-table": { config: TableConfig<any, string>; items?: readonly any[]; query?: TableQuery; error?: string; renderer?: TableRenderer };
  "trope-wizard": { config: WizardConfig; renderer?: WizardRenderer };
}

export type TropeTag = keyof ServerProps;

/** A shell's own content: nodes for its <main>, and for the actions in its header. */
export interface ShellContent {
  main: ServerNode[];
  actions: ServerNode[];
}

type Draw<Props> = (host: HTMLElement, props: Props, content: ShellContent) => void;

function checkItems(tag: string, config: { items?: unknown }, { items, error }: ItemsProps) {
  if (typeof config.items === "function" && !items && error === undefined) {
    throw new Error(`tropes/server: ${tag} can't wait for the config's \`items\` function. Ask for the items first and pass them as \`items\``);
  }
}

const draws: { [Tag in TropeTag]: Draw<ServerProps[Tag]> } = {
  "trope-auth": (host, { config, renderer = formRenderer }) => mountAuth(host, config, createFormController(authForm(config)), renderer),
  "trope-form": (host, { config, renderer = formRenderer }) => renderer.mount(host, createFormController(config)),
  "trope-wizard": (host, { config, renderer = wizardRenderer }) => renderer.mount(host, createWizardController(config)),
  "trope-detail": (host, { config, item, error, renderer = detailRenderer }) => {
    const controller = createDetailController(config);
    controller.setError(error);
    controller.setItem(item);
    renderer.mount(host, controller);
  },
  "trope-table": (host, props) => {
    checkItems("trope-table", props.config, props);
    const controller = createTableController(props.config);
    startItems(controller, props.config, props);
    (props.renderer ?? tableRenderer).mount(host, controller);
  },
  "trope-board": (host, props) => {
    checkItems("trope-board", props.config, props);
    const controller = createBoardController(props.config);
    startItems(controller, props.config, props);
    (props.renderer ?? boardRenderer).mount(host, controller);
  },
  "trope-list-detail": (host, props) => {
    checkItems("trope-list-detail", props.config, props);
    const controller = createListDetailController(props.config);
    startItems(controller, props.config, props);
    controller.setOpenId(props.openId);
    (props.renderer ?? listDetailRenderer).mount(host, controller);
  },
  "trope-shell": (host, { config, current, renderer = shellRenderer }, content) => {
    if (current === undefined) throw new Error("tropes/server: trope-shell needs `current`, the page's URL, because a server can't read it");
    const nodes = (list: ServerNode[]) => list as unknown as Node[];
    const { main, actions } = renderer.mount(host, config, nodes(content.main), current, nodes(content.actions));
    main.setAttribute(MAIN, "");
    actions.setAttribute(ACTIONS, "");
    actions.hidden = !actions.hasChildNodes();
  },
};

export interface DrawOptions {
  /** Starts every id inside, so it has to differ between tropes on the same page. */
  id: string;
  locale?: string;
}

/**
 * Draw an element with its ordinary renderer. Renderers use the global `document`, so a stand-in takes
 * its place meanwhile. Nothing here waits, so no other code can see it.
 */
export function draw<Tag extends TropeTag>(
  tag: Tag,
  props: ServerProps[Tag],
  { id, locale }: DrawOptions,
  content: ShellContent = { main: [], actions: [] },
): ServerElement {
  if (typeof document !== "undefined") throw new Error("tropes/server: this is for servers. In a browser, the elements draw themselves");
  const host = serverDocument.createElement(tag);
  const scope = globalThis as { document?: unknown };
  scope.document = serverDocument;
  Object.assign(drawing, { id, locale });
  try {
    (draws[tag] as Draw<ServerProps[Tag]>)(host as unknown as HTMLElement, props, content);
  } finally {
    delete scope.document;
    Object.assign(drawing, { id: undefined, locale: undefined });
  }
  for (const root of host.children) root.setAttribute(SERVER, "");
  return host;
}
