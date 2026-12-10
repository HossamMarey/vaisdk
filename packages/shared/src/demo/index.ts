/**
 * The Scripted answers, imported as `@sahm/shared/demo`. They have their own
 * entry point so they stay on the server and out of the browser bundle.
 */
export {
  chooseScriptedAnswer,
  type ChooseScriptedAnswer,
  type ScriptedAnswerChoice,
} from "./choose-scripted-answer.util";
export { LONG_ANSWER } from "./long-answer.const";
export { QUADRATIC_FORMULA_ANSWER } from "./quadratic-formula-answer.const";
export { REACT_19_FEATURES_ANSWER } from "./react-19-features-answer.const";
export {
  scriptedAnswerSchema,
  type ScriptedAnswer,
  type ScriptedAnswerStep,
  type ToolCallStep,
} from "./scripted-answer.schema";
export { SCRIPTED_ANSWERS } from "./scripted-answers.const";
export { splitIntoTokens } from "./split-into-tokens.util";
