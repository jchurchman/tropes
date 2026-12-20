export {
  defineAuth,
  type AuthConfig,
  type AuthLabels,
  type AuthMessages,
  type AuthMode,
  type AuthValues,
  type FieldName,
  type Identifier,
  type SubmitResult,
} from "./config";
export {
  createAuthController,
  deriveFields,
  type AuthController,
  type AuthState,
  type FieldKind,
  type FieldSpec,
  type SubmitStatus,
} from "./core";
export type { AuthRenderer } from "./renderer";
export { htmlRenderer } from "./html-renderer";
export { TropeAuthElement, defineAuthElement, type AuthEventDetail } from "./element";
export type { StandardSchemaV1 } from "../schema/standard-schema";
