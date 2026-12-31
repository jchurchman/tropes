import type { FieldGroup, FieldSpec, Values } from "./config";

/** Fields as written in a config: the constraint `defineForm` and friends infer from. */
export type Fields = readonly (FieldSpec | FieldGroup)[];

type OptionValue<O> = O extends readonly (infer X)[] ? (X extends string ? X : X extends { value: infer V extends string } ? V : string) : string;

type ValueOf<S> = S extends { type: "number" }
  ? S extends { required: true }
    ? number
    : number | undefined
  : S extends { type: "checkbox"; options: infer O extends readonly unknown[] }
    ? OptionValue<O>[]
    : S extends { type: "checkbox" }
      ? boolean
      : S extends { type: "select" | "radio"; options: infer O }
        ? OptionValue<O> | (S extends { required: true } ? never : "")
        : string;

type Conditional<S> = S extends { showWhen: (...args: any[]) => boolean }
  ? true
  : S extends { disabled: infer D }
    ? true extends D
      ? true
      : false
    : false;

interface Entry {
  name: string;
  value: unknown;
  /** The field can be hidden or disabled, so its value may not be there. */
  optional: boolean;
}

/** One entry per field, groups flattened. `Optional` is true inside something conditional. */
type EntryOf<F, Optional extends boolean> = F extends { legend: string; fields: infer G extends readonly unknown[] }
  ? EntryOf<G[number], Optional extends true ? true : Conditional<F>>
  : F extends { name: infer N extends string }
    ? { name: N; value: ValueOf<F>; optional: Optional extends true ? true : Conditional<F> }
    : never;

type StepEntry<S> = S extends { fields: infer F extends readonly unknown[] } ? EntryOf<F[number], Conditional<S>> : never;

type FromEntries<E extends Entry> = string extends E["name"]
  ? Values
  : {
      [K in keyof ({ [X in E as X["optional"] extends true ? never : X["name"]]: X["value"] } & {
        [X in E as X["optional"] extends true ? X["name"] : never]?: X["value"];
      })]: ({ [X in E as X["optional"] extends true ? never : X["name"]]: X["value"] } & {
        [X in E as X["optional"] extends true ? X["name"] : never]?: X["value"];
      })[K];
    };

/**
 * What `onSubmit` gets for these fields: each value typed by its field's type and options, and
 * optional when its `showWhen` (or its group's) can hide it. Fields made at runtime give `Values`.
 */
export type ValuesOf<F extends Fields> = FromEntries<EntryOf<F[number], false>>;

/** The same across a wizard's steps. */
export type StepValues<S extends readonly { fields: Fields }[]> = FromEntries<StepEntry<S[number]>>;
