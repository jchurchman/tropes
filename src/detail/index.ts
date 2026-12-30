export {
  defineDetail,
  defineEdit,
  resolveDetail,
  type DetailConfig,
  type DetailContent,
  type DetailLabels,
  type EditConfig,
  type HeadingLevel,
  type ResolvedDetail,
} from "./config";
export { createDetailController, type DetailController, type DetailState } from "./core";
export type { DetailRenderer, MountedDetail } from "./renderer";
export { htmlRenderer } from "./html-renderer";
export { TropeDetailElement, defineDetailElement } from "./element";
export type { CollectionConfig, FieldDef, FieldKey, FieldType, ResolvedField } from "../shared/collection";
export type { Option } from "../shared/options";
