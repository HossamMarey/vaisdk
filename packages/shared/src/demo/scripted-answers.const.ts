import { EGYPT_POPULATION_ANSWER } from "./egypt-population-answer.const";
import { LLM_STREAMING_ANSWER } from "./llm-streaming-answer.const";
import { QUADRATIC_FORMULA_ANSWER } from "./quadratic-formula-answer.const";
import { REACT_19_FEATURES_ANSWER } from "./react-19-features-answer.const";
import { REACT_COMPONENTS_ANSWER } from "./react-components-answer.const";
import { REVERSE_MIXED_TEXT_ANSWER } from "./reverse-mixed-text-answer.const";
import type { ScriptedAnswer } from "./scripted-answer.schema";

/**
 * Every Scripted answer a Message can get. A new one only needs an entry here.
 * The order matters: it breaks keyword ties, and Messages with no match take
 * turns through the answers in their language.
 */
export const SCRIPTED_ANSWERS: readonly [ScriptedAnswer, ...ScriptedAnswer[]] =
  [
    REACT_COMPONENTS_ANSWER,
    QUADRATIC_FORMULA_ANSWER,
    LLM_STREAMING_ANSWER,
    EGYPT_POPULATION_ANSWER,
    REVERSE_MIXED_TEXT_ANSWER,
    REACT_19_FEATURES_ANSWER,
  ];
